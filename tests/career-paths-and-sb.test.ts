import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCombinedCareerPipeline,
  matchCareerPath,
  normalizeMatchText,
  type CareerMatcher,
  type SbSnapshot,
} from '../server/giantucchiSync.js';
import {
  assignCareerEnrollmentSchema,
  canSelfEnrollInCareer,
  createCareerPathSchema,
  decorateCareer,
  updateActivityProgressSchema,
} from '../server/careerService.js';
import { GIANTUCCHI_CAREERS } from '../server/careerSeeds.js';
import {
  AVERSON_ALLOWED_EMAILS,
  AVERSON_CAREER_SLUG,
  AVERSON_COURSE_ID,
  AVERSON_EMAIL,
  AVERSON_VETERINARIA_PHASES,
  isAversonAllowedEmail,
} from '../server/privateCourses.js';
import {
  AVERSON_LESSON_GUIDES,
  AVERSON_QUIZZES_BY_PHASE,
  AVERSON_YOUTUBE_VIDEOS,
} from '../server/aversonVeterinariaContent.js';
import { isDriveVideo, isReadingLesson, supportsPlaybackTracking } from '../src/lib/videoParser.js';
import { buildQuizReinforcementPlan } from '../src/lib/quizReinforcement.js';

const careers: CareerMatcher[] = GIANTUCCHI_CAREERS.map((c, idx) => ({
  id: `c-${idx + 1}`,
  slug: c.slug,
  title: c.title,
  area: c.area,
  sbVacancyIds: c.sbVacancyIds,
  sbDepartments: c.sbDepartments,
  sbJobTitleKeywords: c.sbJobTitleKeywords,
}));

test('normalizeMatchText removes accents and lowercases', () => {
  assert.equal(normalizeMatchText('Administración & Operaciones'), 'administracion & operaciones');
  assert.equal(normalizeMatchText('Diseño Gráfico'), 'diseno grafico');
});

test('matchCareerPath matches Talento Humano by exact nextgen vacancyId', () => {
  const match = matchCareerPath(careers, {
    vacancyId: 'vac_1789162895449_du0p',
    department: 'Human Resources & People Analytics',
    text: 'Mentee en Talento Humano',
  });
  assert.equal(match?.slug, 'mentee-talento-humano');
});

test('matchCareerPath matches active mentee by department and jobTitle', () => {
  assert.equal(
    matchCareerPath(careers, { department: 'TALENTO HUMANO', text: 'Jefe de Talento Humano' })?.slug,
    'mentee-talento-humano',
  );
  assert.equal(
    matchCareerPath(careers, { department: 'DATOS', text: 'Mentee en Arquitectura de Datos' })?.slug,
    'arquitectura-de-datos',
  );
  assert.equal(
    matchCareerPath(careers, { department: 'Operativo', text: 'Mentee ciberseguridad' })?.slug,
    'mentee-ciberseguridad',
  );
});

