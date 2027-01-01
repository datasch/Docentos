/**
 * Tipos de Datos y Modelos
 * Academia Giantucchi
 */

export type UserRole = 'ADMIN' | 'MENTOR' | 'MENTEE' | 'PUBLIC_USER' | 'VIP' | 'EXTERNAL';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl?: string;
  strikes?: number;
  isActive?: boolean;
}

/** Un curso concreto de un mentee, con su progreso en ese curso. */
export interface MenteeCourseAssignment {
  assignmentId: string;
  courseId: string;
  courseTitle: string;
  mentorId: string;
  courseProgress: number;
  completedVideosCount: number;
  totalVideosCount: number;
  lastActiveDate: string;
  status: string;
}

/**
 * Una ficha por persona, no por asignacion. Los contadores de primer nivel
 * suman todos sus cursos; el detalle curso a curso va en `courses`.
 */
export interface MenteeStudent {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  assignedMentorId?: string;
  courseProgress: number; // 0 to 100
  completedVideosCount: number;
  totalVideosCount: number;
  lastActiveDate: string;
  status: 'ACTIVE' | 'PENDING' | 'GRADUATED';
  strikes?: number;
  isActive?: boolean;
  courses: MenteeCourseAssignment[];
}

/** Cuenta a la que se le puede repartir un curso. */
export interface MenteeCandidate {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

export interface QuizQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AcademiaPlugin {
  id: string;
  name: string;
  description: string;
  version: string;
  enabled: boolean;
  category: 'certificates' | 'quizzes' | 'integrations' | 'analytics' | 'meetings' | 'custom';
  icon: string;
  config: Record<string, any>;
}

export interface CourseResource {
  id: string;
  courseId: string;
  moduleId?: string | null;
  /** Lección a la que pertenece; sin ella el recurso es del módulo o del curso. */
  videoId?: string | null;
  title: string;
  description?: string | null;
  kind: 'FILE' | 'LINK';
  source: 'GOOGLE_DRIVE' | 'EXTERNAL_URL' | 'DEMO';
  mimeType?: string | null;
  sizeBytes?: string | null;
  order: number;
  downloadUrl: string;
  createdAt?: string;
  updatedAt?: string;
}

// ── Importación de cursos desde Google Drive ────────────────────────
// Reflejan lo que devuelve `server/courseImportPlan.ts`. El plan viaja entero
// del servidor al navegador y de vuelta: aquí se edita, allí se revalida.

export type ImportContentKind =
  | 'video'
  | 'audio'
  | 'pdf'
  | 'doc'
  | 'slides'
  | 'sheet'
  | 'image'
  | 'note'
  | 'web'
  | 'subtitle'
  | 'archive'
  | 'other';

export interface PlannedLesson {
  key: string;
  title: string;
  originalName: string;
  driveFileId: string;
  embedUrl: string;
  mimeType: string;
  contentKind: ImportContentKind;
  duration: string;
  durationSeconds: number;
  durationEstimated: boolean;
  sizeBytes: number;
  include: boolean;
}

export interface PlannedResource {
  key: string;
  kind: 'subtitle' | 'attachment';
  title: string;
  originalName: string;
  driveFileId: string;
  downloadUrl: string;
  mimeType: string;
  sizeBytes: number;
  contentKind: ImportContentKind;
  pairedWithLessonKey: string | null;
  include: boolean;
}

export interface PlannedModule {
  key: string;
  title: string;
  originalName: string;
  path: string[];
  lessons: PlannedLesson[];
  resources: PlannedResource[];
  include: boolean;
}

export interface ImportPlan {
  title: string;
  category: string;
  description: string;
  sourceUrl: string;
  sourceFolderId: string;
  strategy: 'public' | 'apikey';
  modules: PlannedModule[];
  aiOrganized: boolean;
  stats: {
    foldersScanned: number;
    filesFound: number;
    lessons: number;
    resources: number;
    subtitles: number;
    skipped: number;
    minutes: number;
  };
  limits: { depthReached: boolean; nodeLimitReached: boolean; timedOut: boolean };
  incomplete: boolean;
}

export interface ImportPreviewResponse {
  success: boolean;
  plan: ImportPlan;
  existingCourse: { id: string; title: string; createdAt: string } | null;
  aiAvailable: boolean;
  aiProvider: 'openai' | 'deepseek' | 'none';
  elapsedMs: number;
}

export interface ImportOrganizeResponse {
  success: boolean;
  organized: boolean;
  plan: ImportPlan;
  provider?: string;
  model?: string;
  elapsedMs?: number;
  /** Por qué la propuesta de la IA no se aplicó, cuando no se aplicó. */
  reason?: string;
}

export interface ImportApplyResponse {
  success: boolean;
  mode: 'create' | 'append';
  courseId: string;
  course: Course | null;
  created: { modules: number; lessons: number; resources: number };
  skipped: { lessons: number; resources: number };
}

export interface CertificateRecord {
  id: string;
  verificationCode: string;
  courseId: string;
  courseTitle: string;
  recipientName: string;
  completionPercent: number;
  issuedAt: string;
  revokedAt?: string | null;
  revocationReason?: string | null;
  userId?: string;
  userName?: string;
  userEmail?: string;
}

export interface CourseEnrollmentRecord {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  courseId: string;
  courseTitle?: string;
  status: 'ACTIVE' | 'COMPLETED' | 'REVOKED' | 'EXPIRED';
  source: 'PAYMENT' | 'ADMIN' | 'MENTORSHIP' | 'IMPORT';
  accessExpiresAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  courseId: string;
  courseTitle?: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'PARTIALLY_REFUNDED' | 'REFUNDED';
  completedAt?: string | null;
  hasAccess?: boolean;
}

export interface VideoDriveLink {
  id: string;
  driveFileId: string;
  title: string;
  description?: string;
  duration?: string;
  mimeType: string;
  embedUrl: string;
  /** URL editable (YouTube / Google Drive / HTTPS) expuesta únicamente a staff para editar el temario. */
  sourceUrl?: string;
  previewUrl?: string | null;
  playbackUrl?: string;
  streamUrl?: string;
  youtubeVideoId?: string;
  source?: 'GOOGLE_DRIVE' | 'EXTERNAL_URL' | 'DEMO' | 'YOUTUBE' | string;
  /** Quien reproduce, resuelto en el servidor a partir de la URL real. */
  provider?: 'youtube' | 'drive' | 'embed';
  order: number;
  meetingType?: 'meet' | 'jitsi' | 'async_record' | string;
  meetingUrl?: string;
  scheduledAt?: string;
  isLive?: boolean;
}

export interface Module {
  id: string;
  title: string;
  description?: string;
  order: number;
  videos: VideoDriveLink[];
  resources?: CourseResource[];
}

export interface Course {
  id: string;
  title: string;
  description: string;
  price: number;
  currency?: string;
  published: boolean;
  publishedAt?: string | null;
  isDemo?: boolean;
  category: string;
  coverImage: string;
  /**
   * Progresion secuencial: el temario se abre de modulo en modulo, y cada uno
   * espera a que el anterior este terminado. Apagado, el curso se ve entero.
   */
  sequentialUnlock?: boolean;
  /**
   * Abierto a cualquier cuenta registrada. Apagado —lo normal— el acceso lo
   * concede administracion persona a persona; el precio ya no abre nada.
   */
  openToAllRegistered?: boolean;
  modules: Module[];
  resources?: CourseResource[];
  hasAccess?: boolean;
  accessReason?: string;
  userRole?: UserRole;
  requiresPaywall?: boolean;
  mentors?: { id: string; name: string; email: string; avatarUrl?: string | null }[];
  assignedMentor?: { id: string; name: string; email: string; avatarUrl?: string | null } | null;
  hasPendingRequest?: boolean;
  /** Enlace a la playlist de YouTube de origen (solo visible para staff en la edición del temario). */
  youtubePlaylistUrl?: string | null;
  youtubePlaylistTitle?: string | null;
  /** ID de la carpeta de Google Drive de origen, si el curso se importó desde Drive (solo staff). */
  driveFolderId?: string | null;
}

export interface MentorshipComment {
  id: string;
  videoId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  userAvatar?: string;
  content: string;
  isMentorResponse: boolean;
  isResolved: boolean;
  likes: number;
  createdAt: string;
  replies?: MentorshipComment[];
  /**
   * De donde salio la pregunta. Solo lo rellena la bandeja del mentor, que
   * recorre todo el catalogo: en el reproductor el contexto es la propia
   * pantalla y el servidor no lo repite.
   */
  videoTitle?: string | null;
  moduleTitle?: string | null;
  courseId?: string | null;
  courseTitle?: string | null;
}

export interface DriveVideoFile {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  webContentLink?: string;
  webViewLink?: string;
  embedUrl: string;
  duration?: string;
  size?: string;
  createdTime?: string;
}

/**
 * Lo que devuelve `GET /api/courses/:courseId/access`.
 *
 * Declaraba `isVipOrAdmin`, que el servidor no emite desde que el acceso se
 * resuelve con `getCourseAccessDecision`, y omitia cuatro campos que si emite.
 * Un tipo que no describe la respuesta real no protege de nada: promete un
 * booleano que siempre llega `undefined`.
 */
export interface CourseAccessStatus {
  courseId: string;
  userRole: UserRole;
  hasAccess: boolean;
  /** Por que se concedio o se nego: 'admin', 'vip_membership', 'not_authenticated'... */
  reason?: string;
  hasPaid: boolean;
  hasEnrollment?: boolean;
  hasMentorshipAssignment?: boolean;
  priceUSD: number;
  currency?: string;
  mentors?: { id: string; name: string; email: string; avatarUrl?: string | null }[];
  mentor?: { id: string; name: string; email: string; avatarUrl?: string | null } | null;
  hasPendingRequest?: boolean;
}

export interface CourseAccessRequest {
  id: string;
  menteeId: string;
  menteeName: string;
  menteeEmail: string;
  menteeAvatarUrl?: string | null;
  courseId: string;
  courseTitle: string;
  mentorId: string;
  status: string;
  createdAt: string;
}

export interface TTSGuide {
  id: string;
  courseId: string;
  moduleId?: string;
  videoId?: string;
  title: string;
  scriptText: string;
  voiceId: string;
  voiceSpeed: number;
  mentorName: string;
  avatarUrl?: string;
  xpReward: number;
  createdAt: string;
}

/**
 * Testimonio de la portada. Lo escribe una persona usuaria y alguien de
 * administracion lo aprueba; el nombre y el avatar se leen de su ficha en cada
 * peticion, no se copian al aprobarlo.
 */
export interface LandingTestimonial {
  id: string;
  name: string;
  avatarUrl: string;
  comment: string;
  rating: number;
  createdAt?: string;
}

export type TestimonialStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/** La misma ficha con el estado, para la cola de moderacion y el formulario. */
export interface ModeratedTestimonial extends LandingTestimonial {
  userId: string;
  status: TestimonialStatus;
  moderatedAt: string | null;
}

export interface LandingBenefit {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface LandingConfig {
  heroTitle: string;
  heroSubtitle: string;
  heroMediaUrl: string;
  heroCtaText: string;
  heroCtaLink: string;
  heroSecondaryCtaText: string;
  heroSecondaryCtaLink: string;
  featuredCourseIds: string[];
  bannerEnabled: boolean;
  bannerText: string;
  bannerLinkText: string;
  bannerLinkUrl: string;
  /** Prueba social del hero; si falta cualquiera de las dos, no se pinta. */
  trustRating: string;
  trustAudience: string;
  benefits: LandingBenefit[];
  testimonials: LandingTestimonial[];
  footerText: string;
  githubUrl: string;
  discordUrl: string;
  twitterUrl: string;
  linkedinUrl: string;
}

export interface VideoNote {
  id: string;
  videoId: string;
  userId: string;
  timestampSeconds: number;
  content: string;
  createdAt: string;
}

export type MeetingType = 'meet' | 'jitsi' | 'async_record';

export interface Meeting {
  id: string;
  title: string;
  description?: string | null;
  meetingType: MeetingType | string;
  meetingUrl: string;
  scheduledAt: string;
  isLive: boolean;
  courseId?: string | null;
  courseTitle?: string | null;
  moduleId?: string | null;
  moduleTitle?: string | null;
  hostId?: string | null;
  hostName?: string | null;
  recordingUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateMeetingInput {
  title: string;
  description?: string;
  meetingType: MeetingType | string;
  meetingUrl: string;
  scheduledAt?: string;
  isLive?: boolean;
  courseId?: string;
  moduleId?: string;
  recordingUrl?: string;
}

export interface UpdateMeetingInput {
  title?: string;
  description?: string;
  meetingType?: MeetingType | string;
  meetingUrl?: string;
  scheduledAt?: string;
  isLive?: boolean;
  courseId?: string | null;
  moduleId?: string | null;
  recordingUrl?: string | null;
}

// ── AI YouTube Course Builder ───────────────────────────────────────────────

export type YouTubePrivacyStatus = 'PUBLIC' | 'UNLISTED' | 'PRIVATE' | 'UNKNOWN';

export interface YouTubeConnectionStatus {
  connected: boolean;
  googleEmail?: string;
  tokenExpiresAt?: string | null;
  isExpired?: boolean;
  scopesGranted?: string;
}

export interface YouTubeVideoItem {
  id: string;
  youtubeId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  channelTitle: string;
  durationSeconds: number;
  durationFormatted: string;
  privacyStatus: YouTubePrivacyStatus;
  position: number;
  customOrder: number;
  excluded: boolean;
  publishedAt?: string | null;
}

export interface YouTubePlaylistData {
  id: string;
  youtubeId: string;
  title: string;
  description: string;
  channelTitle: string;
  thumbnailUrl: string;
  privacyStatus: YouTubePrivacyStatus;
  itemCount: number;
  publishedAt?: string | null;
  lastSyncedAt?: string | null;
  videos: YouTubeVideoItem[];
}

export interface YouTubeSearchPlaylistResult {
  youtubeId: string;
  title: string;
  description: string;
  channelTitle: string;
  thumbnailUrl: string;
  publishedAt?: string | null;
}

export interface GeneratedLessonDraft {
  title: string;
  description: string;
  learningObjectives: string[];
  youtubeVideoId: string;
  durationSeconds: number;
  durationFormatted?: string;
  order: number;
  summary?: string;
  comprehensionQuestions?: string[];
}

export interface GeneratedModuleDraft {
  title: string;
  description: string;
  objectives: string[];
  order: number;
  lessons: GeneratedLessonDraft[];
}

export interface GeneratedCourseDraft {
  course: {
    title: string;
    description: string;
    summary: string;
    level: string;
    requirements: string[];
    targetAudience: string[];
    generalObjectives: string[];
    category?: string;
    coverImage?: string;
  };
  modules: GeneratedModuleDraft[];
}

export interface YouTubeAiJob {
  id: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  progress: number;
  provider: string;
  errorMessage?: string | null;
  result?: GeneratedCourseDraft | null;
  courseId?: string | null;
  createdAt: string;
  completedAt?: string | null;
}



