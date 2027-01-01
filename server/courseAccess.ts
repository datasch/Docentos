import type { AuthenticatedUser, UserRole } from './authMiddleware.js';
import type { PaymentStatus } from '../generated/prisma/client.js';
import { prisma } from './prisma.js';
import { parseVideoSource } from '../src/lib/videoParser.js';

/**
 * Criterio unico para considerar que un registro de `Payment` concede acceso
 * pagado permanente al curso. Excluye explicitamente registros gratuitos
 * (`amount <= 0` o `provider: 'creators_cn'`), cuyo acceso debe gobernarse
 * unicamente por `CourseEnrollment` para que pueda revocarse o expirar.
 */
export const PAID_ACCESS_PAYMENT_WHERE = {
  status: { in: ['COMPLETED', 'PARTIALLY_REFUNDED'] as PaymentStatus[] },
  amount: { gt: 0 },
  provider: { not: 'creators_cn' },
};

export type CourseAccessReason =
  | 'admin'
  | 'vip_membership'
  | 'member_access'
  | 'confirmed_payment'
  | 'active_enrollment'
  | 'mentorship_assignment'
  | 'mentor_assignment'
  | 'not_authenticated'
  | 'not_authorized';

export interface CourseAccessDecision {
  allowed: boolean;
  reason: CourseAccessReason;
  hasPaid: boolean;
  hasEnrollment: boolean;
  hasMentorshipAssignment: boolean;
}

export const COURSE_ROLE_PERMISSIONS: Record<UserRole, readonly string[]> = {
  ADMIN: ['catalog:view', 'course:manage', 'course:publish', 'content:view:any', 'enrollment:manage'],
  MENTOR: ['catalog:view', 'content:view:assigned', 'mentorship:manage:assigned'],
  MENTEE: ['catalog:view', 'content:view:enrolled', 'progress:update:self'],
  VIP: ['catalog:view', 'content:view:published', 'progress:update:self'],
  PUBLIC_USER: ['catalog:view', 'content:view:purchased', 'progress:update:self'],
  EXTERNAL: ['catalog:view', 'content:view:purchased-or-assigned', 'progress:update:self'],
};

/**
 * Convertir una cuenta existente en MENTEE le retira los accesos ligados a su
 * rol previo (por ejemplo la membresia VIP y su acceso a los cursos
 * publicados), asi que es una operacion reservada a administracion. Un mentor
 * solo puede asignar cuentas nuevas o que ya sean mentees.
 *
 * NOTA (14 sep 2026): hoy no la llama nadie. "Asignar Nuevo Mentee" dejo de
 * convertir cuentas —asigna el curso y deja el rol como esta— porque el acceso
 * lo concede `MenteeAssignment`, no el rol, y la conversion solo restaba. La
 * regla se conserva, con sus pruebas, porque sigue siendo cierta: el dia que
 * algo vuelva a cambiar el rol de una cuenta, tiene que pasar por aqui. Si se
 * decide que ese dia no va a llegar, esto y sus pruebas se borran juntos.
 */
export function canConvertAccountToMentee(actorRole: UserRole, targetRole: UserRole | null): boolean {
  if (targetRole === null || targetRole === 'MENTEE') return true;
  return actorRole === 'ADMIN';
}

function enrollmentIsCurrent(enrollment: { status: string; accessExpiresAt: Date | null } | null) {
  if (!enrollment || !['ACTIVE', 'COMPLETED'].includes(enrollment.status)) return false;
  return !enrollment.accessExpiresAt || enrollment.accessExpiresAt.getTime() > Date.now();
}

/** Decision que no depende de pagos ni matriculas: todos los indicadores en falso. */
function decision(allowed: boolean, reason: CourseAccessReason): CourseAccessDecision {
  return { allowed, reason, hasPaid: false, hasEnrollment: false, hasMentorshipAssignment: false };
}

type CourseAccessInput = { id: string; published: boolean; price: number; openToAllRegistered: boolean };