test('buildCombinedCareerPipeline combines mentees, nextgen applications, and activities', () => {
  const snapshot: SbSnapshot = {
    configured: true,
    fetchedAt: '2027-01-01T15:00:00Z',
    rrhhActiveMenteesCount: 1,
    warnings: [],
    mentees: [
      {
        id: 'p1',
        name: 'Ana Mentee',
        email: 'ana@example.com',
        status: 'active',
        userType: 'mentee',
        department: 'TALENTO HUMANO',
        jobTitle: 'Mentee en Talento Humano',
        currentLevel: 1,
        totalPoints: 100,
        lastActiveAt: null,
      },
      {
        id: 'p2',
        name: 'Inactivo',
        email: 'old@example.com',
        status: 'suspended',
        userType: 'mentee',
        department: 'DATOS',
        jobTitle: 'Mentee en Datos',
        currentLevel: 1,
        totalPoints: 0,
        lastActiveAt: null,
      },
    ],
    activities: [
      {
        id: 'a1',
        tipo: 'actividad',
        proyectoNombre: 'Programa Formativo Mentee 2026 (Convenios Cibertec, UPN, UPC)',
        titulo: 'Onboarding',
        prioridad: 'alta',
        fechaObjetivo: null,
        asignadoEmail: 'ana@example.com',
        asignadoNombre: 'Ana Mentee',
        rolAsignacion: 'colaborador',
        estadoActual: 'en_progreso',
      },
    ],
    vacancies: [
      {
        id: 'vac_1789162895449_du0p',
        title: 'Mentee en Talento Humano',
        department: 'Human Resources & People Analytics',
        status: 'open',
        isMenteeProgram: true,
        openPositions: 2,
        targetRole: 'mentee',
        cargoTitle: 'Mentee TH',
      },
    ],
    applications: [
      {
        id: 'app1',
        candidateId: 'cand1',
        vacancyId: 'vac_1789162895449_du0p',
        vacancyTitle: 'Mentee en Talento Humano',
        department: 'Human Resources & People Analytics',
        isMenteeProgram: true,
        status: 'selected',
        decision: 'selected',
        onboardingStage: 'pending',
        assignedRole: 'mentee',
        verdict: 'Strong Match',
        matchScore: 88,
        createdAt: '2026-12-20T00:00:00Z',
      },
    ],
  };

  const pipeline = buildCombinedCareerPipeline(careers, snapshot);
  assert.equal(pipeline.summary.activeMentees, 1);
  assert.equal(pipeline.summary.totalMenteeProfiles, 2);
  assert.equal(pipeline.summary.totalNextgenApplications, 1);
  assert.equal(pipeline.summary.applicationsByStatus.selected, 1);

  const th = pipeline.careerStats.find((s) => s.slug === 'mentee-talento-humano');
  assert.ok(th);
  assert.equal(th.activeMentees, 1);
  assert.equal(th.applications.total, 1);
  assert.equal(th.applications.selected, 1);
  assert.equal(pipeline.matchedMentees[0].assignedActivities, 1);
});

test('Zod validation enforces slug format and activity progress status', () => {
  assert.equal(
    createCareerPathSchema.safeParse({ slug: 'Invalid Slug!', title: 'Test', area: 'TH' }).success,
    false,
  );
  assert.equal(
    createCareerPathSchema.safeParse({ slug: 'mentee-th', title: 'Mentee TH', area: 'Talento Humano' }).success,
    true,
  );
  assert.equal(updateActivityProgressSchema.safeParse({ status: 'SUBMITTED', evidenceUrl: '' }).success, true);
  assert.equal(updateActivityProgressSchema.safeParse({ status: 'INVALID' }).success, false);
});

test('GIANTUCCHI_CAREERS seed has unique slugs and covers all requested routes', () => {
  const slugs = new Set(GIANTUCCHI_CAREERS.map((c) => c.slug));
  assert.equal(slugs.size, GIANTUCCHI_CAREERS.length);
  assert.equal(GIANTUCCHI_CAREERS.length, 6);
  for (const requiredSlug of [
    'mentee-talento-humano',
    'desarrollador-full-stack',
    'arquitectura-de-datos',
    'ingenieria-ciencia-datos-ia',
    'mentee-ciberseguridad',
    'mentee-marketing-operaciones',
  ]) {
    assert.ok(slugs.has(requiredSlug), `missing slug: ${requiredSlug}`);
  }
  const th = GIANTUCCHI_CAREERS.find((c) => c.slug === 'mentee-talento-humano');
  assert.ok(th);
  assert.ok(th.stages.length >= 4);
  assert.ok(th.sbVacancyIds.includes('vac_1789162895449_du0p'));
});

