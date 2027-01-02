import type { QuizAttemptStatus } from './quizAttemptStatus';
import type { QuizReinforcementPlan } from './quizReinforcement';
/**
 * Cliente de API para Academia Giantucchi
 * Gestiona llamadas al backend de Express, RBAC y Google Drive
 */

import {
  User,
  Course,
  MentorshipComment,
  DriveVideoFile,
  CourseAccessStatus,
  MenteeStudent,
  MenteeCandidate,
  CourseAccessRequest,
  UserRole,
  TTSGuide,
  LandingConfig,
  LandingTestimonial,
  ModeratedTestimonial,
  TestimonialStatus,
  CertificateRecord,
  QuizQuestion,
  CourseEnrollmentRecord,
  CourseResource,
  PaymentRecord,
  ImportPlan,
  ImportPreviewResponse,
  ImportOrganizeResponse,
  ImportApplyResponse,
  Meeting,
  CreateMeetingInput,
  UpdateMeetingInput,
  YouTubeConnectionStatus,
  YouTubePlaylistData,
  YouTubeVideoItem,
  YouTubeAiJob,
  GeneratedCourseDraft,
  YouTubeSearchPlaylistResult,
} from '../types';
import type {
  ListeningAdminFilter,
  ListeningAdminResponse,
  ListeningStatus,
  ListeningSubmission,
  OwnListeningEntry,
  StaffListeningEntry,
} from './listeningTypes';
import type {
  CourseNpsStage,
  CourseNpsStatusResponse,
  CourseNpsSubmission,
  CourseNpsSummaryResponse,
} from './courseNps';

import { apiRequest as fetch, ApiRequestError } from './apiRequest';
import type { TutorChatTurn, TutorFeedbackRecord, TutorMode } from './tutorExperiment';
import type { WatchRanges } from './watchProgress';

export type AppNotificationType = 'qna.question' | 'qna.answered' | 'listening.message';

export interface AppNotification {
  id: string;
  type: AppNotificationType;
  title: string;
  body: string;
  data: {
    courseId?: string | null;
    courseTitle?: string | null;
    videoId?: string | null;
    videoTitle?: string | null;
    commentId?: string | null;
    authorName?: string | null;
    listeningEntryId?: string | null;
  };
  readAt: string | null;
  createdAt: string;
}

export interface WatchStatusResponse {
  success: boolean;
  tracked: boolean;
  ranges: WatchRanges;
  watchedSeconds: number;
  durationSeconds: number | null;
  fraction: number;
  unlocked: boolean;
  accepted?: boolean;
}

function listeningQuery(filter: object): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filter)) {
    if (value !== undefined && value !== '' && value !== null) params.set(key, String(value));
  }
  return params.toString();
}

export type LoginResponse = {
  success: boolean;
  user?: User;
  redirectPath?: string;
  twoFactorRequired?: boolean;
  challengeToken?: string;
  expiresInMinutes?: number;
};

export type TwoFactorStatus = {
  activo: boolean;
  configuracionPendiente: boolean;
  activadoEl: string | null;
  codigosDisponibles: number;
};

export interface ModerationHistoryEvent {
  id: string;
  action: 'strike_added' | 'strike_removed' | 'suspended' | 'reactivated' | 'auto_suspended';
  strikesBefore: number;
  strikesAfter: number;
  actorName: string;
  actorEmail: string;
  createdAt: string;
}

