/**
 * Reglas de acceso y tipos compartidos para el experimento de Tutor IA
 * exclusivo para Averson dentro de DocentOS.
 *
 * Seguridad:
 *  - Solo `aversonjzn@gmail.com` y `averson@giantucchi.com` ven la pestaña
 *    `Tutor` en sus cursos, y `ADMIN` únicamente en el curso privado de Averson
 *    para validación interna.
 *  - El backend aplica la misma verificación con HTTP 403.
 */

export const AVERSON_TUTOR_EMAILS = ['aversonjzn@gmail.com', 'averson@giantucchi.com'] as const;
export const AVERSON_TUTOR_COURSE_ID = 'course-averson-veterinaria-unmsm-unfv';

export type TutorMode = 'chat' | 'quiz_me' | 'examples' | 'review_notes' | 'recovery';

export interface TutorExample {
  title: string;
  body: string;
}

export interface TutorStructuredReply {
  reply: string;
  examples: TutorExample[];
  practiceQuestions: string[];
  notesInsights: string | null;
  followUpTip: string | null;
}

export interface TutorChatTurn {
  id: string;
  role: 'student' | 'tutor';
  mode: TutorMode;
  text: string;
  examples?: TutorExample[];
  practiceQuestions?: string[];
  notesInsights?: string | null;
  followUpTip?: string | null;
  provider?: string;
  model?: string;
  isRecovery?: boolean;
  createdAt: string;
}

export interface TutorFeedbackRecord {
  id: string;
  rating: number;
  reason: string | null;
  isCritical: boolean;
  createdAt: string;
}

export function isTutorExperimentEnabledForUser(
  user?: { email?: string | null; role?: string | null } | null,
  courseId?: string | null,
): boolean {
  if (!user) return false;
  const email = (user.email || '').trim().toLowerCase();
  if ((AVERSON_TUTOR_EMAILS as readonly string[]).includes(email)) {
    return true;
  }
  return user.role === 'ADMIN' && courseId === AVERSON_TUTOR_COURSE_ID;
}

export interface TutorFeedbackValidation {
  valid: boolean;
  error?: string;
  rating: number;
  reason: string | null;
  needsReason: boolean;
  isCritical: boolean;
}

export function validateTutorFeedbackInput(rawRating: unknown, rawReason?: unknown): TutorFeedbackValidation {
  const rating = Number(rawRating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return {
      valid: false,
      error: 'La puntuación debe ser un número entero entre 1 y 5.',
      rating: 0,
      reason: null,
      needsReason: false,
      isCritical: false,
    };
  }
  const cleanReason = typeof rawReason === 'string' ? rawReason.trim().slice(0, 1000) : '';
  const needsReason = rating < 5;
  const isCritical = rating < 2;
  if (needsReason && cleanReason.length < 3) {
    return {
      valid: false,
      error: 'Cuéntanos brevemente el motivo de tu puntuación para poder mejorar.',
      rating,
      reason: null,
      needsReason,
      isCritical,
    };
  }
  return {
    valid: true,
    rating,
    reason: cleanReason || null,
    needsReason,
    isCritical,
  };
}