/**
 * Resuelve la parte del permiso que no necesita consultar matriculas ni pagos.
 * Devuelve null cuando el curso todavia requiere comprobar los datos del usuario.
 */
function resolveStaticDecision(
  user: AuthenticatedUser | undefined,
  course: CourseAccessInput,
): CourseAccessDecision | null {
  if (user?.role === 'ADMIN') return decision(true, 'admin');
  // Sin cuenta no se entra a ningun curso. El precio ya no abre nada por si
  // solo: un curso a 0 sigue necesitando que administracion lo conceda, salvo
  // que la cuenta sea miembro y el curso tenga acceso para miembros.
  if (!user) return decision(false, 'not_authenticated');
  // La bandera existente se conserva en la BD; solo abre cursos para miembros.
  if (course.published && course.openToAllRegistered && ['MENTEE', 'MENTOR'].includes(user.role)) {
    return decision(true, 'member_access');
  }
  if (user.role === 'VIP' && course.published) return decision(true, 'vip_membership');
  return null;
}

function combineDecision(hasPaid: boolean, hasEnrollment: boolean, hasMenteeAssignment: boolean, hasMentorAssignment: boolean) {
  let reason: CourseAccessReason = 'not_authorized';
  if (hasPaid) reason = 'confirmed_payment';
  else if (hasEnrollment) reason = 'active_enrollment';
  else if (hasMenteeAssignment) reason = 'mentorship_assignment';
  else if (hasMentorAssignment) reason = 'mentor_assignment';

  return {
    allowed: hasPaid || hasEnrollment || hasMenteeAssignment || hasMentorAssignment,
    reason,
    hasPaid,
    hasEnrollment,
    hasMentorshipAssignment: hasMenteeAssignment || hasMentorAssignment,
  };
}

/**
 * Version por lotes de getCourseAccessDecision para el catalogo. Resolver curso
 * por curso lanzaba cinco consultas por cada fila listada; aqui se agrupan en
 * cuatro consultas totales, con las mismas reglas de permiso.
 */
export async function getCourseAccessDecisions(
  user: AuthenticatedUser | undefined,
  courses: CourseAccessInput[],
): Promise<Map<string, CourseAccessDecision>> {
  const decisions = new Map<string, CourseAccessDecision>();
  const pendingIds: string[] = [];

  for (const course of courses) {
    const staticDecision = resolveStaticDecision(user, course);
    if (staticDecision) decisions.set(course.id, staticDecision);
    else pendingIds.push(course.id);
  }

  if (!user || pendingIds.length === 0) return decisions;

  const [payments, enrollments, menteeAssignments, mentorAssignments, courseMentorAssignments] = await Promise.all([
    prisma.payment.findMany({
      where: {
        userId: user.id,
        courseId: { in: pendingIds },
        ...PAID_ACCESS_PAYMENT_WHERE,
      },
      select: { courseId: true },
    }),
    prisma.courseEnrollment.findMany({
      where: { userId: user.id, courseId: { in: pendingIds } },
      select: { courseId: true, status: true, accessExpiresAt: true },
    }),
    prisma.menteeAssignment.findMany({
      where: { menteeId: user.id, courseId: { in: pendingIds }, status: { in: ['ACTIVE', 'GRADUATED'] } },
      select: { courseId: true },
    }),
    user.role === 'MENTOR'
      ? prisma.menteeAssignment.findMany({
        where: { mentorId: user.id, courseId: { in: pendingIds }, status: { in: ['ACTIVE', 'GRADUATED'] } },
        select: { courseId: true },
      })
      : Promise.resolve([] as { courseId: string }[]),
    // El mentor asignado al curso (CourseMentor) también entra, aunque todavía
    // no tenga alumnos: es el mismo ámbito que ya usa su panel de mentoría y
    // sin él no podía responder las consultas del curso.
    user.role === 'MENTOR'
      ? prisma.courseMentor.findMany({
        where: { mentorId: user.id, courseId: { in: pendingIds } },
        select: { courseId: true },
      })
      : Promise.resolve([] as { courseId: string }[]),
  ]);

  const paidCourseIds = new Set(payments.map((payment) => payment.courseId));
  const menteeCourseIds = new Set(menteeAssignments.map((assignment) => assignment.courseId));
  const mentorCourseIds = new Set([
    ...mentorAssignments.map((assignment) => assignment.courseId),
    ...courseMentorAssignments.map((assignment) => assignment.courseId),
  ]);
  const enrollmentByCourse = new Map(enrollments.map((enrollment) => [enrollment.courseId, enrollment]));

  for (const courseId of pendingIds) {
    decisions.set(
      courseId,
      combineDecision(
        paidCourseIds.has(courseId),
        enrollmentIsCurrent(enrollmentByCourse.get(courseId) || null),
        menteeCourseIds.has(courseId),
        mentorCourseIds.has(courseId),
      ),
    );
  }

  return decisions;
}