export const api = {

  // User & Auth
  /**
   * Inicia sesión con Single Sign-On (SSO) de Giantucchi (sb.giantucchi.com)
   * Valida credenciales corporativas o token de sesión y sincroniza automáticamente
   * los roles de staff (Estudiante VIP con bypass total) y mentee en PostgreSQL.
   */
  async ssoGiantucchi(credentials: { email?: string; password?: string; accessToken?: string }): Promise<LoginResponse & { ssoProvider?: string; assignedRoleName?: string }> {
    const res = await fetch('/api/auth/sso/giantucchi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al autenticar con Giantucchi');
    }
    return res.json();
  },

  /**
   * Inicia sesion.
   *
   * Con verificacion en dos pasos activa la respuesta **no trae usuario**:
   * trae `twoFactorRequired` y un `challengeToken` que hay que devolver en
   * `verifyTwoFactor`. Quien consuma esto tiene que mirar esa bandera antes que
   * `user`, porque hasta el segundo paso no hay sesion ninguna.
   */
  async login(email: string, password: string): Promise<LoginResponse> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al iniciar sesión');
    }
    return res.json();
  },

  async register(name: string, email: string, password: string): Promise<{ success: boolean; user: User; redirectPath: string }> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al registrar usuario');
    }
    return res.json();
  },

  async logout(): Promise<{ success: boolean }> {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    if (!res.ok) throw new Error('Error al cerrar sesión');
    return res.json();
  },

  /** Cierra el inicio de sesion con el codigo de la aplicacion o uno de recuperacion. */
  async verifyTwoFactor(
    challengeToken: string,
    code: string,
  ): Promise<{
    success: boolean;
    user: User;
    redirectPath: string;
    usedRecoveryCode: boolean;
    remainingRecoveryCodes: number;
  }> {
    const res = await fetch('/api/auth/2fa/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeToken, code }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo verificar el código');
    }
    return res.json();
  },

  async getTwoFactorStatus(): Promise<TwoFactorStatus> {
    const res = await fetch('/api/auth/2fa');
    if (!res.ok) throw new Error('No se pudo consultar el estado de la verificación en dos pasos');
    return res.json();
  },

  /** Genera el secreto y devuelve el QR. No activa nada todavia. */
  async startTwoFactorSetup(password: string): Promise<{ success: boolean; otpauthUri: string; qrDataUrl: string; secret: string }> {
    const res = await fetch('/api/auth/2fa/setup', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo iniciar la configuración');
    }
    return res.json();
  },

  async activateTwoFactor(code: string, password: string): Promise<{ success: boolean; recoveryCodes: string[]; message: string }> {
    const res = await fetch('/api/auth/2fa/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo activar la verificación en dos pasos');
    }
    return res.json();
  },

  async disableTwoFactor(password: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch('/api/auth/2fa', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo desactivar la verificación en dos pasos');
    }
    return res.json();
  },

  async regenerateRecoveryCodes(password: string): Promise<{ success: boolean; recoveryCodes: string[]; message: string }> {
    const res = await fetch('/api/auth/2fa/recovery-codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudieron generar códigos nuevos');
    }
    return res.json();
  },

  async getMe(): Promise<{
    authenticated: boolean;
    user: User | null;
    hasAccess: boolean;
    sessionExpiresAt?: string;
  }> {
    return this.getCurrentUser();
  },

  async getCurrentUser(): Promise<{
    authenticated: boolean;
    user: User | null;
    hasAccess: boolean;
    sessionExpiresAt?: string;
  }> {
    const res = await fetch('/api/auth/me');
    if (res.status === 401) return { authenticated: false, user: null, hasAccess: false };
    if (!res.ok) throw new ApiRequestError('No se pudo comprobar la sesión. Inténtalo de nuevo.', res.status);
    return res.json();
  },

  async requestPasswordReset(email: string): Promise<{
    success: boolean;
    message: string;
    resetToken?: string;
    resetUrl?: string;
  }> {
    const res = await fetch('/api/auth/password/forgot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || 'No se pudo solicitar la recuperación');
    return payload;
  },

  async resetPassword(token: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch('/api/auth/password/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || 'No se pudo restablecer la contraseña');
    return payload;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<{
    success: boolean;
    requiresLogin: boolean;
    message: string;
  }> {
    const res = await fetch('/api/auth/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || 'No se pudo cambiar la contraseña');
    return payload;
  },

  // Courses & Access
  async getCourses(): Promise<{ courses: Course[]; userRole: UserRole; hasAccess: boolean }> {
    const res = await fetch('/api/courses');
    if (!res.ok) throw new Error('Error al obtener cursos');
    return res.json();
  },

  async getCourse(courseId: string): Promise<{ course: Course }> {
    const res = await fetch(`/api/courses/${courseId}`);
    if (!res.ok) throw new Error('Error al obtener el curso');
    return res.json();
  },

  async getCourseAccess(courseId: string): Promise<CourseAccessStatus> {
    const res = await fetch(`/api/courses/${courseId}/access`);
    if (!res.ok) throw new Error('Error al consultar acceso');
    return res.json();
  },

  async getMyMentor(courseId?: string): Promise<{ success: boolean; mentor: any; assignedMentor?: any; courseMentor?: any; hasPendingRequest?: boolean }> {
    const url = courseId ? `/api/mentee/my-mentor?courseId=${encodeURIComponent(courseId)}` : '/api/mentee/my-mentor';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Error al consultar datos de mentoría');
    return res.json();
  },

  async requestCourseAccess(courseId: string): Promise<{ success: boolean; status: string; message: string; assignmentId?: string }> {
    const res = await fetch('/api/mentee/request-access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al solicitar acceso al curso');
    }
    return res.json();
  },

  // Paywall & Payments
  async checkoutCourse(courseId: string): Promise<{ success: boolean; message?: string; checkoutUrl?: string; paymentId?: string; stripeSessionId?: string; isDevSimulation?: boolean }> {
    const res = await fetch('/api/payments/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al procesar pago');
    }
    return res.json();
  },

  async getPaymentStatus(paymentId: string): Promise<PaymentRecord> {
    const res = await fetch(`/api/payments/${paymentId}/status`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al consultar estado de pago');
    }
    return res.json();
  },

  async simulateDevPayment(paymentId: string): Promise<{ success: boolean }> {
    const res = await fetch('/api/payments/dev-simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al simular pago');
    }
    return res.json();
  },

  async activateVipPass(): Promise<{ success: boolean; message: string; user: User }> {
    const res = await fetch('/api/vip/activate', {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Error al activar el Pase Mentee');
    return res.json();
  },

  // Google Drive API
  async searchDriveVideos(
    query?: string,
    folderId?: string,
  ): Promise<{ success: boolean; videos: DriveVideoFile[]; configured?: boolean; isDemo?: boolean }> {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (folderId) params.append('folderId', folderId);

    const res = await fetch(`/api/drive/videos?${params.toString()}`);
    if (!res.ok) throw new Error('Error al buscar videos en Drive');
    return res.json();
  },

  // Comments & Mentorship Q&A
  async getVideoComments(videoId: string): Promise<{ comments: MentorshipComment[] }> {
    const res = await fetch(`/api/videos/${videoId}/comments`);
    if (!res.ok) throw new Error('Error al cargar comentarios de mentoría');
    return res.json();
  },

  async addComment(videoId: string, content: string): Promise<{ success: boolean; comment: MentorshipComment }> {
    const res = await fetch(`/api/videos/${videoId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    });
    if (!res.ok) throw new Error('Error al publicar pregunta de mentoría');
    return res.json();
  },

  async replyToComment(commentId: string, content: string): Promise<{ success: boolean; reply: MentorshipComment }> {
    const res = await fetch(`/api/comments/${commentId}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    });
    if (!res.ok) {
      // Un mentor solo puede responder en los cursos que tiene asignados; sin
      // el motivo del servidor la respuesta se perdía sin decir por qué.
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al responder comentario');
    }
    return res.json();
  },

  async likeComment(commentId: string): Promise<{ success: boolean; likes: number }> {
    const res = await fetch(`/api/comments/${commentId}/like`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Error al dar me gusta');
    return res.json();
  },

  // Progress & Certificates
  async getProgress(): Promise<{
    success: boolean;
    completedVideos: Record<string, boolean>;
    /** Curso de la última lección marcada; null si el alumno aún no completó ninguna. */
    lastCourseId?: string | null;
    certificates?: CertificateRecord[];
  }> {
    const res = await fetch('/api/progress');
    if (!res.ok) throw new Error('Error al obtener progreso');
    return res.json();
  },

  async toggleProgress(videoId: string, completed: boolean): Promise<{
    success: boolean;
    videoId?: string;
    completed?: boolean;
    progress?: any;
    certificate?: CertificateRecord | null;
  }> {
    const res = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId, completed }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const error = new Error(err?.error || 'Error al actualizar progreso') as Error & { code?: string; watchedPercent?: number };
      error.code = err?.code;
      error.watchedPercent = err?.watchedPercent;
      throw error;
    }
    return res.json();
  },

  async getNotifications(): Promise<{ success: boolean; notifications: AppNotification[]; unreadCount: number }> {
    const res = await fetch('/api/notifications');
    if (!res.ok) throw new Error('Error al obtener las notificaciones');
    return res.json();
  },

  /** Sin `ids` marca todas como leídas. */
  async markNotificationsRead(ids?: string[]): Promise<{ success: boolean; updated: number; unreadCount: number }> {
    const res = await fetch('/api/notifications/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ids ? { ids } : {}),
    });
    if (!res.ok) throw new Error('Error al marcar las notificaciones como leídas');
    return res.json();
  },

  async getWatchStatus(videoId: string): Promise<WatchStatusResponse> {
    const res = await fetch(`/api/progress/watch/${encodeURIComponent(videoId)}`);
    if (!res.ok) throw new Error('Error al obtener el avance del video');
    return res.json();
  },

  async sendWatchHeartbeat(videoId: string, ranges: WatchRanges, duration: number): Promise<WatchStatusResponse> {
    const res = await fetch('/api/progress/watch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId, ranges, duration }),
      keepalive: true,
    });
    if (!res.ok) throw new Error('Error al registrar el avance del video');
    return res.json();
  },

  // Admin Management
  async getPublicBrand(): Promise<{
    success: boolean;
    brandName: string;
    campusName: string;
    logoUrl: string;
    festivities?: {
      enabled: boolean;
      mode: 'auto' | 'halloween' | 'christmas' | 'none';
      showBanner: boolean;
      showParticles: boolean;
      showFestiveHats: boolean;
    };
  }> {
    const res = await fetch('/api/public/brand');
    if (!res.ok) throw new Error('Error al obtener la identidad de la plataforma');
    return res.json();
  },

  async getLandingConfig(): Promise<{ success: boolean; config: LandingConfig }> {
    const res = await fetch('/api/public/landing-config');
    if (!res.ok) throw new Error('Error al obtener la configuración de la portada');
    return res.json();
  },

  async updateLandingConfig(configData: Partial<LandingConfig>): Promise<{ success: boolean; config: LandingConfig; message: string }> {
    const res = await fetch('/api/admin/landing-config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(configData),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al actualizar la configuración de la portada');
    }
    return res.json();
  },

  async getAdminUsers(): Promise<{ users: User[] }> {
    const res = await fetch('/api/admin/users');
    if (!res.ok) throw new Error('Error al cargar usuarios');
    return res.json();
  },

  async getAuditLogs(limit = 50): Promise<{ logs: any[] }> {
    const res = await fetch(`/api/admin/audit-logs?limit=${encodeURIComponent(limit)}`);
    if (!res.ok) throw new Error('Error al cargar el historial de auditoría');
    return res.json();
  },

  async updateUserRole(userId: string, role: UserRole): Promise<{ success: boolean; user: User }> {
    const res = await fetch(`/api/admin/users/${userId}/role`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    // El servidor explica por que rechaza un cambio de rol (por ejemplo, el
    // ultimo administrador activo). Tragarse ese texto dejaba el boton sin
    // reaccion aparente, que es justo como se veia la regla de admin unico.
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || 'Error al actualizar rol');
    return payload;
  },

  async addDriveVideoToModule(moduleId: string, videoData: Partial<DriveVideoFile>): Promise<{ success: boolean }> {
    const res = await fetch(`/api/admin/modules/${moduleId}/videos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        driveFileId: videoData.id,
        title: videoData.name,
        duration: videoData.duration || '20:00',
        embedUrl: videoData.embedUrl,
      }),
    });
    if (!res.ok) throw new Error('Error al enlazar video de Drive');
    return res.json();
  },

  // TTS Gamified Guides
  async getTTSGuides(params?: { videoId?: string; courseId?: string }): Promise<{ guides: TTSGuide[] }> {
    const urlParams = new URLSearchParams();
    if (params?.videoId) urlParams.append('videoId', params.videoId);
    if (params?.courseId) urlParams.append('courseId', params.courseId);

    const res = await fetch(`/api/tts-guides?${urlParams.toString()}`);
    if (!res.ok) throw new Error('Error al cargar guías TTS');
    return res.json();
  },

  async createTTSGuide(guideData: Partial<TTSGuide>): Promise<{ success: boolean; guide: TTSGuide; message: string }> {
    const res = await fetch('/api/tts-guides', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(guideData),
    });
    if (!res.ok) throw new Error('Error al guardar guía TTS');
    return res.json();
  },

  async deleteTTSGuide(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`/api/tts-guides/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Error al eliminar guía TTS');
    return res.json();
  },

  // AI Script Generator
  async generateScriptWithAI(data: { lessonTitle: string; language?: string; customInstructions?: string }): Promise<{ success: boolean; scriptText: string; message: string }> {
    const res = await fetch('/api/ai/generate-script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Error al generar guion con IA');
    return res.json();
  },

  // Student Onboarding Feedback
  async submitFeedback(data: { rating: number; comment?: string }): Promise<{ success: boolean; message: string }> {
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Error al enviar opinión');
    return res.json();
  },

  // Testimonios de la portada
  /** Los aprobados. Es publico: no hace falta sesion. */
  async getTestimonials(): Promise<{ testimonials: LandingTestimonial[] }> {
    const res = await fetch('/api/testimonials');
    if (!res.ok) throw new Error('Error al obtener los testimonios');
    return res.json();
  },

  /** El propio, en cualquier estado, para saber si ya se escribio uno. */
  async getMyTestimonial(): Promise<{ testimonial: ModeratedTestimonial | null }> {
    const res = await fetch('/api/testimonials/mine');
    if (!res.ok) throw new Error('Error al obtener tu opinión');
    return res.json();
  },

  async submitTestimonial(data: { rating: number; comment: string }): Promise<{
    success: boolean;
    testimonial: ModeratedTestimonial;
    message: string;
  }> {
    const res = await fetch('/api/testimonials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al enviar tu opinión');
    }
    return res.json();
  },

  /** Cola de moderacion. Sin estado salen todas. */
  async getTestimonialsForModeration(
    status?: TestimonialStatus,
  ): Promise<{ testimonials: ModeratedTestimonial[] }> {
    const query = status ? `?status=${status}` : '';
    const res = await fetch(`/api/testimonials/pending${query}`);
    if (!res.ok) throw new Error('Error al obtener los testimonios pendientes');
    return res.json();
  },

  async moderateTestimonial(
    id: string,
    status: TestimonialStatus,
  ): Promise<{ success: boolean; testimonial: ModeratedTestimonial }> {
    const res = await fetch(`/api/testimonials/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Error al moderar el testimonio');
    return res.json();
  },

  async deleteTestimonial(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`/api/testimonials/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Error al eliminar el testimonio');
    return res.json();
  },

  // Buzón de Escucha
  async submitListening(data: ListeningSubmission): Promise<{ success: boolean; entry: OwnListeningEntry; message: string }> {
    const res = await fetch('/api/listening', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo enviar tu mensaje');
    }
    return res.json();
  },

  async getMyListening(): Promise<{ entries: OwnListeningEntry[]; unreadReplies: number }> {
    const res = await fetch('/api/listening/mine');
    if (!res.ok) throw new Error('No se pudieron cargar tus mensajes');
    return res.json();
  },

  async markListeningRepliesSeen(): Promise<{ success: boolean }> {
    const res = await fetch('/api/listening/mine/seen', { method: 'POST' });
    if (!res.ok) throw new Error('No se pudo actualizar');
    return res.json();
  },

  async getListeningAdmin(filter: ListeningAdminFilter): Promise<ListeningAdminResponse> {
    const res = await fetch(`/api/admin/listening?${listeningQuery(filter)}`);
    if (!res.ok) throw new Error('No se pudo cargar el buzón de escucha');
    return res.json();
  },

  /** Descarga el CSV con los filtros activos. */
  async downloadListeningCsv(filter: ListeningAdminFilter): Promise<void> {
    const res = await fetch(`/api/admin/listening/export?${listeningQuery(filter)}`);
    if (!res.ok) throw new Error('No se pudo exportar el buzón');
    const url = URL.createObjectURL(await res.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = `buzon-escucha-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  },

  async updateListening(
    id: string,
    data: { status?: ListeningStatus; reply?: string },
  ): Promise<{ success: boolean; entry: StaffListeningEntry }> {
    const res = await fetch(`/api/admin/listening/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo guardar el cambio');
    }
    return res.json();
  },

  // Encuestas NPS de calidad de cursos (Inicio, Mitad y Final)
  async getCourseNpsStatus(courseId: string): Promise<CourseNpsStatusResponse> {
    const res = await fetch(`/api/courses/${encodeURIComponent(courseId)}/nps/status`);
    if (!res.ok) throw new Error('No se pudo consultar el estado de la encuesta NPS');
    return res.json();
  },

  async submitCourseNps(
    courseId: string,
    data: CourseNpsSubmission,
  ): Promise<{ success: boolean; resolvedStages: CourseNpsStage[] }> {
    const res = await fetch(`/api/courses/${encodeURIComponent(courseId)}/nps`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo guardar la encuesta NPS');
    }
    return res.json();
  },

  async getCourseNpsAdmin(filter: { days?: number; courseId?: string; userId?: string }): Promise<CourseNpsSummaryResponse> {
    const res = await fetch(`/api/admin/course-nps?${listeningQuery(filter)}`);
    if (!res.ok) throw new Error('No se pudieron cargar las métricas NPS de cursos');
    return res.json();
  },

  async downloadCourseNpsCsv(filter: { days?: number; courseId?: string; userId?: string }): Promise<void> {
    const res = await fetch(`/api/admin/course-nps/export?${listeningQuery(filter)}`);
    if (!res.ok) throw new Error('No se pudo exportar el NPS de cursos');
    const url = URL.createObjectURL(await res.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = `nps-calidad-cursos-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  },

  // Reparto de cursos entre mentees
  /** Cuentas mentee a las que se puede asignar un curso. */
  async getMenteeCandidates(): Promise<{ candidates: MenteeCandidate[] }> {
    const res = await fetch('/api/mentor/mentee-candidates');
    if (!res.ok) throw new Error('Error al obtener la lista de mentees');
    return res.json();
  },

  /** Deja el curso con exactamente estos mentees: añade y quita en un paso. */
  async setCourseMentees(
    courseId: string,
    menteeIds: string[],
  ): Promise<{
    success: boolean;
    added: number;
    reactivated: number;
    removed: number;
    ignored: number;
    stillHaveAccess: string[];
    mentees: MenteeStudent[];
  }> {
    const res = await fetch(`/api/mentor/courses/${courseId}/mentees`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ menteeIds }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al asignar los mentees');
    }
    return res.json();
  },

  /** Lo mismo visto desde la ficha del mentee: sus cursos, en un paso. */
  async setMenteeCourses(
    menteeId: string,
    courseIds: string[],
  ): Promise<{
    success: boolean;
    added: number;
    reactivated: number;
    removed: number;
    ignored: number;
    stillHaveAccess: string[];
    mentees: MenteeStudent[];
  }> {
    const res = await fetch(`/api/mentor/mentees/${menteeId}/courses`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseIds }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al actualizar los cursos del mentee');
    }
    return res.json();
  },

  async getFeedback(): Promise<{ feedback: any[] }> {
    const res = await fetch('/api/feedback');
    if (!res.ok) throw new Error('Error al obtener lista de opiniones');
    return res.json();
  },

  // Quizzes & Assessments API (Plugin interactive-quizzes)
  async getAllQuizzes(): Promise<{ success: boolean; quizzes: Record<string, QuizQuestion[]> }> {
    const res = await fetch(`/api/quizzes/all?_t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Error al obtener evaluaciones');
    return res.json();
  },

  /** Recuento de preguntas por modulo del curso; nunca trae las respuestas. */
  async getCourseQuizSummary(courseId: string): Promise<{ success: boolean; counts: Record<string, number> }> {
    const res = await fetch(`/api/courses/${courseId}/quiz-summary?_t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Error al obtener el resumen de exámenes del curso');
    return res.json();
  },

  async getModuleQuiz(moduleId: string): Promise<{ success: boolean; questions: QuizQuestion[]; bankSize?: number; attemptCycle?: number }> {
    const res = await fetch(`/api/modules/${moduleId}/quiz?_t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Error al obtener examen del módulo');
    return res.json();
  },

  async getCourseQuizAttempts(courseId: string): Promise<{ success: boolean; attempts: { moduleId: string; scorePercentage: number; passed: boolean; createdAt: string }[] }> {
    const res = await fetch(`/api/courses/${courseId}/quiz-attempts`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Error al obtener intentos del curso');
    return res.json();
  },

  async getQuizAttemptStatus(moduleId: string): Promise<QuizAttemptStatus> {
    const res = await fetch(`/api/modules/${moduleId}/quiz/attempt-status`, { cache: 'no-store' });
    if (!res.ok) throw new ApiRequestError('No se pudo verificar la disponibilidad del examen.', res.status);
    const status = await res.json();
    // Validate the replacement endpoint before the exam uses its counters or clock.
    if (!status || !Number.isInteger(status.attemptsUsed) || status.attemptsUsed < 0 ||
        !Number.isInteger(status.maxAttempts) || status.maxAttempts < 1 ||
        !Number.isInteger(status.initialAttemptsRemaining) || status.initialAttemptsRemaining < 0 ||
        status.initialAttemptsRemaining > status.maxAttempts || typeof status.passed !== 'boolean' ||
        typeof status.serverNow !== 'string' || !Number.isFinite(Date.parse(status.serverNow)) ||
        typeof status.dayKey !== 'string' || typeof status.resetTimeZone !== 'string' ||
        (status.cooldownUntil !== null && (typeof status.cooldownUntil !== 'string' || !Number.isFinite(Date.parse(status.cooldownUntil))))) {
      throw new Error('El servidor devolvió una disponibilidad de examen inválida.');
    }
    try { new Intl.DateTimeFormat('en', { timeZone: status.resetTimeZone }).format(); }
    catch { throw new Error('El servidor devolvió una zona horaria inválida.'); }
    return status;
  },

  async submitQuizAttempt(moduleId: string, answers: Record<number, number>, questionIds?: string[]): Promise<{ scorePercentage: number; passed: boolean; attemptsLeft: number; attemptStatus: QuizAttemptStatus; correctIndexes?: Record<number, number>; explanations?: Record<number, string>; reinforcement?: QuizReinforcementPlan | null }> {
    const payload = questionIds && questionIds.length > 0 ? { answers, questionIds } : { answers };
    const res = await fetch(`/api/modules/${moduleId}/quiz/attempts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw Object.assign(new Error(body.error || 'Error al calificar el examen'), { attemptStatus: body.attemptStatus });
    }
    return res.json();
  },

  async getCareerMockExam(idOrSlug: string, size: number = 30): Promise<{
    success: boolean;
    careerId: string;
    careerTitle: string;
    questions: Array<{ id: string; moduleId: string; moduleTitle: string; topic?: string; text: string; options: string[] }>;
    durationMinutes: number;
    totalPoolSize: number;
    history: Array<{
      id: string;
      createdAt: string;
      scorePercentage: number;
      projectedScore2000: number;
      readinessLevel: string;
      totalQuestions: number;
      correctCount: number;
      elapsedSeconds: number;
    }>;
  }> {
    const res = await fetch(`/api/careers/${encodeURIComponent(idOrSlug)}/mock-exam?size=${encodeURIComponent(String(size))}&_t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo cargar el simulacro integral.');
    }
    return res.json();
  },

  async submitCareerMockExam(
    idOrSlug: string,
    payload: { questionIds: string[]; answers: Record<string, number>; elapsedSeconds: number },
  ): Promise<{
    success: boolean;
    result: {
      totalQuestions: number;
      correctCount: number;
      incorrectCount: number;
      unansweredCount: number;
      scorePercentage: number;
      projectedScore2000: number;
      readinessLevel: string;
      elapsedSeconds: number;
      moduleBreakdown: Array<{ moduleId: string; moduleTitle: string; totalQuestions: number; correctCount: number; scorePercentage: number }>;
      weakModules: Array<{ moduleId: string; moduleTitle: string; totalQuestions: number; correctCount: number; scorePercentage: number }>;
    };
    history: Array<{
      id: string;
      createdAt: string;
      scorePercentage: number;
      projectedScore2000: number;
      readinessLevel: string;
      totalQuestions: number;
      correctCount: number;
      elapsedSeconds: number;
    }>;
  }> {
    const res = await fetch(`/api/careers/${encodeURIComponent(idOrSlug)}/mock-exam/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo calificar el simulacro integral.');
    }
    return res.json();
  },

  async updateCareerTargetDate(careerPathId: string, targetExamDate: string): Promise<{ success: boolean; targetExamDate: string; pacing: any }> {
    const res = await fetch(`/api/careers/${encodeURIComponent(careerPathId)}/target-date`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetExamDate }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo guardar la fecha meta.');
    }
    return res.json();
  },

  async getVideoTutorSession(videoId: string): Promise<{
    success: boolean;
    videoTitle: string;
    notesCount: number;
    turns: TutorChatTurn[];
    latestFeedback: TutorFeedbackRecord | null;
  }> {
    const res = await fetch(`/api/videos/${encodeURIComponent(videoId)}/tutor/session?_t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo cargar tu tutor IA.');
    }
    return res.json();
  },

  async sendVideoTutorMessage(
    videoId: string,
    payload: { message: string; mode: TutorMode },
  ): Promise<{
    success: boolean;
    studentTurn?: TutorChatTurn;
    turn: TutorChatTurn;
    notesCount: number;
    provider: string;
    model: string;
  }> {
    const res = await fetch(`/api/videos/${encodeURIComponent(videoId)}/tutor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo enviar tu consulta al tutor IA.');
    }
    return res.json();
  },

  async submitVideoTutorFeedback(
    videoId: string,
    payload: { rating: number; reason?: string },
  ): Promise<{
    success: boolean;
    feedback: TutorFeedbackRecord;
    recoveryTurn: TutorChatTurn | null;
  }> {
    const res = await fetch(`/api/videos/${encodeURIComponent(videoId)}/tutor/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo guardar tu calificación.');
    }
    return res.json();
  },

  async getCareerMonitor(careerPathId: string): Promise<{
    success: boolean;
    careerId: string;
    careerTitle: string;
    rows: Array<{
      userId: string;
      name: string;
      email: string;
      status: string;
      progressPercent: number;
      passedQuizzes: number;
      totalQuizzes: number;
      failedPendingQuizzes: number;
      averageBestScore: number | null;
      latestMockScore: number | null;
      projectedScore2000: number | null;
      targetExamDate: string | null;
      daysRemaining: number | null;
      daysSinceLastActivity: number | null;
      pacingStatus: 'AHEAD' | 'ON_TRACK' | 'BEHIND';
      riskSignal: 'GREEN' | 'YELLOW' | 'RED';
      riskReasons: string[];
    }>;
  }> {
    const res = await fetch(`/api/careers/${encodeURIComponent(careerPathId)}/monitor?_t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo cargar el semáforo de seguimiento.');
    }
    return res.json();
  },

  async saveModuleQuiz(moduleId: string, questions: QuizQuestion[]): Promise<{ success: boolean; questions: QuizQuestion[]; message: string }> {
    const res = await fetch(`/api/modules/${moduleId}/quiz`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questions }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al guardar la evaluación');
    }
    return res.json();
  },

  async generateModuleQuiz(moduleId: string, count: number = 4): Promise<{ success: boolean; questions: QuizQuestion[]; message: string }> {
    const res = await fetch(`/api/modules/${moduleId}/quiz/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ count }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al generar examen con IA');
    }
    return res.json();
  },

  async deleteModuleQuiz(moduleId: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/modules/${moduleId}/quiz`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al eliminar la evaluación');
    }
    return res.json();
  },

  async auditAndRepairQuizzes(dryRun: boolean = true): Promise<{ success: boolean; summary: any }> {
    const res = await fetch('/api/quizzes/audit-repair', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dryRun }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al auditar y reparar exámenes');
    }
    return res.json();
  },

  // Plugin System API
  async getPlugins(): Promise<{ success: boolean; plugins: any[] }> {
    const res = await fetch('/api/plugins');
    if (!res.ok) throw new Error('Error al obtener plugins');
    return res.json();
  },

  async togglePlugin(pluginId: string, enabled?: boolean): Promise<{ success: boolean; plugin: any; plugins: any[] }> {
    const res = await fetch('/api/plugins/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pluginId, enabled }),
    });
    if (!res.ok) throw new Error('Error al cambiar estado del plugin');
    return res.json();
  },

  async updatePluginConfig(pluginId: string, config: Record<string, any>): Promise<{ success: boolean; plugin: any; plugins: any[] }> {
    const res = await fetch('/api/plugins/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pluginId, config }),
    });
    if (!res.ok) throw new Error('Error al guardar configuración del plugin');
    return res.json();
  },

  // Live Meetings API (Plugin LiveMeetings)
  async getMeetings(params?: { courseId?: string; moduleId?: string; isLive?: boolean }): Promise<{ success: boolean; meetings: Meeting[] }> {
    const query = new URLSearchParams();
    if (params?.courseId) query.set('courseId', params.courseId);
    if (params?.moduleId) query.set('moduleId', params.moduleId);
    if (params?.isLive !== undefined) query.set('isLive', String(params.isLive));
    const url = `/api/meetings${query.toString() ? `?${query.toString()}` : ''}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Error al cargar las reuniones');
    return res.json();
  },

  async getLiveMeetings(): Promise<{ success: boolean; meetings: Meeting[] }> {
    const res = await fetch('/api/meetings/live');
    if (!res.ok) throw new Error('Error al cargar reuniones en vivo');
    return res.json();
  },

  async createMeeting(data: CreateMeetingInput): Promise<{ success: boolean; meeting: Meeting }> {
    const res = await fetch('/api/meetings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || err.details?.[0] || 'Error al programar la reunión');
    }
    return res.json();
  },

  async updateMeeting(id: string, data: UpdateMeetingInput): Promise<{ success: boolean; meeting: Meeting }> {
    const res = await fetch(`/api/meetings/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || err.details?.[0] || 'Error al actualizar la reunión');
    }
    return res.json();
  },

  async toggleMeetingLive(id: string, isLive?: boolean): Promise<{ success: boolean; isLive: boolean; meeting: Meeting }> {
    const res = await fetch(`/api/meetings/${encodeURIComponent(id)}/toggle-live`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isLive }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al cambiar estado de la transmisión en vivo');
    }
    return res.json();
  },

  async deleteMeeting(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/meetings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al eliminar la reunión');
    }
    return res.json();
  },

  // Mentor Dashboard API
  /** Cursos asignados específicamente al mentor autenticado (o todos si es ADMIN). */
  async getMentorCourses(): Promise<{ success: boolean; courses: Course[] }> {
    const res = await fetch('/api/mentor/courses');
    if (!res.ok) throw new Error('Error al obtener los cursos asignados al mentor');
    return res.json();
  },

  /** Cursos asignados a un mentor específico (Admin). */
  async getAdminMentorCourses(mentorId: string): Promise<{ success: boolean; courseIds: string[]; mentor: any }> {
    const res = await fetch(`/api/admin/mentors/${mentorId}/courses`);
    if (!res.ok) throw new Error('Error al obtener los cursos del mentor');
    return res.json();
  },

  /** Actualiza los cursos asignados a un mentor (Admin). */
  async setAdminMentorCourses(mentorId: string, courseIds: string[]): Promise<{ success: boolean; courseIds: string[] }> {
    const res = await fetch(`/api/admin/mentors/${mentorId}/courses`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseIds }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al actualizar cursos del mentor');
    }
    return res.json();
  },

  /** Mentores asignados a un curso específico (Admin). */
  async getAdminCourseMentors(courseId: string): Promise<{ success: boolean; mentorIds: string[]; mentors: any[] }> {
    const res = await fetch(`/api/admin/courses/${courseId}/mentors`);
    if (!res.ok) throw new Error('Error al obtener los mentores del curso');
    return res.json();
  },

  /** Actualiza los mentores asignados a un curso (Admin). */
  async setAdminCourseMentors(courseId: string, mentorIds: string[]): Promise<{ success: boolean; mentorIds: string[] }> {
    const res = await fetch(`/api/admin/courses/${courseId}/mentors`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mentorIds }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al actualizar mentores del curso');
    }
    return res.json();
  },

  async getMentorMentees(): Promise<{ success: boolean; mentees: any[] }> {
    const res = await fetch('/api/mentor/mentees');
    if (!res.ok) throw new Error('Error al obtener mentees');
    return res.json();
  },

  async getMentorAccessRequests(): Promise<{ success: boolean; requests: CourseAccessRequest[] }> {
    const res = await fetch('/api/mentor/access-requests');
    if (!res.ok) throw new Error('Error al obtener solicitudes de acceso');
    return res.json();
  },

  async approveCourseAccessRequest(requestId: string): Promise<{ success: boolean; message: string; assignment: any }> {
    const res = await fetch(`/api/mentor/access-requests/${requestId}/approve`, {
      method: 'POST',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al aprobar solicitud de acceso');
    }
    return res.json();
  },

  async rejectCourseAccessRequest(requestId: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/mentor/access-requests/${requestId}/reject`, {
      method: 'POST',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al rechazar solicitud de acceso');
    }
    return res.json();
  },

  async assignMentee(
    name: string,
    email: string,
    mentorId?: string,
    courseId?: string,
  ): Promise<{ success: boolean; existed?: boolean; reactivated?: boolean; mentee: any }> {
    const res = await fetch('/api/mentor/assign-mentee', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, mentorId, courseId }),
    });
    if (!res.ok) {
      // El servidor explica por qué rechaza la asignación («esa cuenta es un
      // mentor», «está desactivada»). Sustituirlo por un texto genérico deja al
      // mentor sin saber qué corregir.
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al asignar mentee');
    }
    return res.json();
  },

  /** Todas las consultas del catálogo, con la clase de la que salió cada una. */
  async getMentorQna(): Promise<{ success: boolean; comments: MentorshipComment[] }> {
    const res = await fetch('/api/mentor/qna');
    if (!res.ok) throw new Error('Error al cargar las consultas de mentoría');
    return res.json();
  },

  // Moderation API
  async updateUserModeration(userId: string, data: { strikes?: number; isActive?: boolean }): Promise<{ success: boolean; autoSuspended?: boolean; user: any }> {
    const res = await fetch(`/api/admin/users/${userId}/moderation`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body?.error || 'Error al actualizar moderación del usuario');
    }
    return res.json();
  },

  async getUserModerationHistory(userId: string): Promise<{ events: ModerationHistoryEvent[] }> {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/moderation-history`);
    if (!res.ok) throw new Error('Error al cargar el historial de moderación');
    return res.json();
  },

  // Video Notes API
  async getVideoNotes(videoId: string): Promise<{ success: boolean; notes: any[] }> {
    const res = await fetch(`/api/notes/${videoId}`);
    if (!res.ok) throw new Error('Error al cargar notas de la lección');
    return res.json();
  },

  async addVideoNote(videoId: string, timestampSeconds: number, content: string): Promise<{ success: boolean; note: any }> {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId, timestampSeconds, content }),
    });
    if (!res.ok) throw new Error('Error al guardar nota');
    return res.json();
  },

  async updateCoursePrice(courseId: string, price: number): Promise<{ success: boolean; course: any }> {
    const res = await fetch(`/api/courses/${courseId}/price`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price }),
    });
    if (!res.ok) throw new Error('Error al actualizar precio del curso');
    return res.json();
  },

  // Certificates API
  async verifyCertificate(code: string): Promise<{
    valid: boolean;
    isRevoked?: boolean;
    certificate?: CertificateRecord;
    error?: string;
  }> {
    const res = await fetch(`/api/certificates/verify/${encodeURIComponent(code.trim().toUpperCase())}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { valid: false, error: data.error || 'Certificado inválido o no encontrado' };
    }
    return data;
  },

  async getCourseCertificate(courseId: string): Promise<{ certificate: CertificateRecord }> {
    const res = await fetch(`/api/courses/${courseId}/certificate`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se encontró certificado para este curso');
    }
    return res.json();
  },

  async getAdminCertificates(): Promise<{ certificates: CertificateRecord[] }> {
    const res = await fetch('/api/admin/certificates');
    if (!res.ok) throw new Error('Error al cargar lista de certificados');
    return res.json();
  },

  async revokeCertificate(certificateId: string, reason: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/admin/certificates/${certificateId}/revoke`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al revocar certificado');
    }
    return res.json();
  },

  // Enrollments API
  async getAdminEnrollments(): Promise<{ enrollments: CourseEnrollmentRecord[] }> {
    const res = await fetch('/api/admin/enrollments');
    if (!res.ok) throw new Error('Error al cargar matrículas');
    return res.json();
  },

  async createEnrollment(data: { userId: string; courseId: string; status?: string; source?: string; accessExpiresAt?: string }): Promise<{ success: boolean; enrollment: CourseEnrollmentRecord }> {
    const res = await fetch('/api/admin/enrollments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al matricular usuario');
    }
    return res.json();
  },

  async updateEnrollmentStatus(enrollmentId: string, status: string): Promise<{ success: boolean; enrollment: CourseEnrollmentRecord }> {
    const res = await fetch(`/api/admin/enrollments/${enrollmentId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al actualizar estado de matrícula');
    }
    return res.json();
  },

  // Course Admin CRUD
  async generateCourseCover(data: { title: string; category?: string; description?: string }): Promise<{
    success: boolean;
    coverImage: string;
    headline: string;
    subline: string;
    badgeText: string;
    usedAi: boolean;
  }> {
    const res = await fetch('/api/admin/courses/generate-cover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al generar portada con IA');
    }
    return res.json();
  },

  async createCourse(data: { title: string; description?: string; price?: number; currency?: string; published?: boolean; coverImage?: string; category?: string; isDemo?: boolean; sequentialUnlock?: boolean; openToAllRegistered?: boolean }): Promise<{ success: boolean; course: Course }> {
    const res = await fetch('/api/admin/courses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al crear curso');
    }
    return res.json();
  },

  async updateCourse(courseId: string, data: Partial<Course>): Promise<{ success: boolean; course: Course }> {
    const res = await fetch(`/api/admin/courses/${courseId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al actualizar curso');
    }
    return res.json();
  },

  async deleteCourse(courseId: string, force = false): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/admin/courses/${courseId}${force ? '?force=true' : ''}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const error: any = new Error(err.error || 'Error al eliminar curso');
      error.canForce = Boolean(err.canForce);
      throw error;
    }
    return res.json();
  },

  // Module Admin CRUD
  async createModule(courseId: string, data: { title: string; description?: string; order?: number }): Promise<{ success: boolean; module: any }> {
    const res = await fetch(`/api/admin/courses/${courseId}/modules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al crear módulo');
    }
    return res.json();
  },

  async updateModule(moduleId: string, data: { title?: string; description?: string; order?: number }): Promise<{ success: boolean; module: any }> {
    const res = await fetch(`/api/admin/modules/${moduleId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al actualizar módulo');
    }
    return res.json();
  },

  async deleteModule(moduleId: string, force = false): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/admin/modules/${moduleId}${force ? '?force=true' : ''}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const error: any = new Error(err.error || 'Error al eliminar módulo');
      error.canForce = Boolean(err.canForce);
      throw error;
    }
    return res.json();
  },

  // Video Admin CRUD
  async createModuleVideo(moduleId: string, data: { title: string; duration?: string; description?: string; driveFileId?: string; embedUrl?: string; sourceUrl?: string }): Promise<{ success: boolean; video: any }> {
    const res = await fetch(`/api/admin/modules/${moduleId}/videos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al crear video');
    }
    return res.json();
  },

  async updateVideo(videoId: string, data: { title?: string; description?: string; duration?: string; driveFileId?: string; embedUrl?: string; sourceUrl?: string; order?: number }): Promise<{ success: boolean; video: any }> {
    const res = await fetch(`/api/admin/videos/${videoId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al actualizar video');
    }
    return res.json();
  },

  async deleteVideo(videoId: string, force = false): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/admin/videos/${videoId}${force ? '?force=true' : ''}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const error: any = new Error(err.error || 'Error al eliminar video');
      error.canForce = Boolean(err.canForce);
      throw error;
    }
    return res.json();
  },

  // Resource Admin CRUD
  async createCourseResource(courseId: string, data: { moduleId?: string | null; videoId?: string | null; title: string; description?: string; kind?: string; privateUrl: string; mimeType?: string; sizeBytes?: number; order?: number }): Promise<{ success: boolean; resource: CourseResource }> {
    const res = await fetch(`/api/admin/courses/${courseId}/resources`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al agregar recurso');
    }
    return res.json();
  },

  /** Asigna (o quita, con `videoId: null`) la lección de un recurso. */
  async updateCourseResource(courseId: string, resourceId: string, data: { videoId?: string | null; title?: string; description?: string }): Promise<{ success: boolean; resource: CourseResource }> {
    const res = await fetch(`/api/admin/courses/${courseId}/resources/${resourceId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al actualizar recurso');
    }
    return res.json();
  },

  async deleteCourseResource(resourceId: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/admin/resources/${resourceId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al eliminar recurso');
    }
    return res.json();
  },

  // Importación de cursos desde una carpeta de Google Drive
  async getDriveImportStatus(): Promise<{
    success: boolean;
    importEnabled: boolean;
    strategy: 'public' | 'apikey';
    driveConfigured: boolean;
    aiProvider: 'openai' | 'deepseek' | 'none';
    limits: { maxDepth: number; maxNodes: number; timeoutMs: number };
  }> {
    const res = await fetch('/api/admin/drive/status');
    if (!res.ok) throw new Error('No se pudo consultar el estado de la importación');
    return res.json();
  },

  async previewDriveImport(url: string): Promise<ImportPreviewResponse> {
    const res = await fetch('/api/admin/drive/import/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo leer la carpeta de Google Drive');
    }
    return res.json();
  },

  async organizeDriveImport(plan: ImportPlan): Promise<ImportOrganizeResponse> {
    const res = await fetch('/api/admin/drive/import/organize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'No se pudo organizar el curso con IA');
    }
    return res.json();
  },

  /**
   * Crea el curso a partir del plan. Un 409 significa que esa carpeta ya se
   * importó: se propaga el código para que la vista pregunte antes de duplicar.
   */
  async applyDriveImport(data: {
    plan: ImportPlan;
    price?: number;
    currency?: string;
    published?: boolean;
    coverImage?: string;
    category?: string;
    title?: string;
    description?: string;
    onDuplicate?: 'append' | 'create';
    courseId?: string;
  }): Promise<ImportApplyResponse> {
    const res = await fetch('/api/admin/drive/import/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const error: Error & { code?: string; course?: { id: string; title: string } } = new Error(
        err.error || 'No se pudo crear el curso',
      );
      error.code = err.code;
      error.course = err.course;
      throw error;
    }
    return res.json();
  },

  // ── YouTube & AI Course Builder ──
  youtube: {
    async getStatus(): Promise<YouTubeConnectionStatus> {
      const res = await fetch('/api/youtube/status');
      if (!res.ok) throw new Error('Error al obtener estado de YouTube');
      return res.json();
    },

    async getAuthUrl(redirectUri?: string): Promise<string> {
      const url = new URL('/api/youtube/auth', window.location.origin);
      url.searchParams.set('format', 'json');
      if (redirectUri) url.searchParams.set('redirectUri', redirectUri);
      const res = await fetch(url.toString(), {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Error al obtener URL de autenticación');
      }
      const data = await res.json();
      return data.authUrl;
    },

    async disconnect(): Promise<boolean> {
      const res = await fetch('/api/youtube/connection', { method: 'DELETE' });
      return res.ok;
    },

    async importPlaylist(playlistUrl: string): Promise<YouTubePlaylistData> {
      const res = await fetch('/api/youtube/playlists/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playlistUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err: Error & { code?: string } = new Error(data.error || 'Error al importar playlist');
        err.code = data.code;
        throw err;
      }
      return data.playlist;
    },

    async searchVideos(params: { query?: string; title?: string; keywords?: string; maxResults?: number }): Promise<YouTubeVideoItem[]> {
      const res = await fetch('/api/youtube/search/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err: Error & { code?: string } = new Error(data.error || 'Error al buscar videos en YouTube');
        err.code = data.code;
        throw err;
      }
      return data.videos || [];
    },

    async searchPlaylists(query: string, maxResults?: number): Promise<YouTubeSearchPlaylistResult[]> {
      const res = await fetch('/api/youtube/search/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, maxResults }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err: Error & { code?: string } = new Error(data.error || 'Error al buscar playlists en YouTube');
        err.code = data.code;
        throw err;
      }
      return data.playlists || [];
    },

    async listPlaylists(): Promise<any[]> {
      const res = await fetch('/api/youtube/playlists');
      if (!res.ok) throw new Error('Error al listar playlists');
      const data = await res.json();
      return data.playlists || [];
    },

    async getPlaylist(id: string): Promise<YouTubePlaylistData> {
      const res = await fetch(`/api/youtube/playlists/${encodeURIComponent(id)}`);
      if (!res.ok) throw new Error('Error al obtener playlist');
      const data = await res.json();
      return data.playlist;
    },

    async updateVideos(
      playlistId: string,
      updates: Array<{ id: string; customOrder?: number; excluded?: boolean }>,
    ): Promise<YouTubePlaylistData> {
      const res = await fetch(`/api/youtube/playlists/${encodeURIComponent(playlistId)}/videos`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      });
      if (!res.ok) throw new Error('Error al actualizar videos');
      const data = await res.json();
      return data.playlist;
    },

    async generateCourse(input: {
      playlistId?: string;
      courseTitle?: string;
      courseRequest: string;
      videos: Array<{
        id: string;
        youtubeId: string;
        title: string;
        description: string;
        durationSeconds: number;
        position: number;
      }>;
    }): Promise<{ jobId: string; status: string; progress: number }> {
      const res = await fetch('/api/youtube/ai-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Error al iniciar generación con IA');
      }
      return { jobId: data.job.id, status: data.job.status, progress: data.job.progress };
    },

    async getJobStatus(jobId: string): Promise<YouTubeAiJob> {
      const res = await fetch(`/api/youtube/ai-jobs/${encodeURIComponent(jobId)}`);
      if (!res.ok) throw new Error('Error al consultar trabajo de IA');
      const data = await res.json();
      return data.job;
    },

    async applyJob(
      jobId: string,
      customCourseData?: GeneratedCourseDraft,
      publishImmediately?: boolean,
    ): Promise<{ success: boolean; courseId: string; courseTitle: string; published?: boolean }> {
      const res = await fetch(`/api/youtube/ai-apply/${encodeURIComponent(jobId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customCourseData, publishImmediately }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Error al aplicar curso');
      }
      return data;
    },

    async publishCourse(courseId: string, published = true): Promise<boolean> {
      const res = await fetch(`/api/youtube/courses/${encodeURIComponent(courseId)}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published }),
      });
      return res.ok;
    },
  },

  contracts: {
    async getPublic(language?: string): Promise<{
      version: string;
      title: string;
      content: string;
      /** Sello SHA-256 del texto original en español, aunque se muestre una traducción. */
      contractHash: string;
      language: string;
      /** `true` si el texto mostrado es una traducción de cortesía del original en español. */
      translated: boolean;
      retentionPeriodMonths: number;
      accessPeriodMonths: number;
    }> {
      const res = await fetch(`/api/contracts/public${language ? `?lang=${encodeURIComponent(language)}` : ''}`);
      if (!res.ok) throw new Error('Error al obtener términos y condiciones de la plataforma');
      return res.json();
    },

    async getPending(language?: string): Promise<{
      requiresSignature: boolean;
      contract?: {
        version: string;
        title: string;
        content: string;
        contractHash: string;
        language?: string;
        translated?: boolean;
        calculatedDates: {
          startDate: string;
          endDate: string;
          retentionPeriodMonths: number;
          dataRetentionUntil: string;
        };
      };
      signature?: any;
    }> {
      const res = await fetch(`/api/contracts/pending${language ? `?lang=${encodeURIComponent(language)}` : ''}`);
      if (!res.ok) throw new Error('Error al verificar estado de contratos');
      return res.json();
    },

    async sign(payload: {
      contractVersion: string;
      contractHash: string;
      acceptedTerms: boolean;
      acceptedPrivacy: boolean;
      acceptedDataPolicy: boolean;
      acceptedCommercials?: boolean;
    }): Promise<{ success: boolean; signatureId: string; signedAt: string; contractSummary: any }> {
      const res = await fetch('/api/contracts/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Error al firmar el contrato');
      }
      return data;
    },

    async getAdminSignatures(search?: string): Promise<{
      success: boolean;
      signatures: Array<{
        id: string;
        userId: string;
        userName: string;
        userEmail: string;
        userAvatarUrl?: string | null;
        userRole: string;
        contractVersion: string;
        contractHash: string;
        ipAddress: string;
        userAgent: string;
        signedAt: string;
        startDate: string;
        endDate: string;
        dataRetentionUntil: string;
        acceptedTerms: boolean;
        acceptedPrivacy: boolean;
        acceptedDataPolicy: boolean;
        acceptedCommercials: boolean;
        daysRemaining: number;
        status: 'VIGENTE' | 'POR_VENCER' | 'EXPIRADO';
      }>;
      total: number;
    }> {
      const url = search
        ? `/api/admin/contracts/signatures?search=${encodeURIComponent(search)}`
        : '/api/admin/contracts/signatures';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Error al cargar firmas de contratos');
      return res.json();
    },
  },
};