test('decorateCareer computes stage statuses, remaining counts, and journey next step', () => {
  const mockCareer = {
    id: 'cp1',
    slug: 'demo-route',
    title: 'Demo',
    description: 'Demo route',
    area: 'Tech',
    entryRole: 'MENTEE',
    targetOutcome: 'Colab',
    sbVacancyIds: [],
    sbDepartments: [],
    sbJobTitleKeywords: [],
    estimatedWeeks: 10,
    published: true,
    order: 1,
    _count: { enrollments: 2 },
    stages: [
      {
        id: 's1',
        order: 1,
        title: 'Stage 1',
        description: '',
        stageType: 'ONBOARDING',
        estimatedWeeks: 2,
        courses: [],
        activities: [
          { id: 'a1', order: 1, title: 'Act 1', description: '', deliverable: 'D1', activityType: 'INTERNAL_TASK', externalRef: null, required: true },
        ],
      },
      {
        id: 's2',
        order: 2,
        title: 'Stage 2',
        description: '',
        stageType: 'FORMATION',
        estimatedWeeks: 4,
        courses: [
          {
            id: 'sc1',
            courseId: 'c1',
            order: 1,
            required: true,
            note: 'Core',
            course: {
              id: 'c1',
              title: 'SQL Basics',
              description: '',
              category: 'Data',
              coverImage: '',
              published: true,
              modules: [{ id: 'm1', videos: [{ id: 'v1' }, { id: 'v2' }, { id: 'v3' }] }],
            },
          },
        ],
        activities: [
          { id: 'a2', order: 1, title: 'Act 2', description: '', deliverable: 'D2', activityType: 'PROJECT', externalRef: null, required: true },
        ],
      },
      {
        id: 's3',
        order: 3,
        title: 'Stage 3',
        description: '',
        stageType: 'CERTIFICATION',
        estimatedWeeks: 4,
        courses: [],
        activities: [
          { id: 'a3', order: 1, title: 'Final', description: '', deliverable: 'D3', activityType: 'ASSESSMENT', externalRef: null, required: true },
        ],
      },
    ],
  };

  const decorated = decorateCareer(
    mockCareer,
    new Set(['v1']),
    new Map([['a1', { status: 'VERIFIED', evidenceUrl: null, notes: null, completedAt: null }]]),
    null,
  );

  assert.equal(decorated.stages[0].status, 'COMPLETED');
  assert.equal(decorated.stages[1].status, 'IN_PROGRESS');
  assert.equal(decorated.stages[2].status, 'NEXT');
  assert.equal(decorated.journey.isCompleted, false);
  assert.equal(decorated.journey.currentStage?.id, 's2');
  assert.equal(decorated.journey.nextStage?.id, 's3');
  assert.equal(decorated.journey.nextCourse?.courseId, 'c1');
  assert.equal(decorated.journey.nextCourse?.remainingVideos, 2);
  assert.equal(decorated.journey.nextActivity?.id, 'a2');
  assert.equal(decorated.journey.totalRemainingCourses, 1);
  assert.equal(decorated.journey.totalRemainingVideos, 2);
  assert.equal(decorated.journey.totalRemainingActivities, 2);
  assert.equal(decorated.progress.completedRequiredItems, 1);
  assert.equal(decorated.progress.totalRequiredItems, 4);

  const finished = decorateCareer(
    mockCareer,
    new Set(['v1', 'v2', 'v3']),
    new Map([
      ['a1', { status: 'VERIFIED', evidenceUrl: null, notes: null, completedAt: null }],
      ['a2', { status: 'SUBMITTED', evidenceUrl: null, notes: null, completedAt: null }],
      ['a3', { status: 'VERIFIED', evidenceUrl: null, notes: null, completedAt: null }],
    ]),
    null,
  );
  assert.equal(finished.journey.isCompleted, true);
  assert.equal(finished.journey.totalRemainingVideos, 0);
  assert.equal(finished.journey.totalRemainingCourses, 0);
  assert.equal(finished.journey.totalRemainingActivities, 0);
});

