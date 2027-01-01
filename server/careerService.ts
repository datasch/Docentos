import { z } from 'zod';
import { prisma } from './prisma.js';
import { buildCombinedCareerPipeline, fetchGiantucchiSbSnapshot, matchCareerPath } from './giantucchiSync.js';

export const CAREER_STAGE_TYPES = ['ONBOARDING', 'FORMATION', 'INTERNAL_PRACTICE', 'COLLABORATION', 'CERTIFICATION'] as const;
export const CAREER_ACTIVITY_TYPES = ['INTERNAL_TASK', 'SHADOWING', 'PROJECT', 'ASSESSMENT', 'MENTORSHIP_CHECKIN'] as const;
export const CAREER_ACTIVITY_STATUSES = ['PENDING', 'IN_PROGRESS', 'SUBMITTED', 'VERIFIED'] as const;

export const createCareerPathSchema = z.object({
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/, 'El slug solo admite minúsculas, números y guiones.'),
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().max(2000).optional().default(''),
  area: z.string().trim().min(2).max(120),
  entryRole: z.string().trim().min(2).max(60).optional().default('MENTEE'),
  targetOutcome: z.string().trim().max(300).optional().default(''),
  sbVacancyIds: z.array(z.string().trim().min(1)).optional().default([]),
  sbDepartments: z.array(z.string().trim().min(1)).optional().default([]),
  sbJobTitleKeywords: z.array(z.string().trim().min(1)).optional().default([]),
  estimatedWeeks: z.number().int().min(1).max(104).optional().default(12),
  published: z.boolean().optional().default(true),
  order: z.number().int().min(0).max(1000).optional().default(0),
});

export const updateCareerPathSchema = createCareerPathSchema.partial();

export const createCareerStageSchema = z.object({
  title: z.string().trim().min(2).max(180),
  description: z.string().trim().max(1500).optional().default(''),
  stageType: z.enum(CAREER_STAGE_TYPES).optional().default('FORMATION'),
  estimatedWeeks: z.number().int().min(1).max(52).optional().default(3),
  order: z.number().int().min(0).max(100).optional(),
});

export const updateCareerStageSchema = createCareerStageSchema.partial();

export const linkStageCourseSchema = z.object({
  courseId: z.string().trim().min(1),
  order: z.number().int().min(0).max(100).optional(),
  required: z.boolean().optional().default(true),
  note: z.string().trim().max(500).optional().nullable(),
});

export const createCareerActivitySchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(1500).optional().default(''),
  deliverable: z.string().trim().max(500).optional().nullable(),
  activityType: z.enum(CAREER_ACTIVITY_TYPES).optional().default('INTERNAL_TASK'),
  externalRef: z.string().trim().max(200).optional().nullable(),
  required: z.boolean().optional().default(true),
  order: z.number().int().min(0).max(100).optional(),
});

export const updateCareerActivitySchema = createCareerActivitySchema.partial();

export const updateActivityProgressSchema = z.object({
  status: z.enum(CAREER_ACTIVITY_STATUSES),
  evidenceUrl: z.string().trim().url().max(1000).optional().nullable().or(z.literal('')),
  notes: z.string().trim().max(1500).optional().nullable(),
});

const CAREER_INCLUDE = {
  stages: {
    orderBy: { order: 'asc' as const },
    include: {
      courses: {
        orderBy: { order: 'asc' as const },
        include: {
          course: {
            select: {
              id: true,
              title: true,
              description: true,
              category: true,
              coverImage: true,
              published: true,
              modules: {
                select: {
                  id: true,
                  videos: { select: { id: true } },
                },
              },
            },
          },
        },
      },
      activities: {
        orderBy: { order: 'asc' as const },
      },
    },
  },
  _count: {
    select: { enrollments: true },
  },
};

export async function listCareerPaths(options: { includeUnpublished?: boolean; userId?: string } = {}) {
  const whereClause = options.includeUnpublished
    ? {}
    : options.userId
      ? {
          OR: [
            { published: true },
            {
              enrollments: {
                some: { userId: options.userId, status: { in: ['ACTIVE', 'COMPLETED'] } },
              },
            },
          ],
        }
      : { published: true };

  const careers = await prisma.careerPath.findMany({
    where: whereClause,
    orderBy: [{ order: 'asc' }, { title: 'asc' }],
    include: CAREER_INCLUDE,
  });

  if (!options.userId) {
    return careers.map((c) => decorateCareer(c, new Set(), new Map(), null));
  }

  const [completedVideos, completions, enrollments] = await Promise.all([
    prisma.userProgress.findMany({
      where: { userId: options.userId, completed: true },
      select: { videoId: true },
    }),
    prisma.careerActivityCompletion.findMany({
      where: { userId: options.userId },
      select: { activityId: true, status: true, evidenceUrl: true, notes: true, completedAt: true },
    }),
    prisma.userCareerEnrollment.findMany({
      where: { userId: options.userId },
      select: { careerPathId: true, status: true, source: true, enrolledAt: true },
    }),
  ]);

  const completedVideoIds = new Set(completedVideos.map((v) => v.videoId));
  const completionMap = new Map(completions.map((comp) => [comp.activityId, comp]));
  const enrollmentMap = new Map(enrollments.map((e) => [e.careerPathId, e]));

  return careers.map((c) => decorateCareer(c, completedVideoIds, completionMap, enrollmentMap.get(c.id) || null));
}