export async function getCourseAccessDecision(
  user: AuthenticatedUser | undefined,
  courseId: string,
): Promise<CourseAccessDecision> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, published: true, price: true, openToAllRegistered: true },
  });

  if (!course) return decision(false, 'not_authorized');

  const staticDecision = resolveStaticDecision(user, course);
  if (staticDecision) return staticDecision;

  const [payment, enrollment, menteeAssignment, mentorAssignment, courseMentorAssignment] = await Promise.all([
    prisma.payment.findFirst({
      where: {
        userId: user.id,
        courseId,
        ...PAID_ACCESS_PAYMENT_WHERE,
      },
      select: { id: true },
    }),
    prisma.courseEnrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId } },
      select: { status: true, accessExpiresAt: true },
    }),
    prisma.menteeAssignment.findFirst({
      where: { menteeId: user.id, courseId, status: { in: ['ACTIVE', 'GRADUATED'] } },
      select: { id: true },
    }),
    user.role === 'MENTOR'
      ? prisma.menteeAssignment.findFirst({
        where: { mentorId: user.id, courseId, status: { in: ['ACTIVE', 'GRADUATED'] } },
        select: { id: true },
      })
      : Promise.resolve(null),
    // Mismo criterio que getCourseAccessDecisions: el mentor asignado al curso entra.
    user.role === 'MENTOR'
      ? prisma.courseMentor.findFirst({
        where: { mentorId: user.id, courseId },
        select: { id: true },
      })
      : Promise.resolve(null),
  ]);

  return combineDecision(
    Boolean(payment),
    enrollmentIsCurrent(enrollment),
    Boolean(menteeAssignment),
    Boolean(mentorAssignment) || Boolean(courseMentorAssignment),
  );
}

export async function userHasCourseAccess(user: AuthenticatedUser | undefined, courseId: string) {
  return (await getCourseAccessDecision(user, courseId)).allowed;
}

export async function userHasVideoAccess(user: AuthenticatedUser | undefined, videoId: string) {
  const video = await prisma.videoDriveLink.findUnique({
    where: { id: videoId },
    select: { module: { select: { courseId: true } } },
  });
  return video ? userHasCourseAccess(user, video.module.courseId) : false;
}

/**
 * Acceso a un modulo, resuelto por el curso al que pertenece.
 *
 * Mismo patron que `userHasVideoAccess`: el modulo no tiene permisos propios,
 * los hereda de su curso. Existe porque los examenes viven colgados de un
 * modulo y hasta ahora se servian sin comprobar nada.
 */
export async function userHasModuleAccess(user: AuthenticatedUser | undefined, moduleId: string) {
  const modulo = await prisma.module.findUnique({
    where: { id: moduleId },
    select: { courseId: true },
  });
  return modulo ? userHasCourseAccess(user, modulo.courseId) : false;
}