test('AVERSON private Veterinaria course defines 6 full UNMSM/UNFV phases', () => {
  assert.equal(AVERSON_EMAIL, 'aversonjzn@gmail.com');
  assert.deepEqual([...AVERSON_ALLOWED_EMAILS], ['aversonjzn@gmail.com', 'averson@giantucchi.com']);
  assert.equal(isAversonAllowedEmail('aversonjzn@gmail.com'), true);
  assert.equal(isAversonAllowedEmail('AversonJZN@gmail.com'), true);
  assert.equal(isAversonAllowedEmail('averson@giantucchi.com'), true);
  assert.equal(isAversonAllowedEmail('otro@gmail.com'), false);
  assert.equal(isAversonAllowedEmail(null), false);
  assert.equal(AVERSON_COURSE_ID, 'course-averson-veterinaria-unmsm-unfv');
  assert.equal(AVERSON_CAREER_SLUG, 'averson-medicina-veterinaria-unmsm-unfv');
  assert.equal(AVERSON_VETERINARIA_PHASES.length, 6);
  const seenVideoIds = new Set<string>();
  for (const phase of AVERSON_VETERINARIA_PHASES) {
    assert.ok(phase.lessons.length >= 3, `phase ${phase.order} should have lessons`);
    assert.ok(phase.activities.length >= 1, `phase ${phase.order} should have activities`);
    phase.lessons.forEach((_, idx) => {
      const key = `vet-phase-${phase.order}-lesson-${idx + 1}`;
      const guide = AVERSON_LESSON_GUIDES[key];
      assert.ok(guide && guide.length >= 400, `missing or short guide for ${key}`);
      const yt = AVERSON_YOUTUBE_VIDEOS[key];
      assert.ok(yt, `missing YouTube video for ${key}`);
      assert.match(yt.videoId, /^[A-Za-z0-9_-]{11}$/, `invalid YouTube ID for ${key}`);
      assert.ok(!seenVideoIds.has(yt.videoId), `duplicate YouTube ID ${yt.videoId}`);
      seenVideoIds.add(yt.videoId);
      assert.ok(yt.durationSeconds >= 180, `video too short for ${key}`);
      assert.equal(isDriveVideo({ source: 'YOUTUBE', mimeType: 'video/youtube', driveFileId: yt.videoId }), false);
      assert.equal(
        supportsPlaybackTracking({
          source: 'YOUTUBE',
          provider: 'youtube',
          mimeType: 'video/youtube',
          driveFileId: yt.videoId,
          embedUrl: `https://www.youtube-nocookie.com/embed/${yt.videoId}`,
        }),
        true,
      );
    });
    const quiz = AVERSON_QUIZZES_BY_PHASE[phase.order];
    assert.equal(quiz?.length, 15, `phase ${phase.order} should have 15 quiz questions`);
    for (const q of quiz) {
      assert.equal(q.options.length, 4, `question ${q.id} should have 4 options`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length, `invalid correctIndex in ${q.id}`);
      assert.ok(q.explanation.trim().length > 10, `missing explanation in ${q.id}`);
      assert.ok(q.topic && q.topic.trim().length >= 5, `missing topic in ${q.id}`);
      assert.ok(
        typeof q.lessonOrder === 'number' && q.lessonOrder >= 1 && q.lessonOrder <= phase.lessons.length,
        `invalid lessonOrder in ${q.id}`,
      );
    }
  }
  assert.equal(seenVideoIds.size, 26);
  assert.equal(isDriveVideo({ driveFileId: 'vet-phase-1-lesson-1', mimeType: 'text/markdown' }), false);
  assert.equal(isDriveVideo({ driveFileId: 'vet-phase-1-lesson-1', mimeType: 'text/html' }), false);
  assert.equal(isReadingLesson({ mimeType: 'text/markdown' }), true);
  assert.equal(supportsPlaybackTracking({ driveFileId: 'vet-phase-1-lesson-1', mimeType: 'text/markdown' }), false);
});