export async function getCareerPathByIdOrSlug(idOrSlug: string, options: { includeUnpublished?: boolean; userId?: string } = {}) {
  const career = await prisma.careerPath.findFirst({
    where: {
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    include: CAREER_INCLUDE,
  });
  if (!career) return null;

  if (!career.published && !options.includeUnpublished) {
    if (!options.userId) return null;
    const priv = await prisma.userCareerEnrollment.findUnique({
      where: { userId_careerPathId: { userId: options.userId, careerPathId: career.id } },
      select: { status: true },
    });
    if (!priv || !['ACTIVE', 'COMPLETED'].includes(priv.status)) return null;
  }

  if (!options.userId) {
    return decorateCareer(career, new Set(), new Map(), null);
  }

  const [completedVideos, completions, enrollment] = await Promise.all([
    prisma.userProgress.findMany({
      where: { userId: options.userId, completed: true },
      select: { videoId: true },
    }),
    prisma.careerActivityCompletion.findMany({
      where: { userId: options.userId },
      select: { activityId: true, status: true, evidenceUrl: true, notes: true, completedAt: true },
    }),
    prisma.userCareerEnrollment.findUnique({
      where: { userId_careerPathId: { userId: options.userId, careerPathId: career.id } },
      select: { careerPathId: true, status: true, source: true, enrolledAt: true },
    }),
  ]);

  return decorateCareer(
    career,
    new Set(completedVideos.map((v) => v.videoId)),
    new Map(completions.map((comp) => [comp.activityId, comp])),
    enrollment,
  );
}

export function decorateCareer(
  career: any,
  completedVideoIds: Set<string>,
  completionMap: Map<string, { status: string; evidenceUrl: string | null; notes: string | null; completedAt: Date | null }>,
  enrollment: { status: string; source: string; enrolledAt: Date } | null,
) {
  let totalItems = 0;
  let completedItems = 0;
  let courseCount = 0;
  let activityCount = 0;
  let totalRemainingVideos = 0;
  let totalRemainingCourses = 0;
  let totalRemainingActivities = 0;
  let estimatedWeeksRemaining = 0;

  const rawStages = (career.stages || []).map((stage: any) => {
    let stageReqTotal = 0;
    let stageReqDone = 0;
    let stageRemVideos = 0;
    let stageRemCourses = 0;
    let stageRemActivities = 0;

    const courses = (stage.courses || []).map((link: any) => {
      courseCount += 1;
      const videoIds: string[] = (link.course?.modules || []).flatMap((m: any) => (m.videos || []).map((v: any) => v.id));
      const completedVideos = videoIds.filter((id) => completedVideoIds.has(id)).length;
      const remainingVideos = Math.max(0, videoIds.length - completedVideos);
      const progressPercent = videoIds.length > 0 ? Math.round((completedVideos / videoIds.length) * 100) : 0;
      const isDone = videoIds.length > 0 && completedVideos === videoIds.length;
      if (link.required) {
        totalItems += 1;
        stageReqTotal += 1;
        if (isDone) {
          completedItems += 1;
          stageReqDone += 1;
        } else {
          stageRemCourses += 1;
          stageRemVideos += remainingVideos;
        }
      }
      return {
        id: link.id,
        courseId: link.courseId,
        order: link.order,
        required: link.required,
        note: link.note,
        title: link.course?.title || 'Curso',
        description: link.course?.description || '',
        category: link.course?.category || '',
        coverImage: link.course?.coverImage || '',
        published: Boolean(link.course?.published),
        moduleCount: (link.course?.modules || []).length,
        videoCount: videoIds.length,
        completedVideos,
        remainingVideos,
        progressPercent,
        isCompleted: isDone,
      };
    });

    const activities = (stage.activities || []).map((act: any) => {
      activityCount += 1;
      const comp = completionMap.get(act.id);
      const status = comp?.status || 'PENDING';
      const isDone = status === 'SUBMITTED' || status === 'VERIFIED';
      if (act.required) {
        totalItems += 1;
        stageReqTotal += 1;
        if (isDone) {
          completedItems += 1;
          stageReqDone += 1;
        } else {
          stageRemActivities += 1;
        }
      }
      return {
        id: act.id,
        order: act.order,
        title: act.title,
        description: act.description,
        deliverable: act.deliverable,
        activityType: act.activityType,
        externalRef: act.externalRef,
        required: act.required,
        completion: {
          status,
          evidenceUrl: comp?.evidenceUrl ?? null,
          notes: comp?.notes ?? null,
          completedAt: comp?.completedAt ?? null,
        },
      };
    });

    const stageProgressPercent = stageReqTotal > 0 ? Math.round((stageReqDone / stageReqTotal) * 100) : 0;
    const isStageComplete = stageReqTotal > 0 && stageReqDone === stageReqTotal;

    totalRemainingVideos += stageRemVideos;
    totalRemainingCourses += stageRemCourses;
    totalRemainingActivities += stageRemActivities;
    if (!isStageComplete) {
      const remRatio = stageReqTotal > 0 ? (stageReqTotal - stageReqDone) / stageReqTotal : 1;
      estimatedWeeksRemaining += Math.max(0.5, Number((stage.estimatedWeeks * remRatio).toFixed(1)));
    }

    return {
      id: stage.id,
      order: stage.order,
      title: stage.title,
      description: stage.description,
      stageType: stage.stageType,
      estimatedWeeks: stage.estimatedWeeks,
      progressPercent: stageProgressPercent,
      isCompleted: isStageComplete,
      remainingCourses: stageRemCourses,
      remainingVideos: stageRemVideos,
      remainingActivities: stageRemActivities,
      courses,
      activities,
    };
  });

  // Calcular estado de recorrido por etapa (COMPLETED -> IN_PROGRESS -> NEXT -> UPCOMING)
  let foundCurrent = false;
  let foundNext = false;
  const stages = rawStages.map((s: any) => {
    let status: 'COMPLETED' | 'IN_PROGRESS' | 'NEXT' | 'UPCOMING' = 'UPCOMING';
    if (s.isCompleted) {
      status = 'COMPLETED';
    } else if (!foundCurrent) {
      status = 'IN_PROGRESS';
      foundCurrent = true;
    } else if (!foundNext) {
      status = 'NEXT';
      foundNext = true;
    }
    return { ...s, status };
  });

  const currentStage = stages.find((s: any) => s.status === 'IN_PROGRESS') || null;
  const nextStage = stages.find((s: any) => s.status === 'NEXT') || null;

  let nextCourse: {
    courseId: string;
    title: string;
    stageTitle: string;
    stageOrder: number;
    remainingVideos: number;
    note?: string | null;
  } | null = null;

  let nextActivity: {
    id: string;
    title: string;
    stageTitle: string;
    stageOrder: number;
    deliverable: string | null;
    activityType: string;
  } | null = null;

  for (const s of stages) {
    if (!nextCourse) {
      const pendingCourse = s.courses.find((c: any) => c.required && !c.isCompleted);
      if (pendingCourse) {
        nextCourse = {
          courseId: pendingCourse.courseId,
          title: pendingCourse.title,
          stageTitle: s.title,
          stageOrder: s.order,
          remainingVideos: pendingCourse.remainingVideos,
          note: pendingCourse.note,
        };
      }
    }
    if (!nextActivity) {
      const pendingAct = s.activities.find(
        (a: any) => a.required && a.completion.status !== 'SUBMITTED' && a.completion.status !== 'VERIFIED',
      );
      if (pendingAct) {
        nextActivity = {
          id: pendingAct.id,
          title: pendingAct.title,
          stageTitle: s.title,
          stageOrder: s.order,
          deliverable: pendingAct.deliverable,
          activityType: pendingAct.activityType,
        };
      }
    }
    if (nextCourse && nextActivity) break;
  }

  const progressPercent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  return {
    id: career.id,
    slug: career.slug,
    title: career.title,
    description: career.description,
    area: career.area,
    entryRole: career.entryRole,
    targetOutcome: career.targetOutcome,
    sbVacancyIds: career.sbVacancyIds || [],
    sbDepartments: career.sbDepartments || [],
    sbJobTitleKeywords: career.sbJobTitleKeywords || [],
    estimatedWeeks: career.estimatedWeeks,
    published: career.published,
    order: career.order,
    stageCount: stages.length,
    courseCount,
    activityCount,
    enrollmentCount: career._count?.enrollments ?? 0,
    enrollment,
    progress: {
      totalRequiredItems: totalItems,
      completedRequiredItems: completedItems,
      progressPercent,
    },
    journey: {
      isCompleted: totalItems > 0 && completedItems === totalItems,
      currentStage: currentStage
        ? {
            id: currentStage.id,
            order: currentStage.order,
            title: currentStage.title,
            progressPercent: currentStage.progressPercent,
            remainingCourses: currentStage.remainingCourses,
            remainingVideos: currentStage.remainingVideos,
            remainingActivities: currentStage.remainingActivities,
            estimatedWeeks: currentStage.estimatedWeeks,
          }
        : null,
      nextStage: nextStage
        ? {
            id: nextStage.id,
            order: nextStage.order,
            title: nextStage.title,
            coursesCount: nextStage.courses.length,
            activitiesCount: nextStage.activities.length,
          }
        : null,
      nextCourse,
      nextActivity,
      totalRemainingCourses,
      totalRemainingVideos,
      totalRemainingActivities,
      estimatedWeeksRemaining: Number(estimatedWeeksRemaining.toFixed(1)),
    },
    stages,
  };
}

export async function getCombinedCareerPipeline() {
  const [careers, snapshot] = await Promise.all([
    prisma.careerPath.findMany({
      orderBy: [{ order: 'asc' }, { title: 'asc' }],
      select: {
        id: true,
        slug: true,
        title: true,
        area: true,
        sbVacancyIds: true,
        sbDepartments: true,
        sbJobTitleKeywords: true,
      },
    }),
    fetchGiantucchiSbSnapshot({ includeCandidateEmails: false }),
  ]);

  return buildCombinedCareerPipeline(careers, snapshot);
}

export async function syncCareerEnrollmentsFromSb(actorUserId?: string | null) {
  const [careers, snapshot, docentosUsers] = await Promise.all([
    prisma.careerPath.findMany({
      where: { published: true },
      select: {
        id: true,
        slug: true,
        title: true,
        area: true,
        sbVacancyIds: true,
        sbDepartments: true,
        sbJobTitleKeywords: true,
      },
    }),
    fetchGiantucchiSbSnapshot({ includeCandidateEmails: true }),
    prisma.user.findMany({ select: { id: true, email: true } }),
  ]);

  const userByEmail = new Map(docentosUsers.map((u) => [u.email.toLowerCase(), u.id]));
  let syncedMentorships = 0;
  let syncedNextgen = 0;
  let skippedNoAccount = 0;
  let skippedNoMatch = 0;

  for (const mentee of snapshot.mentees.filter((m) => m.status === 'active')) {
    const userId = userByEmail.get(mentee.email);
    if (!userId) {
      skippedNoAccount += 1;
      continue;
    }
    const career = matchCareerPath(careers, { department: mentee.department, text: mentee.jobTitle });
    if (!career) {
      skippedNoMatch += 1;
      continue;
    }
    await prisma.userCareerEnrollment.upsert({
      where: { userId_careerPathId: { userId, careerPathId: career.id } },
      create: {
        userId,
        careerPathId: career.id,
        status: 'ACTIVE',
        source: 'SB_MENTORSHIP',
        sbProfileId: mentee.id,
        assignedBy: actorUserId || 'sb-sync',
      },
      update: {
        sbProfileId: mentee.id,
      },
    });
    syncedMentorships += 1;
  }

  for (const app of snapshot.applications.filter((a) => a.status === 'selected')) {
    if (!app.candidateEmail) {
      skippedNoAccount += 1;
      continue;
    }
    const userId = userByEmail.get(app.candidateEmail);
    if (!userId) {
      skippedNoAccount += 1;
      continue;
    }
    const career = matchCareerPath(careers, {
      vacancyId: app.vacancyId,
      department: app.department,
      text: app.vacancyTitle,
    });
    if (!career) {
      skippedNoMatch += 1;
      continue;
    }
    await prisma.userCareerEnrollment.upsert({
      where: { userId_careerPathId: { userId, careerPathId: career.id } },
      create: {
        userId,
        careerPathId: career.id,
        status: 'ACTIVE',
        source: 'NEXTGEN_APPLICATION',
        sbApplicationId: app.id,
        assignedBy: actorUserId || 'sb-sync',
      },
      update: {
        sbApplicationId: app.id,
      },
    });
    syncedNextgen += 1;
  }

  return {
    configured: snapshot.configured,
    fetchedAt: snapshot.fetchedAt,
    warnings: snapshot.warnings,
    syncedMentorships,
    syncedNextgen,
    skippedNoAccount,
    skippedNoMatch,
  };
}