export async function userHasResourceAccess(user: AuthenticatedUser | undefined, resourceId: string) {
  const resource = await prisma.courseResource.findUnique({
    where: { id: resourceId },
    select: { courseId: true },
  });
  return resource ? userHasCourseAccess(user, resource.courseId) : false;
}

export async function getVideoForAccess(user: AuthenticatedUser | undefined, videoId: string) {
  const video = await prisma.videoDriveLink.findUnique({
    where: { id: videoId },
    include: { module: { select: { courseId: true } } },
  });
  if (!video) return { status: 404, error: 'Video no encontrado.', code: 'VIDEO_NOT_FOUND', video: null };

  const hasAccess = await userHasCourseAccess(user, video.module.courseId);
  if (!hasAccess) {
    return { status: 403, error: 'No tienes autorización para ver este video.', code: 'VIDEO_ACCESS_DENIED', video: null };
  }
  return { status: 200, error: null, video };
}

function serializeResource(resource: any) {
  return {
    id: resource.id,
    courseId: resource.courseId,
    moduleId: resource.moduleId,
    videoId: resource.videoId ?? null,
    title: resource.title,
    description: resource.description,
    kind: resource.kind,
    source: resource.source,
    mimeType: resource.mimeType,
    sizeBytes: resource.sizeBytes == null ? null : String(resource.sizeBytes),
    order: resource.order,
    downloadUrl: `/api/content/resources/${encodeURIComponent(resource.id)}`,
    createdAt: resource.createdAt,
    updatedAt: resource.updatedAt,
  };
}

/** 75 -> "1:15", 3725 -> "1:02:05". */
export function formatClockDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/**
 * Duración que ve el alumno. La guardada como texto puede ser una estimación
 * (al importar de Drive se calcula por el tamaño del archivo, y las lecciones
 * creadas a mano llevan '20:00'). En cuanto se conoce la duración real del
 * medio —metadatos de Drive o YouTube, o la que informa el reproductor— se usa esa.
 */
function displayDuration(video: any): string | null {
  const real = Number(video.mediaDurationSeconds);
  if (Number.isFinite(real) && real > 0) return formatClockDuration(real);
  return video.duration ?? null;
}

export function buildEditableVideoSourceUrl(video: any): string {
  const rawEmbed = String(video.embedUrl || '').trim();
  const rawPreview = String(video.previewUrl || '').trim();
  const rawDriveId = String(video.driveFileId || '').trim();
  const isSyntheticId = !rawDriveId || rawDriveId.startsWith('pending-') || rawDriveId.startsWith('external-');
  const parsed = parseVideoSource(rawEmbed || rawPreview || (!isSyntheticId ? rawDriveId : ''));

  if (parsed.provider === 'youtube' || video.source === 'YOUTUBE') {
    const ytId = parsed.videoId || (!isSyntheticId ? rawDriveId : '');
    if (ytId) return `https://www.youtube.com/watch?v=${ytId}`;
  }

  if (parsed.provider === 'drive' || video.source === 'GOOGLE_DRIVE') {
    const driveId = parsed.videoId || (!isSyntheticId ? rawDriveId : '');
    if (driveId) return `https://drive.google.com/file/d/${driveId}/view`;
  }

  if (rawEmbed && /^https?:\/\//i.test(rawEmbed)) {
    return rawEmbed;
  }

  if (!isSyntheticId) {
    return rawDriveId;
  }

  return '';
}