test('canSelfEnrollInCareer allows only one active/paused path unless user is ADMIN', () => {
  assert.deepEqual(canSelfEnrollInCareer([], 'career-a', 'EXTERNAL'), {
    allowed: true,
    conflictingCareerId: null,
  });
  assert.deepEqual(canSelfEnrollInCareer([{ careerPathId: 'career-a', status: 'ACTIVE' }], 'career-a', 'EXTERNAL'), {
    allowed: true,
    conflictingCareerId: null,
  });
  assert.deepEqual(canSelfEnrollInCareer([{ careerPathId: 'career-a', status: 'ACTIVE' }], 'career-b', 'EXTERNAL'), {
    allowed: false,
    conflictingCareerId: 'career-a',
  });
  assert.deepEqual(canSelfEnrollInCareer([{ careerPathId: 'career-a', status: 'PAUSED' }], 'career-b', 'MENTEE'), {
    allowed: false,
    conflictingCareerId: 'career-a',
  });
  assert.deepEqual(canSelfEnrollInCareer([{ careerPathId: 'career-a', status: 'COMPLETED' }], 'career-b', 'EXTERNAL'), {
    allowed: true,
    conflictingCareerId: null,
  });
  assert.deepEqual(canSelfEnrollInCareer([{ careerPathId: 'career-a', status: 'ACTIVE' }], 'career-b', 'ADMIN'), {
    allowed: true,
    conflictingCareerId: null,
  });
});

test('assignCareerEnrollmentSchema requires userId or email and defaults enrollLinkedCourses=true', () => {
  assert.equal(assignCareerEnrollmentSchema.safeParse({}).success, false);
  const ok = assignCareerEnrollmentSchema.safeParse({ email: 'aversonjzn@gmail.com' });
  assert.equal(ok.success, true);
  if (ok.success) {
    assert.equal(ok.data.status, 'ACTIVE');
    assert.equal(ok.data.enrollLinkedCourses, true);
  }
});

test('buildQuizReinforcementPlan diagnoses weak topics and lesson links without leaking answer keys', () => {
  const plan = buildQuizReinforcementPlan({
    questions: [
      {
        text: 'Pregunta sobre ADN',
        options: ['A', 'B', 'C', 'D'],
        correctIndex: 0,
        topic: 'Bioquímica y ácidos nucleicos',
        lessonOrder: 1,
      },
      {
        text: 'Pregunta sobre Mendel',
        options: ['A', 'B', 'C', 'D'],
        correctIndex: 2,
        topic: 'Genética Mendeliana',
        lessonOrder: 3,
      },
      {
        text: 'Pregunta sobre Zoonosis',
        options: ['A', 'B', 'C', 'D'],
        correctIndex: 1,
        topic: 'Microbiología e inmunidad',
        lessonOrder: 4,
      },
    ],
    answers: { 0: 0, 1: 0, 2: 3 },
    lessons: [
      { id: 'l1', order: 1, title: '3.1 Bioquímica' },
      { id: 'l3', order: 3, title: '3.3 Genética' },
      { id: 'l4', order: 4, title: '3.4 Microbiología' },
    ],
    scorePercentage: 33,
    passingScore: 80,
  });

  assert.equal(plan.missedCount, 2);
  assert.equal(plan.totalCount, 3);
  assert.equal(plan.pointsNeeded, 47);
  assert.equal(plan.masteryLevel, 'CRITICAL');
  assert.equal(plan.weakTopics.length, 2);
  assert.equal(plan.weakTopics[0].recommendedLessonId, 'l3');
  assert.equal(plan.weakTopics[1].recommendedLessonId, 'l4');
  assert.ok(plan.nextCycleSteps.length >= 2);
  const serialized = JSON.stringify(plan);
  assert.ok(!serialized.includes('correctIndex'), 'must not expose correctIndex');
  assert.ok(!serialized.includes('explanation'), 'must not expose explanation');
});