function serializeVideo(video: any, includeStaffSources = false) {
  const parsed = parseVideoSource(video.embedUrl || video.previewUrl || video.driveFileId || '');
  const provider = parsed.provider;
  const youtubeVideoId =
    provider === 'youtube'
      ? parsed.videoId || (video.source === 'YOUTUBE' ? video.driveFileId : undefined)
      : undefined;

  return {
    id: video.id,
    title: video.title,
    description: video.description,
    duration: displayDuration(video),
    mimeType: video.mimeType,
    source: video.source,
    // Quien reproduce, sin decir que archivo. `playbackUrl` apunta a nuestra
    // ruta de acceso, asi que el navegador no puede deducir el proveedor de
    // ella, y `source` no basta: hay clases guardadas como EXTERNAL_URL cuya
    // URL es un `preview` de Drive. El reproductor necesita el dato porque cada
    // proveedor pide un alto minimo distinto, y sin el se maquetaba a ciegas.
    provider,
    youtubeVideoId,
    ...(includeStaffSources
      ? {
          driveFileId: video.driveFileId,
          embedUrl: video.embedUrl,
          sourceUrl: buildEditableVideoSourceUrl(video),
        }
      : {}),
    order: video.order,
    meetingType: video.meetingType || null,
    meetingUrl: video.meetingUrl || null,
    scheduledAt: video.scheduledAt ? (video.scheduledAt instanceof Date ? video.scheduledAt.toISOString() : video.scheduledAt) : null,
    isLive: Boolean(video.isLive),
    playbackUrl: `/api/content/videos/${encodeURIComponent(video.id)}`,
    streamUrl: provider === 'drive' ? `/api/content/videos/${encodeURIComponent(video.id)}/stream` : undefined,
    createdAt: video.createdAt,
    updatedAt: video.updatedAt,
  };
}

export function serializeCourseForViewer(
  course: any,
  hasAccess: boolean,
  options?: { includeStaffSources?: boolean },
) {
  const includeStaffSources = Boolean(options?.includeStaffSources);
  const playlistYoutubeId = course.aiJob?.playlist?.youtubeId || null;
  const base = {
    id: course.id,
    title: course.title,
    description: course.description,
    price: course.price,
    currency: course.currency,
    published: course.published,
    publishedAt: course.publishedAt,
    isDemo: course.isDemo,
    coverImage: course.coverImage,
    category: course.category,
    // El temario del alumno necesita saber si el curso abre los modulos de uno
    // en uno: sin este dato el candado no se puede pintar.
    sequentialUnlock: Boolean(course.sequentialUnlock),
    // El panel pinta con esto el estado del boton "Todos los registrados".
    openToAllRegistered: Boolean(course.openToAllRegistered),
    ...(includeStaffSources
      ? {
          youtubePlaylistUrl: playlistYoutubeId ? `https://www.youtube.com/playlist?list=${playlistYoutubeId}` : null,
          youtubePlaylistTitle: course.aiJob?.playlist?.title || null,
          driveFolderId: course.driveFolderId || null,
        }
      : {}),
    mentors: (course.mentors || []).map((m: any) => ({
      id: m.mentor?.id || m.id || m.mentorId,
      name: m.mentor?.name || m.name || 'Mentor',
      email: m.mentor?.email || m.email || '',
      avatarUrl: m.mentor?.avatarUrl || m.avatarUrl || null,
    })),
    assignedMentor: course.assignedMentor || null,
    createdAt: course.createdAt,
    updatedAt: course.updatedAt,
  };

  if (!hasAccess) return { ...base, modules: [], resources: [] };

  return {
    ...base,
    resources: (course.resources || []).filter((resource: any) => !resource.moduleId).map(serializeResource),
    modules: (course.modules || []).map((module: any) => ({
      id: module.id,
      title: module.title,
      description: module.description,
      order: module.order,
      videos: (module.videos || []).map((video: any) => serializeVideo(video, includeStaffSources)),
      resources: (module.resources || []).map(serializeResource),
      createdAt: module.createdAt,
      updatedAt: module.updatedAt,
    })),
  };
}

export function serializeCourseForAdmin(course: any) {
  return {
    ...course,
    resources: (course.resources || []).map((resource: any) => ({
      ...resource,
      sizeBytes: resource.sizeBytes == null ? null : String(resource.sizeBytes),
    })),
    modules: (course.modules || []).map((module: any) => ({
      ...module,
      resources: (module.resources || []).map((resource: any) => ({
        ...resource,
        sizeBytes: resource.sizeBytes == null ? null : String(resource.sizeBytes),
      })),
    })),
  };
}
