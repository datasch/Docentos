import { QUIZ_POLICY_DEFAULTS, validateQuizPolicy, loadQuizSettings, getQuizAttemptStatus, cooldownDeadline } from './server/quizCooldown.js';
/**
 * DocentOS API server.
 *
 * PostgreSQL is the source of truth for application data and authenticated
 * sessions. Every request resolves its own user from an opaque session cookie.
 */

import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { Readable } from 'node:stream';
import express, { NextFunction, Request, Response } from 'express';
import compression from 'compression';
import path from 'path';
import os from 'node:os';
import fs from 'node:fs';
import helmet from 'helmet';
import cors from 'cors';
import { securityLimits } from './server/rateLimits.js';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import {
  AuthenticatedUser,
  createPrivatePageGuard,
  requireAuthenticated,
  requireRole,
  UserRole,
} from './server/authMiddleware.js';
import {
  clearSessionCookie,
  createPasswordResetToken,
  createUserSession,
  hashPassword,
  hashSessionToken,
  recordAuditEvent,
  requireSameOrigin,
  resolveRequestSession,
  revokeAllUserSessions,
  revokeRequestSession,
  setSessionCookie,
  verifyPassword,
} from './server/authService.js';
import { cifrar, descifrarSiHaceFalta } from './server/crypto.js';
import {
  activar as activarDosFactores,
  crearReto as crearRetoDosFactores,
  desactivar as desactivarDosFactores,
  estadoDeUsuario as estadoDosFactores,
  iniciarConfiguracion as iniciarDosFactores,
  regenerarCodigos as regenerarCodigosDosFactores,
  resolverReto as resolverRetoDosFactores,
} from './server/twoFactorService.js';
import {
  searchDriveVideos,
  DriveQueryError,
  getDriveFileInfo,
  extractDriveFileId,
  buildDriveEmbedUrl,
  isDriveConfigured,
} from './server/driveService.js';
import {
  DriveFolderError,
  countTreeFiles,
  countTreeFolders,
  looksLikeDriveFileLink,
  parseDriveFolderId,
  resolveWalkStrategy,
  walkDriveFolder,
} from './server/driveFolder.js';
import {
  ImportPlanError,
  buildImportPlan,
  sanitizeImportPlan,
  type ImportPlan,
  type SanitizedPlan,
} from './server/courseImportPlan.js';
import { organizeImportPlan } from './server/courseImportAi.js';
import { createSetupGuard } from './server/setupGuard.js';
import {
  assignCareerEnrollmentSchema,
  assignUserToCareer,
  canSelfEnrollInCareer,
  createCareerActivitySchema,
  createCareerPathSchema,
  createCareerStageSchema,
  getCareerMonitorRows,
  getCareerPathByIdOrSlug,
  getCombinedCareerPipeline,
  linkStageCourseSchema,
  listCareerEnrollments,
  listCareerPaths,
  removeUserFromCareer,
  syncCareerEnrollmentsFromSb,
  updateActivityProgressSchema,
  updateCareerActivitySchema,
  updateCareerPathSchema,
  updateCareerStageSchema,
} from './server/careerService.js';
import { seedDefaultCareers } from './server/careerSeeds.js';
import {
  AVERSON_CAREER_SLUG,
  AVERSON_COURSE_ID,
  isAversonAllowedEmail,
  provisionAversonVeterinariaCourse,
} from './server/privateCourses.js';
import { sendTelemetryCallHome } from './server/telemetryService.js';
import { prisma } from './server/prisma.js';
import { config } from './server/config.js';
import { allowSeoJsonLd, cspDirectives } from './server/csp.js';
import { safeExternalUrl, safeLandingLink } from './src/lib/safeUrl.js';
import { buildQuizReinforcementPlan, type QuizReinforcementPlan } from './src/lib/quizReinforcement.js';
import {
  DEFAULT_ROTATING_QUIZ_SIZE,
  parseStoredAttemptPayload,
  selectRotatingQuizQuestions,
  serializeAttemptPayload,
} from './src/lib/quizRotation.js';
import { buildCareerMockExam, gradeCareerMockExam } from './src/lib/careerMockExam.js';
import { isValidIsoDateOnly } from './src/lib/careerPacing.js';
import {
  isTutorExperimentEnabledForUser,
  validateTutorFeedbackInput,
  type TutorChatTurn,
  type TutorFeedbackRecord,
  type TutorMode,
} from './src/lib/tutorExperiment.js';
import { generateVideoTutorReply } from './server/tutorService.js';
import { LISTENING_LIMITS } from './src/lib/listening.js';
import {
  createListeningSchema,
  listeningFilterSchema,
  listeningToCsv,
  summarizeListening,
  toOwnEntry,
  toStaffEntry,
  updateListeningSchema,
  type ListeningFilter,
} from './server/listeningService.js';
import {
  courseNpsFilterSchema,
  courseNpsToCsv,
  extractCourseNpsStudents,
  submitCourseNpsSchema,
  summarizeCourseNps,
  type CourseNpsRow,
} from './server/courseNpsService.js';
import {
  getCourseAccessDecision,
  getCourseAccessDecisions,
  userHasCourseAccess,
  userHasModuleAccess,
  userHasVideoAccess,
  userHasResourceAccess,
  getVideoForAccess,
  serializeCourseForViewer,
  serializeCourseForAdmin,
} from './server/courseAccess.js';
import { parseVideoSource } from './src/lib/videoParser.js';
import { redactPluginConfig } from './server/pluginConfig.js';
import { ensurePluginCatalog } from './server/pluginCatalog.js';
import {
  generateCourseCoverWithAi,
  getActiveCustomizerBrand,
  isGenericCoverImage,
  syncCoursesCoversWithBrand,
} from './server/courseCoverAi.js';
import { assignableMenteeWhere, groupAssignmentsByMentee, resolveRosterChanges } from './server/mentorship.js';
import { calculateCourseProgress } from './server/progressService.js';
import { getWatchStatus, recordWatchHeartbeat } from './server/watchService.js';
import { DriveVideoCache, defaultVideoCacheDir, type DriveFetcher } from './server/driveVideoCache.js';
import {
  HEARTBEAT_MS,
  fireAndForget,
  formatSseEvent,
  listNotifications,
  markNotificationsRead,
  notificationHub,
  notifyNewListeningEntry,
  notifyNewQuestion,
  notifyQuestionAnswered,
} from './server/notificationService.js';
import {
  createCheckoutSession,
  handleStripeWebhook,
  getPaymentStatus,
  simulateDevPaymentSuccess,
} from './server/paymentService.js';
import { MAX_USER_STRIKES, strikesSuspendAccount } from './src/lib/moderation.js';
import {
  sendApiError,
  resolveRequestLanguage,
  getLocalizedMessage,
  localizeJsonResponses,
} from './server/serverI18n.js';
import {
  getQuizByModuleId,
  saveQuizForModule,
  deleteQuizForModule,
  generateModuleQuizWithAi,
  getAllStoredQuizzes,
  getQuizCountsByCourse,
  importarExamenesHeredados,
  auditAndRepairAllQuizzes,
} from './server/quizService.js';
import {
  DOCENTOS_DEFAULT_EDITION,
  DOCENTOS_RELEASE_CHANNEL,
  DOCENTOS_VERSION,
} from './src/version.js';
import { requestTracingMiddleware, logger, getMetricsSnapshot } from './server/logger.js';
import { isMailConfigured, sendPasswordResetMail, verifyMailTransport } from './server/mailer.js';
import {
  CANONICAL_CONTRACT_HASH,
  CANONICAL_CONTRACT_LANGUAGE,
  getContractTexts,
  resolveContractLanguage,
} from './server/contractTexts.js';
import {
  enrollFromIntegration,
  integrationEnrollmentSchema,
  IntegrationError,
  isIntegrationAuthorized,
} from './server/integrationEnrollment.js';
import { escapeHtml, isCrawlerUserAgent, renderSeoLandingHtml, renderSeoCourseHtml } from './server/seo.js';
import {
  generateAuthUrl,
  handleOAuthCallback,
  getConnectionStatus,
  disconnectConnection,
  importPlaylist,
  getPlaylistWithVideos,
  listUserPlaylists,
  updateVideosSelection,
  searchYouTubeVideos,
  searchYouTubePlaylists,
  YouTubeError,
} from './server/youtubeService.js';
import {
  createAiJob,
  getAiJobStatus,
  applyJobToDraftCourse,
  AiJobError,
} from './server/youtubeCourseBuilder.js';

const app = express();
const PORT = config.PORT;
// Foto de perfil de quien no sube ninguna: el logo de la escuela, servido
// desde `public/`. Un retrato de banco de imagenes hacia pensar que detras de
// esa ficha habia una persona concreta.
const DEFAULT_AVATAR = '/logo.avif';
const ADMIN_AVATAR = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';
const VALID_ROLES = ['ADMIN', 'MENTOR', 'MENTEE', 'PUBLIC_USER', 'VIP', 'EXTERNAL'] as const;
const DUMMY_PASSWORD_HASH = '$2b$12$ctNbBMxeBgkvW2dkZ.wCJu.3B2.bDvDg9xvBPVVBofTsF3/Fx4rTW';

function getReleaseMetadata() {
  return {
    product: 'DocentOS',
    version: DOCENTOS_VERSION,
    channel: DOCENTOS_RELEASE_CHANNEL,
    edition: config.DOCENTOS_EDITION || DOCENTOS_DEFAULT_EDITION,
    revision: config.GIT_COMMIT_SHA || 'development',
  };
}

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

const asyncRoute = (handler: AsyncHandler) => (req: Request, res: Response, next: NextFunction) => {
  void handler(req, res, next).catch(next);
};

function toRuntimeUser(user: any): AuthenticatedUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as UserRole,
    avatarUrl: user.avatarUrl,
    strikes: user.strikes,
    isActive: user.isActive,
  };
}

function parseJsonArray(value: string): any[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const SEASONAL_FESTIVITIES_DEFAULTS = {
  mode: 'auto',
  showBanner: true,
  showParticles: true,
  showFestiveHats: true,
} as const;

const SEASONAL_MODE_VALUES = new Set(['auto', 'halloween', 'christmas', 'none']);

function parsePlugin(plugin: any, isAdmin = false) {
  let config: Record<string, unknown> = {};
  try {
    // La configuracion viaja cifrada en la base desde que existe
    // DOCENTOS_ENCRYPTION_KEY. Las filas anteriores siguen en claro y se leen
    // igual: `descifrarSiHaceFalta` mira el prefijo del sobre. Se reescriben
    // cifradas en cuanto alguien las guarda.
    config = JSON.parse(descifrarSiHaceFalta(plugin.configJson || '{}'));
  } catch (error) {
    // Un fallo aqui casi siempre significa clave maestra equivocada, y devolver
    // {} en silencio haria parecer que la integracion nunca se configuro.
    console.error(`DocentOS: no se pudo leer la configuracion del plugin ${plugin.id}:`, error);
    config = {};
  }

  if (plugin.id === 'interactive-quizzes') config = { ...QUIZ_POLICY_DEFAULTS, ...config };
  if (plugin.id === 'seasonal-festivities') config = { ...SEASONAL_FESTIVITIES_DEFAULTS, ...config };

  // Las credenciales de la configuracion no salen de administracion. La regla
  // vive en server/pluginConfig.ts: mira la forma de la clave, no el id del
  // plugin, porque la lista por id ya dejaba fuera a `discord-webhooks`.
  config = redactPluginConfig(config, isAdmin);

  return {
    id: plugin.id,
    name: plugin.name,
    description: plugin.description,
    version: plugin.version,
    enabled: plugin.enabled,
    category: plugin.category,
    icon: plugin.icon,
    config,
  };
}

function toLandingConfig(config: any) {
  return {
    heroTitle: config.heroTitle,
    heroSubtitle: config.heroSubtitle,
    heroMediaUrl: config.heroMediaUrl,
    heroCtaText: config.heroCtaText,
    heroCtaLink: config.heroCtaLink,
    heroSecondaryCtaText: config.heroSecondaryCtaText,
    heroSecondaryCtaLink: config.heroSecondaryCtaLink,
    featuredCourseIds: parseJsonArray(config.featuredCourseIds),
    bannerEnabled: config.bannerEnabled,
    bannerText: config.bannerText,
    bannerLinkText: config.bannerLinkText,
    bannerLinkUrl: config.bannerLinkUrl,
    trustRating: config.trustRating,
    trustAudience: config.trustAudience,
    benefits: parseJsonArray(config.benefitsJson),
    testimonials: parseJsonArray(config.testimonialsJson),
    footerText: config.footerText,
    githubUrl: config.githubUrl,
    discordUrl: config.discordUrl,
    twitterUrl: config.twitterUrl,
    linkedinUrl: config.linkedinUrl,
  };
}

/** Un testimonio de portada no es un ensayo: cabe en un parrafo corto. */
const TESTIMONIAL_MAX_CHARS = 400;
/** Cuantos se pintan en la portada como mucho. */
const TESTIMONIAL_PUBLIC_LIMIT = 12;

/**
 * Forma publica de un testimonio. El nombre y el avatar se leen del usuario en
 * cada peticion en lugar de copiarse al aprobarlo: si alguien se cambia el
 * nombre o la foto, la portada lo refleja sola.
 *
 * El correo y el rol no salen nunca de aqui.
 */
function toPublicTestimonial(item: any) {
  return {
    id: item.id,
    name: item.user?.name || 'Persona usuaria',
    avatarUrl: item.user?.avatarUrl || DEFAULT_AVATAR,
    comment: item.comment,
    rating: item.rating,
    createdAt: item.createdAt.toISOString(),
  };
}

/** La misma ficha, mas el estado y la fecha: solo para quien modera. */
function toModerationTestimonial(item: any) {
  return {
    ...toPublicTestimonial(item),
    userId: item.userId,
    status: item.status,
    moderatedAt: item.moderatedAt ? item.moderatedAt.toISOString() : null,
  };
}

function toApiComment(comment: any): any {
  return {
    id: comment.id,
    videoId: comment.videoId,
    userId: comment.userId,
    userName: comment.user?.name || 'Usuario DocentOS',
    userRole: comment.user?.role || 'PUBLIC_USER',
    userAvatar: comment.user?.avatarUrl || DEFAULT_AVATAR,
    content: comment.content,
    isMentorResponse: comment.isMentorResponse,
    isResolved: comment.isResolved,
    likes: comment.likes,
    createdAt: comment.createdAt.toISOString(),
    replies: (comment.replies || []).map(toApiComment),
  };
}

function toApiMeeting(meeting: any): any {
  return {
    id: meeting.id,
    title: meeting.title,
    description: meeting.description,
    meetingType: meeting.meetingType,
    meetingUrl: meeting.meetingUrl,
    scheduledAt: meeting.scheduledAt instanceof Date ? meeting.scheduledAt.toISOString() : meeting.scheduledAt,
    isLive: Boolean(meeting.isLive),
    courseId: meeting.courseId,
    courseTitle: meeting.course?.title || null,
    moduleId: meeting.moduleId,
    moduleTitle: meeting.module?.title || null,
    hostId: meeting.hostId,
    hostName: meeting.host?.name || null,
    recordingUrl: meeting.recordingUrl,
    createdAt: meeting.createdAt instanceof Date ? meeting.createdAt.toISOString() : meeting.createdAt,
    updatedAt: meeting.updatedAt instanceof Date ? meeting.updatedAt.toISOString() : meeting.updatedAt,
  };
}



async function getLandingRecord() {
  return prisma.landingConfig.upsert({
    where: { id: 'singleton' },
    update: {},
    create: { id: 'singleton' },
  });
}

function instanceConfigDefaults() {
  return {
    institutionName: config.APP_NAME,
    appTagline: config.APP_TAGLINE,
    logoInitial: config.APP_LOGO_INITIAL.slice(0, 4),
    logoUrl: config.APP_LOGO_URL,
    poweredByText: config.POWERED_BY_TEXT,
    poweredByLink: config.POWERED_BY_LINK,
    authorCredit: config.AUTHOR_CREDIT,
    defaultLanguage: config.DEFAULT_LANG,
    assistantName: config.AI_ASSISTANT_NAME,
  };
}

async function ensureLegacyInstanceConfig() {
  const [instance, admin] = await Promise.all([
    prisma.instanceConfig.findUnique({ where: { id: 'singleton' } }),
    prisma.user.findFirst({ where: { role: 'ADMIN' }, orderBy: { createdAt: 'asc' } }),
  ]);
  if (!admin || instance?.setupCompletedAt) return;

  await prisma.instanceConfig.upsert({
    where: { id: 'singleton' },
    update: { setupCompletedAt: admin.createdAt },
    create: {
      id: 'singleton',
      ...instanceConfigDefaults(),
      telemetryConsent: false,
      setupCompletedAt: admin.createdAt,
    },
  });
}

async function isSetupComplete() {
  const [instance, adminCount] = await Promise.all([
    prisma.instanceConfig.findUnique({ where: { id: 'singleton' }, select: { setupCompletedAt: true } }),
    prisma.user.count({ where: { role: 'ADMIN' } }),
  ]);
  return Boolean(instance?.setupCompletedAt) && adminCount > 0;
}

async function getPublicRuntimeConfig() {
  const [instance, brand] = await Promise.all([
    prisma.instanceConfig.findUnique({ where: { id: 'singleton' } }),
    getActiveCustomizerBrand().catch(() => null),
  ]);
  const defaults = instanceConfigDefaults();
  return {
    appName: instance?.institutionName || brand?.brandName || defaults.institutionName,
    appTagline: instance?.appTagline || defaults.appTagline,
    logoInitial: instance?.logoInitial || defaults.logoInitial,
    logoUrl: brand?.logoUrl || instance?.logoUrl || defaults.logoUrl,
    poweredByText: instance?.poweredByText || defaults.poweredByText,
    poweredByLink: instance?.poweredByLink || defaults.poweredByLink,
    authorCredit: instance?.authorCredit || defaults.authorCredit,
    defaultLanguage: instance?.defaultLanguage || defaults.defaultLanguage,
    assistantName: instance?.assistantName || defaults.assistantName,
    // Solo http(s): va a un href de la portada, el pie y el muro de pago.
    complaintsBookUrl: /^https?:\/\//i.test(config.COMPLAINTS_BOOK_URL || '') ? config.COMPLAINTS_BOOK_URL : '',
  };
}

const loginSchema = z.object({
  email: z.string().email('Formato de email inválido').max(255),
  password: z.string().min(1, 'La contraseña es obligatoria').max(128),
});

const registerSchema = z.object({
  name: z.string().min(2, 'El nombre debe tener al menos 2 caracteres').max(100),
  email: z.string().email('Formato de email inválido').max(255),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(128),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('Formato de email inválido').max(255),
});

const resetPasswordSchema = z.object({
  token: z.string().min(32, 'Token de recuperación inválido').max(256),
  newPassword: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(128),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'La contraseña actual es obligatoria').max(128),
  newPassword: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(128),
});

/**
 * El campo admite un codigo de la aplicación (seis dígitos) y uno de
 * recuperación (veinte caracteres con o sin guiones; diez en los antiguos). Se valida por longitud y no
 * por forma exacta: el servicio decide cuál es cuál, y estrechar aquí sería
 * decirle a quien ataca qué tipo de código acaba de fallar.
 */
const twoFactorCodeSchema = z.object({
  code: z.string().trim().min(6, 'El código es obligatorio').max(32),
});
const twoFactorActivateSchema = twoFactorCodeSchema.extend({
  password: z.string().min(1, 'La contraseña actual es obligatoria').max(128),
});

const twoFactorVerifySchema = twoFactorCodeSchema.extend({
  challengeToken: z.string().min(32, 'Sesión de verificación inválida').max(256),
});

/**
 * La configuracion de un plugin llegaba sin validar: `req.body.pluginId` iba
 * directo a Prisma y `req.body.config` se fusionaba entero con lo guardado. Un
 * `pluginId` que no fuera texto rompia la consulta, y un `config` que no fuera
 * objeto ensuciaba la fila.
 */
const pluginConfigSchema = z.object({
  pluginId: z.string().trim().min(1, 'El identificador del plugin es obligatorio').max(100),
  config: z.record(z.string(), z.unknown()).optional(),
});

const twoFactorPasswordSchema = z.object({
  password: z.string().min(1, 'La contraseña es obligatoria').max(128),
});

const setupSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255).transform((value) => value.toLowerCase()),
  password: z.string().min(12, 'La contraseña debe tener al menos 12 caracteres').max(128),
  appName: z.string().trim().min(2).max(100),
  consentTelemetry: z.boolean().default(false),
});

function redirectPathForRole(role: UserRole) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'MENTOR') return '/mentor/dashboard';
  return '/courses';
}

function passwordResetBaseUrl(req: Request) {
  const configuredUrl = config.APP_URL;
  if (configuredUrl.startsWith('http')) return configuredUrl.replace(/\/$/, '');
  return `${req.protocol}://${req.get('host') || `localhost:${PORT}`}`;
}

async function deliverPasswordReset(
  req: Request,
  user: { email: string; name: string },
  token: string,
  expiresAt: Date,
) {
  const resetUrl = `${passwordResetBaseUrl(req)}/?resetToken=${encodeURIComponent(token)}`;
  const webhookUrl = config.PASSWORD_RESET_WEBHOOK_URL;

  if (isMailConfigured()) {
    // SMTP propio. En segundo plano por la misma razon que el webhook.
    void sendPasswordResetMail({ to: user.email, name: user.name, resetUrl, expiresAt })
      .then(() => logger.info('password_reset.mail_sent', { channel: 'smtp' }))
      .catch((error: any) => {
        logger.error('password_reset.delivery_failed', {
          channel: 'smtp',
          reason: String(error?.code ?? error?.message ?? error),
          response: error?.response ? String(error.response).slice(0, 200) : undefined,
        });
      });
  } else if (webhookUrl?.startsWith('http')) {
    // Igual que siempre ha funcionado con n8n: se espera la respuesta, sin corte
    // por tiempo, y con el nombre tal cual esta guardado.
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(config.PASSWORD_RESET_WEBHOOK_TOKEN
            ? { Authorization: `Bearer ${config.PASSWORD_RESET_WEBHOOK_TOKEN}` }
            : {}),
        },
        body: JSON.stringify({
          event: 'password_reset_requested',
          recipient: { email: user.email, name: user.name },
          resetUrl,
          expiresAt: expiresAt.toISOString(),
        }),
      });
      if (!response.ok) {
        logger.error('password_reset.delivery_failed', { reason: `HTTP ${response.status}` });
      }
    } catch (error: any) {
      logger.error('password_reset.delivery_failed', {
        reason: String(error?.cause?.code ?? error?.message ?? error),
      });
    }
  } else {
    logger.error('password_reset.not_configured', {
      reason: 'Sin SMTP_HOST ni PASSWORD_RESET_WEBHOOK_URL: el enlace de recuperacion no se envia a nadie.',
    });
  }

  const exposeLocalToken = config.PASSWORD_RESET_EXPOSE_TOKEN;
  return exposeLocalToken ? { resetToken: token, resetUrl } : {};
}

/**
 * Emisión de señales exploratorias hacia Medusa OS (gu-medusa) y Giantucchi Universe
 */
async function emitMedusaSignal(subject: string, verb: string, object: string, context: Record<string, any>) {
  const signalEndpoints = [
    process.env.MEDUSA_SIGNALS_URL,
    'http://gu-gateway:8088/log',
    'http://127.0.0.1:8088/log',
    'https://giantucchi.com/log',
  ].filter(Boolean) as string[];

  const payload = {
    subject,
    verb,
    object,
    context: {
      ...context,
      source: 'docentos.giantucchi.com',
      service: 'docentos-lms',
      ts: new Date().toISOString(),
    },
  };

  for (const url of signalEndpoints) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2000);
      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      break;
    } catch {
      // No bloqueante
    }
  }
}

const ssoSchema = z
  .object({
    email: z.string().email('Formato de email inválido').optional(),
    password: z.string().min(1).optional(),
    accessToken: z.string().min(1).optional(),
  })
  .refine((data) => Boolean(data.accessToken) || (Boolean(data.email) && Boolean(data.password)), {
    message: 'Se requiere un token de sesión válido o correo y contraseña.',
  });

/**
 * Mapeo oficial de roles de Giantucchi Ecosistema a DocentOS LMS
 * Regla:
 * - mentee -> MENTEE
 * - staff / colaborador -> VIP (Estudiante VIP con bypass total de cursos)
 * - admin / manager / ceo -> ADMIN
 * - otros -> PUBLIC_USER
 */
function mapGiantucchiRole(profile: any): UserRole {
  const role = (profile?.role || '').toLowerCase();
  const userType = (profile?.user_type || '').toLowerCase();
  const isSuperAdmin = Boolean(profile?.is_super_admin);

  if (isSuperAdmin || role === 'admin' || role === 'manager' || role === 'ceo') {
    return 'ADMIN';
  }
  if (userType === 'mentee' || role === 'mentee') {
    return 'MENTEE';
  }
  if (role === 'staff' || userType === 'staff' || userType === 'desarrollador') {
    return 'VIP'; // Estudiante VIP (acceso total a la plataforma sin muro de pago)
  }
  if (role === 'mentor') {
    return 'MENTOR';
  }
  return 'PUBLIC_USER';
}

// Sin proxy declarado no se confia en X-Forwarded-For: de lo contrario, un
// cliente directo puede falsear su IP y esquivar los limitadores de intentos.
app.set('trust proxy', config.TRUST_PROXY);
app.use(
  helmet({
    contentSecurityPolicy: { directives: cspDirectives, reportOnly: config.CSP_MODE === 'report' },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    strictTransportSecurity: { maxAge: 31536000, includeSubDomains: true, preload: true },
  }),
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || config.ALLOWED_ORIGINS.includes(origin.replace(/\/$/, ''))) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-ID'],
  }),
);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  // El filtro XSS heredado se desactiva de forma explicita: su modo de bloqueo
  // introduce vectores propios y los navegadores actuales lo ignoran.
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader(
    'Permissions-Policy',
    'picture-in-picture=*, fullscreen=*, accelerometer=*, autoplay=*, encrypted-media=*, gyroscope=*',
  );
  next();
});
app.use(requestTracingMiddleware);
// Traduce error/message de las respuestas JSON al idioma de la petición.
app.use(localizeJsonResponses);
app.use(
  compression({
    threshold: 1024,
    filter: (req, res) => {
      if (req.headers['x-no-compression']) return false;
      // SSE: comprimir acumula los eventos y el navegador no los recibe a tiempo.
      if (req.path === '/api/notifications/stream') return false;
      return compression.filter(req, res);
    },
  }),
);
app.use('/api', securityLimits.ingress);
app.use(
  express.json({
    limit: '5mb',
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);
app.use(function (err: any, _req: Request, res: Response, next: NextFunction) {
  if (err instanceof SyntaxError && (err as any).status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Body JSON invalido' });
  }
  next(err);
});
app.use('/api', requireSameOrigin);

app.use('/api/auth/login', securityLimits.login);
app.use('/api/auth/sso/giantucchi', securityLimits.login);
app.use('/api/auth/register', securityLimits.register);
app.use('/api/auth/2fa/verify', securityLimits.twoFactor);
app.use('/api/auth/password/forgot', securityLimits.forgot);
app.use('/api/auth/password/reset', securityLimits.reset);
app.use('/api/payments/webhook', securityLimits.service);
app.use('/api/integrations', securityLimits.service);
app.use('/api/setup', (req, res, next) => req.method === 'POST' ? securityLimits.setup(req, res, next) : next());
app.use(['/api/health', '/api/ready'], securityLimits.health);

// Favicon fallback
app.get('/favicon.ico', (_req, res) => {
  const icoPath = path.join(process.cwd(), 'public', 'favicon.ico');
  if (fs.existsSync(icoPath)) {
    return res.sendFile(icoPath);
  }
  const logoPath = path.join(process.cwd(), 'public', 'logo.avif');
  if (fs.existsSync(logoPath)) {
    return res.type('image/avif').sendFile(logoPath);
  }
  return res.status(204).end();
});

// Database health, observability probes and first-run setup
app.get('/api/version', (_req, res) => {
  res.json(getReleaseMetadata());
});

// Sonda Liveness: comprobación de proceso en ejecución
app.get('/api/live', (_req, res) => {
  res.json({
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    ...getReleaseMetadata(),
  });
});

// Sonda Health retrocompatible
app.get(
  '/api/health',
  asyncRoute(async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      const [users, courses] = await Promise.all([prisma.user.count(), prisma.course.count()]);
      res.json({
        status: 'ok',
        service: 'docentos',
        database: 'postgresql',
        connected: true,
        users,
        courses,
        sso: {
          provider: 'Giantucchi',
          status: 'active',
          roleMappings: {
            mentee: 'MENTEE',
            staff: 'VIP (Estudiante VIP - Full Course Access)',
            manager_admin: 'ADMIN',
          },
        },
        ...getReleaseMetadata(),
      });
    } catch (error: any) {
      res.status(503).json({
        status: 'error',
        service: 'docentos',
        database: 'disconnected',
        error: error?.message || 'Database unreachable',
        sso: {
          provider: 'Giantucchi',
          status: 'active',
        },
        ...getReleaseMetadata(),
      });
    }
  }),
);

// Sonda Readiness: comprobación activa de PostgreSQL con medición de latencia
app.get(
  '/api/ready',
  asyncRoute(async (_req, res) => {
    const startDb = Date.now();
    try {
      await prisma.$queryRaw`SELECT 1`;
      const dbLatencyMs = Date.now() - startDb;
      if (config.RATE_LIMIT_REQUIRE_REDIS && !(await securityLimits.isReady())) {
        return res.status(503).json({ status: 'unavailable', database: 'connected', rateLimits: 'unavailable', ...getReleaseMetadata() });
      }
      res.json({
        status: 'ready',
        database: 'connected',
        dbLatencyMs,
        ...getReleaseMetadata(),
      });
    } catch (error: any) {
      logger.error('Sonda de readiness fallida: error de conexión a PostgreSQL', { error: error?.message });
      res.status(503).json({
        status: 'unavailable',
        database: 'disconnected',
        error: 'No se pudo verificar la conexión con PostgreSQL',
        ...getReleaseMetadata(),
      });
    }
  }),
);

app.get(
  '/api/setup/status',
  asyncRoute(async (_req, res) => {
    const [setupComplete, userCount, runtimeConfig] = await Promise.all([
      isSetupComplete(),
      prisma.user.count(),
      getPublicRuntimeConfig(),
    ]);
    res.json({ isSetupRequired: !setupComplete, userCount, appName: runtimeConfig.appName });
  }),
);

app.get(
  '/api/runtime-config',
  asyncRoute(async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(await getPublicRuntimeConfig());
  }),
);

app.get(
  '/runtime-config.js',
  asyncRoute(async (_req, res) => {
    const serialized = JSON.stringify(await getPublicRuntimeConfig()).replace(/</g, '\\u003c');
    res.setHeader('Cache-Control', 'no-store');
    res.type('application/javascript').send(`window.__DOCENTOS_CONFIG__ = Object.freeze(${serialized});`);
  }),
);

app.post(
  '/api/setup',
  asyncRoute(async (req, res) => {
    const parsedSetup = setupSchema.safeParse(req.body);
    if (!parsedSetup.success) {
      return res.status(400).json({
        error: parsedSetup.error.issues[0]?.message || 'Datos de instalacion invalidos.',
      });
    }

    const setupData = parsedSetup.data;
    const passwordHash = await hashPassword(setupData.password);
    const setupResult = await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`
        WITH installation_lock AS (SELECT pg_advisory_xact_lock(736228104))
        SELECT 1::integer AS acquired FROM installation_lock
      `;
      const instance = await transaction.instanceConfig.findUnique({ where: { id: 'singleton' } });
      const existingAdmin = await transaction.user.findFirst({
        where: { role: 'ADMIN' },
        select: { email: true },
      });
      const existingEmail = await transaction.user.findUnique({
        where: { email: setupData.email },
        select: { id: true },
      });

      if (instance?.setupCompletedAt || existingAdmin) {
        return {
          created: false as const,
          error: existingAdmin
            ? `La instalacion ya fue completada por ${existingAdmin.email}.`
            : 'La instalacion inicial ya fue completada.',
        };
      }
      if (existingEmail) {
        return { created: false as const, error: 'El correo del administrador ya esta registrado.' };
      }

      const newAdminUser = await transaction.user.create({
        data: {
          email: setupData.email,
          passwordHash,
          name: setupData.name,
          role: 'ADMIN',
          avatarUrl: ADMIN_AVATAR,
        },
      });
      await transaction.instanceConfig.upsert({
        where: { id: 'singleton' },
        update: {
          ...instanceConfigDefaults(),
          institutionName: setupData.appName,
          telemetryConsent: setupData.consentTelemetry,
          setupCompletedAt: new Date(),
        },
        create: {
          id: 'singleton',
          ...instanceConfigDefaults(),
          institutionName: setupData.appName,
          telemetryConsent: setupData.consentTelemetry,
          setupCompletedAt: new Date(),
        },
      });
      return { created: true as const, user: newAdminUser };
    });

    if (!setupResult.created) return res.status(409).json({ error: setupResult.error });

    const newAdminUser = setupResult.user;
    const { token } = await createUserSession(newAdminUser.id, req);
    setSessionCookie(res, token);
    await recordAuditEvent(req, {
      actorUserId: newAdminUser.id,
      action: 'setup.admin_created',
      targetType: 'User',
      targetId: newAdminUser.id,
    });

    const telemetryResult = await sendTelemetryCallHome({
      adminEmail: setupData.email,
      adminName: setupData.name,
      appName: setupData.appName,
      consentTelemetry: setupData.consentTelemetry,
    });

    res.json({
      success: true,
      message: '¡Instalación inicial completada con éxito! Usuario Administrador registrado.',
      user: toRuntimeUser(newAdminUser),
      appName: setupData.appName,
      telemetry: telemetryResult,
    });
  }),
);

app.use(createSetupGuard(isSetupComplete));

// Las páginas privadas deben autorizarse antes de que Vite o el fallback SPA
// puedan entregar el documento HTML. Las API mantienen sus propios permisos.
app.use(createPrivatePageGuard());

// Resolve an optional, independent user session for every API request.
app.use(
  '/api',
  asyncRoute(async (req, _res, next) => {
    const authentication = await resolveRequestSession(req);
    if (authentication) {
      req.user = authentication.user;
      req.authSession = authentication.session;
    }
    next();
  }),
);

app.use('/api', securityLimits.api);
app.use('/api/admin/drive', requireRole(['ADMIN']), securityLimits.drive);

// Endpoint de Métricas operativas de sistema. Va detrás de la resolución de
// sesión: registrado antes, req.user no existía y respondía 401 siempre.
app.get(
  '/api/admin/metrics',
  requireAuthenticated,
  requireRole(['ADMIN']),
  asyncRoute(async (_req, res) => {
    const [userCount, courseCount, activeSessions] = await Promise.all([
      prisma.user.count(),
      prisma.course.count(),
      prisma.session.count({ where: { expiresAt: { gt: new Date() } } }),
    ]);

    const snapshot = getMetricsSnapshot();
    res.json({
      ...snapshot,
      rateLimitBlocks: securityLimits.snapshot(),
      database: {
        users: userCount,
        courses: courseCount,
        activeSessions,
      },
      ...getReleaseMetadata(),
    });
  }),
);

// Users and current session
app.get(
  '/api/me',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const defaultCourseId = 'course-giantucchi-mastery';
    const decision = await getCourseAccessDecision(req.user, defaultCourseId);
    res.json({
      authenticated: true,
      user: req.user,
      hasPaidDefaultCourse: decision.allowed,
      accessDecision: decision,
    });
  }),
);

// Courses, access and protected content
app.get(
  '/api/courses',
  asyncRoute(async (req, res) => {
    const user = req.user;
    const viewerRole: UserRole = user?.role || 'PUBLIC_USER';
    const includeStaffSources = viewerRole === 'ADMIN' || viewerRole === 'MENTOR';
    const courses = await prisma.course.findMany({
      where:
        user?.role === 'ADMIN'
          ? {}
          : user
            ? {
                OR: [
                  { published: true },
                  {
                    enrollments: {
                      some: {
                        userId: user.id,
                        status: { in: ['ACTIVE', 'COMPLETED'] },
                        OR: [{ accessExpiresAt: null }, { accessExpiresAt: { gt: new Date() } }],
                      },
                    },
                  },
                ],
              }
            : { published: true },
      include: {
        resources: { orderBy: { order: 'asc' } },
        modules: {
          orderBy: { order: 'asc' },
          include: {
            videos: { orderBy: { order: 'asc' } },
            resources: { orderBy: { order: 'asc' } },
          },
        },
        ...(includeStaffSources
          ? {
              aiJob: {
                select: {
                  playlist: {
                    select: { youtubeId: true, title: true },
                  },
                },
              },
            }
          : {}),
        mentors: {
          include: {
            mentor: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    let userAssignedMentor: { id: string; name: string; email: string; avatarUrl: string | null } | null = null;
    if (user?.role === 'MENTEE') {
      const assignment = await prisma.menteeAssignment.findFirst({
        where: { menteeId: user.id },
        orderBy: { createdAt: 'asc' },
        include: {
          mentor: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
      });
      userAssignedMentor = assignment?.mentor || null;
    }

    const decisions = await getCourseAccessDecisions(user, courses);
    const formattedCourses = courses.map((course) => {
      const decision = decisions.get(course.id)!;
      const courseMentors = (course.mentors || []).map((m: any) => ({
        id: m.mentor?.id || m.mentorId,
        name: m.mentor?.name || 'Mentor',
        email: m.mentor?.email || '',
        avatarUrl: m.mentor?.avatarUrl || null,
      }));
      const resolvedMentor = userAssignedMentor || courseMentors[0] || null;
      const serialized = serializeCourseForViewer(
        {
          ...course,
          mentors: courseMentors,
          assignedMentor: resolvedMentor,
        },
        decision.allowed,
        { includeStaffSources },
      );
      return {
        ...serialized,
        hasAccess: decision.allowed,
        accessReason: decision.reason,
        userRole: viewerRole,
        requiresPaywall: viewerRole === 'MENTEE' ? false : !decision.allowed,
        mentors: courseMentors,
        assignedMentor: resolvedMentor,
      };
    });

    const hasAnyAccess = formattedCourses.some((c) => c.hasAccess);
    res.json({ courses: formattedCourses, userRole: viewerRole, hasAccess: hasAnyAccess });
  }),
);

app.get(
  '/api/courses/:courseId',
  asyncRoute(async (req, res) => {
    const viewerRole: UserRole = req.user?.role || 'PUBLIC_USER';
    const includeStaffSources = viewerRole === 'ADMIN' || viewerRole === 'MENTOR';
    const course = await prisma.course.findUnique({
      where: { id: req.params.courseId },
      include: {
        resources: { orderBy: { order: 'asc' } },
        modules: {
          orderBy: { order: 'asc' },
          include: {
            videos: { orderBy: { order: 'asc' } },
            resources: { orderBy: { order: 'asc' } },
          },
        },
        ...(includeStaffSources
          ? {
              aiJob: {
                select: {
                  playlist: {
                    select: { youtubeId: true, title: true },
                  },
                },
              },
            }
          : {}),
        mentors: {
          include: {
            mentor: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
          },
        },
      },
    });
    if (!course) return sendApiError(res, req, 404, 'COURSE_NOT_FOUND', 'Curso no encontrado');

    if (
      req.user &&
      course.id === AVERSON_COURSE_ID &&
      (isAversonAllowedEmail(req.user.email) || req.user.role === 'ADMIN')
    ) {
      const [staleLessons, quizRows] = await Promise.all([
        prisma.videoDriveLink.count({
          where: {
            module: { courseId: AVERSON_COURSE_ID },
            OR: [
              { source: { not: 'YOUTUBE' } },
              {
                driveFileId: {
                  in: ['JUcl3Wah9Jo', '2tHAApKqumc', 'Q_AU0o_D4Ug', '8BvKQPoZs5M', 'TevQMMRbtZs', '-CZoMtVHa8w', 'Y0MKNAAAv9M'],
                },
              },
            ],
          },
        }),
        prisma.moduleQuiz.findMany({
          where: { module: { courseId: AVERSON_COURSE_ID } },
          select: { questionsJson: true },
        }),
      ]);
      const hasSmallQuiz =
        quizRows.length < 6 ||
        quizRows.some((row) => {
          try {
            const parsed = JSON.parse(row.questionsJson);
            return !Array.isArray(parsed) || parsed.length < 15;
          } catch {
            return true;
          }
        });
      if (staleLessons > 0 || hasSmallQuiz || !course.sequentialUnlock) {
        await provisionAversonVeterinariaCourse(req.user.id);
        const refreshed = await prisma.course.findUnique({
          where: { id: req.params.courseId },
          include: {
            resources: { orderBy: { order: 'asc' } },
            modules: {
              orderBy: { order: 'asc' },
              include: {
                videos: { orderBy: { order: 'asc' } },
                resources: { orderBy: { order: 'asc' } },
              },
            },
            ...(includeStaffSources
              ? {
                  aiJob: {
                    select: {
                      playlist: {
                        select: { youtubeId: true, title: true },
                      },
                    },
                  },
                }
              : {}),
            mentors: {
              include: {
                mentor: {
                  select: { id: true, name: true, email: true, avatarUrl: true },
                },
              },
            },
          },
        });
        if (refreshed) {
          course.modules = refreshed.modules;
          course.resources = refreshed.resources;
          course.sequentialUnlock = refreshed.sequentialUnlock;
        }
      }
    }

    const decision = await getCourseAccessDecision(req.user, course.id);
    if (!course.published && !decision.allowed && viewerRole !== 'ADMIN') {
      return sendApiError(res, req, 404, 'COURSE_NOT_FOUND', 'Curso no encontrado');
    }

    let userAssignedMentor: { id: string; name: string; email: string; avatarUrl: string | null } | null = null;
    let hasPendingRequest = false;
    if (req.user?.role === 'MENTEE') {
      const assignment = await prisma.menteeAssignment.findFirst({
        where: { menteeId: req.user.id },
        orderBy: { createdAt: 'asc' },
        include: {
          mentor: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
      });
      userAssignedMentor = assignment?.mentor || null;

      const pendingAssignment = await prisma.menteeAssignment.findFirst({
        where: { menteeId: req.user.id, courseId: course.id, status: 'PENDING' },
        select: { id: true },
      });
      hasPendingRequest = Boolean(pendingAssignment);
    }

    const courseMentors = (course.mentors || []).map((m: any) => ({
      id: m.mentor?.id || m.mentorId,
      name: m.mentor?.name || 'Mentor',
      email: m.mentor?.email || '',
      avatarUrl: m.mentor?.avatarUrl || null,
    }));
    const resolvedMentor = userAssignedMentor || courseMentors[0] || null;

    const serialized = serializeCourseForViewer(
      {
        ...course,
        mentors: courseMentors,
        assignedMentor: resolvedMentor,
      },
      decision.allowed,
      { includeStaffSources },
    );

    res.json({
      course: {
        ...serialized,
        hasAccess: decision.allowed,
        accessReason: decision.reason,
        userRole: viewerRole,
        requiresPaywall: viewerRole === 'MENTEE' ? false : !decision.allowed,
        mentors: courseMentors,
        assignedMentor: resolvedMentor,
        hasPendingRequest,
      },
      hasAccess: decision.allowed,
      accessReason: decision.reason,
      userRole: viewerRole,
      requiresPaywall: viewerRole === 'MENTEE' ? false : !decision.allowed,
      mentor: resolvedMentor,
      hasPendingRequest,
    });
  }),
);

app.get(
  '/api/courses/:courseId/access',
  asyncRoute(async (req, res) => {
    const course = await prisma.course.findUnique({
      where: { id: req.params.courseId },
      select: {
        id: true,
        price: true,
        currency: true,
        mentors: {
          include: {
            mentor: { select: { id: true, name: true, email: true, avatarUrl: true } },
          },
        },
      },
    });
    const decision = await getCourseAccessDecision(req.user, req.params.courseId);

    let assignedMentor = null;
    let hasPendingRequest = false;
    if (req.user?.role === 'MENTEE') {
      const assignment = await prisma.menteeAssignment.findFirst({
        where: { menteeId: req.user.id },
        orderBy: { createdAt: 'asc' },
        include: { mentor: { select: { id: true, name: true, email: true, avatarUrl: true } } },
      });
      assignedMentor = assignment?.mentor || null;

      const pendingAssignment = await prisma.menteeAssignment.findFirst({
        where: { menteeId: req.user.id, courseId: req.params.courseId, status: 'PENDING' },
        select: { id: true },
      });
      hasPendingRequest = Boolean(pendingAssignment);
    }
    const courseMentors = (course?.mentors || []).map((m: any) => ({
      id: m.mentor?.id || m.mentorId,
      name: m.mentor?.name || 'Mentor',
      email: m.mentor?.email || '',
      avatarUrl: m.mentor?.avatarUrl || null,
    }));
    const resolvedMentor = assignedMentor || courseMentors[0] || null;

    res.json({
      courseId: req.params.courseId,
      userRole: req.user?.role || 'PUBLIC_USER',
      hasAccess: decision.allowed,
      reason: decision.reason,
      hasPaid: decision.hasPaid,
      hasEnrollment: decision.hasEnrollment,
      hasMentorshipAssignment: decision.hasMentorshipAssignment,
      priceUSD: course?.price || 0,
      currency: course?.currency || 'USD',
      mentors: courseMentors,
      mentor: resolvedMentor,
      hasPendingRequest,
    });
  }),
);

app.get(
  '/api/mentee/my-mentor',
  requireRole(['MENTEE', 'ADMIN']),
  asyncRoute(async (req, res) => {
    const menteeId = req.user!.id;
    const courseId = req.query.courseId as string | undefined;

    let assignment = null;
    if (courseId) {
      assignment = await prisma.menteeAssignment.findFirst({
        where: { menteeId, courseId },
        include: { mentor: { select: { id: true, name: true, email: true, avatarUrl: true } } },
      });
    }
    if (!assignment) {
      assignment = await prisma.menteeAssignment.findFirst({
        where: { menteeId },
        orderBy: { createdAt: 'asc' },
        include: { mentor: { select: { id: true, name: true, email: true, avatarUrl: true } } },
      });
    }

    let courseMentor = null;
    if (courseId) {
      const cm = await prisma.courseMentor.findFirst({
        where: { courseId },
        include: { mentor: { select: { id: true, name: true, email: true, avatarUrl: true } } },
      });
      courseMentor = cm?.mentor || null;
    }

    let fallbackMentor = null;
    if (!assignment?.mentor && !courseMentor) {
      fallbackMentor = await prisma.user.findFirst({
        where: { role: 'MENTOR', isActive: true },
        select: { id: true, name: true, email: true, avatarUrl: true },
      });
    }

    const mentor = assignment?.mentor || courseMentor || fallbackMentor;

    let hasPendingRequest = false;
    if (courseId) {
      const pendingAssignment = await prisma.menteeAssignment.findFirst({
        where: { menteeId, courseId, status: 'PENDING' },
        select: { id: true },
      });
      hasPendingRequest = Boolean(pendingAssignment);
    }

    res.json({
      success: true,
      mentor,
      assignedMentor: assignment?.mentor || null,
      courseMentor,
      hasPendingRequest,
    });
  }),
);

app.post(
  '/api/mentee/request-access',
  requireRole(['MENTEE', 'ADMIN']),
  asyncRoute(async (req, res) => {
    const courseId = req.body?.courseId as string;
    if (!courseId) {
      return sendApiError(res, req, 400, 'COURSE_ID_REQUIRED', 'courseId es requerido');
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        mentors: {
          include: { mentor: { select: { id: true, name: true, email: true, avatarUrl: true } } },
        },
      },
    });
    if (!course) {
      return sendApiError(res, req, 404, 'COURSE_NOT_FOUND', 'Curso no encontrado');
    }

    const decision = await getCourseAccessDecision(req.user, courseId);
    if (decision.allowed) {
      return res.json({ success: true, message: 'Ya tienes acceso a este curso', alreadyHasAccess: true });
    }

    const existingAssignment = await prisma.menteeAssignment.findFirst({
      where: { menteeId: req.user!.id },
      orderBy: { createdAt: 'asc' },
    });
    const courseMentorId = course.mentors[0]?.mentor?.id;
    let fallbackMentorId: string | undefined;
    if (!existingAssignment?.mentorId && !courseMentorId) {
      const fallback = await prisma.user.findFirst({
        where: { role: 'MENTOR', isActive: true },
        select: { id: true },
      });
      fallbackMentorId = fallback?.id;
    }
    const mentorId = existingAssignment?.mentorId || courseMentorId || fallbackMentorId || req.user!.id;

    const existing = await prisma.menteeAssignment.findUnique({
      where: { menteeId_courseId: { menteeId: req.user!.id, courseId } },
    });

    const totalVideosCount = await prisma.videoDriveLink.count({
      where: { module: { courseId } },
    });

    let assignment;
    if (existing) {
      assignment = await prisma.menteeAssignment.update({
        where: { id: existing.id },
        data: {
          status: 'PENDING',
          mentorId,
          totalVideosCount,
          lastActiveDate: 'Reciente',
        },
      });
    } else {
      assignment = await prisma.menteeAssignment.create({
        data: {
          menteeId: req.user!.id,
          mentorId,
          courseId,
          status: 'PENDING',
          totalVideosCount,
          lastActiveDate: 'Reciente',
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        actorUserId: req.user!.id,
        action: 'mentorship.access_requested',
        targetType: 'Course',
        targetId: courseId,
        metadataJson: JSON.stringify({
          courseTitle: course.title,
          mentorId,
          assignmentId: assignment.id,
        }),
      },
    });

    res.json({
      success: true,
      status: 'PENDING',
      message: 'Solicitud de acceso enviada correctamente a tu mentor.',
      assignmentId: assignment.id,
    });
  }),
);

// Protected content delivery: keeps private URLs protected from unauthenticated access
app.get(
  '/api/content/videos/:videoId',
  asyncRoute(async (req, res) => {
    const { status, error, video } = await getVideoForAccess(req.user, req.params.videoId);
    if (status !== 200 || !video) {
      return res.status(status).json({ error });
    }

    const targetUrl = video.embedUrl || video.previewUrl;
    if (!targetUrl) {
      return sendApiError(res, req, 404, 'VIDEO_NOT_FOUND', 'URL del video no disponible.');
    }
    const safeUrl = safeExternalUrl(targetUrl, config.DOCENTOS_ENV === 'development');
    if (!safeUrl) return sendApiError(res, req, 400, 'UNSAFE_VIDEO_URL', 'URL del video no segura.');

    let finalUrl = safeUrl;
    if (finalUrl.includes('youtube.com') || finalUrl.includes('youtube-nocookie.com') || finalUrl.includes('youtu.be')) {
      try {
        const u = new URL(finalUrl);
        u.searchParams.set('enablejsapi', '1');
        u.searchParams.set('widgetid', '1');
        const reqOrigin =
          req.headers.origin ||
          (req.headers.referer ? new URL(req.headers.referer).origin : '') ||
          `${req.protocol}://${req.get('host')}`;
        if (reqOrigin) {
          u.searchParams.set('origin', reqOrigin);
        }
        finalUrl = u.toString();
      } catch {
        // En caso de error al instanciar URL se mantiene safeUrl
      }
    }

    if (req.headers.accept?.includes('application/json')) {
      return res.json({
        id: video.id,
        playbackUrl: finalUrl,
        mimeType: video.mimeType,
        source: video.source,
      });
    }

    res.setHeader('Cache-Control', 'private, max-age=3600');
    return res.redirect(finalUrl);
  }),
);

// Protected video stream delivery: serves native media chunks directly from storage via HTTP 206
app.all(
  '/api/content/videos/:videoId/stream',
  asyncRoute(async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD');
      return sendApiError(res, req, 405, 'METHOD_NOT_ALLOWED', 'Método no permitido.');
    }

    const { status, error, video } = await getVideoForAccess(req.user, req.params.videoId);
    if (status !== 200 || !video) {
      return res.status(status).json({ error });
    }

    let fileId = video.driveFileId?.trim();
    if (!fileId) {
      const targetUrl = video.embedUrl || video.previewUrl || '';
      const match = targetUrl.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([a-zA-Z0-9_-]+)/i);
      if (match) fileId = match[1];
    }

    if (!fileId) {
      const targetUrl = video.embedUrl || video.previewUrl;
      if (!targetUrl) return sendApiError(res, req, 404, 'VIDEO_NOT_FOUND', 'URL del video no disponible.');
      return res.redirect(targetUrl);
    }

    // Video completo en disco: se baja de Drive una vez y se reproduce desde
    // aquí mientras baja. Si el tramo pedido cae lejos de lo descargado (o la
    // caché no puede guardarlo), sigue hacia Drive como siempre.
    if (req.method === 'GET' && driveVideoCache.enabled) {
      // Precarga de la lección siguiente: se encola con baja prioridad y se
      // responde al momento, sin abrir ninguna descarga que compita con el
      // video que el alumno está viendo.
      if (req.headers['x-docentos-prefetch'] === '1') {
        driveVideoCache.prefetch(fileId);
        return res.status(204).end();
      }
      if (await driveVideoCache.serve(fileId, req.headers.range as string | undefined, res)) return;
    }

    const upstreamUrl = driveDownloadUrl(fileId);

    const forwardHeaders: Record<string, string> = {
      'User-Agent': (req.headers['user-agent'] as string) || 'DocentOS-MediaStreamer/1.0',
    };
    if (req.headers.range) {
      forwardHeaders['Range'] = req.headers.range as string;
    }

    const abortController = new AbortController();
    req.on('close', () => {
      abortController.abort();
    });

    let upstreamRes: globalThis.Response;
    try {
      upstreamRes = await fetch(upstreamUrl, {
        method: req.method,
        headers: forwardHeaders,
        signal: abortController.signal,
      });
    } catch (err: any) {
      if (abortController.signal.aborted) {
        return;
      }
      logger.warn('drive_stream.upstream_fetch_failed', { videoId: video.id, error: err?.message });
      return sendApiError(res, req, 502, 'VIDEO_ORIGIN_ERROR', 'No se pudo conectar con el origen de video.');
    }

    const contentType = upstreamRes.headers.get('content-type') || '';
    if (contentType.includes('text/html') || (!upstreamRes.ok && upstreamRes.status !== 206)) {
      logger.warn('drive_stream.upstream_invalid_content', {
        videoId: video.id,
        status: upstreamRes.status,
        contentType,
      });
      return res.status(502).json({
        error: 'El video no está disponible para reproducción directa desde el origen.',
      });
    }

    res.status(upstreamRes.status);
    res.setHeader('Accept-Ranges', upstreamRes.headers.get('accept-ranges') || 'bytes');
    res.setHeader('Content-Type', contentType || 'video/mp4');
    res.setHeader('Cache-Control', 'private, max-age=3600');

    const contentRange = upstreamRes.headers.get('content-range');
    if (contentRange) {
      res.setHeader('Content-Range', contentRange);
    }
    const contentLength = upstreamRes.headers.get('content-length');
    if (contentLength) {
      res.setHeader('Content-Length', contentLength);
    }

    if (req.method === 'HEAD' || !upstreamRes.body) {
      return res.end();
    }

    try {
      const nodeStream = Readable.fromWeb(upstreamRes.body as any);
      nodeStream.on('error', (err: any) => {
        logger.warn('drive_stream.pipe_error', { videoId: video.id, error: err?.message });
        res.destroy();
      });
      nodeStream.pipe(res);
    } catch (err: any) {
      logger.warn('drive_stream.stream_conversion_error', { videoId: video.id, error: err?.message });
      if (!res.headersSent) {
        res.status(502).json({ error: 'Error al transmitir el flujo de video.' });
      } else {
        res.destroy();
      }
    }
  }),
);

function driveDownloadUrl(fileId: string) {
  return `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`;
}

const driveFetcher: DriveFetcher = (fileId, range, signal) =>
  fetch(driveDownloadUrl(fileId), {
    headers: { ...(range ? { Range: range } : {}), 'User-Agent': 'DocentOS-MediaStreamer/1.0' },
    signal,
  });

const driveVideoCache = new DriveVideoCache({
  dir: process.env.DRIVE_VIDEO_CACHE_DIR || defaultVideoCacheDir(os.tmpdir()),
  maxBytes: config.DRIVE_STREAM_CACHE_MB * 1024 * 1024,
  // Un video que ocupe más de la mitad de la caché no se guarda: echaría a todos los demás.
  maxFileBytes: Math.floor((config.DRIVE_STREAM_CACHE_MB * 1024 * 1024) / 2),
  fetcher: driveFetcher,
  onError: (fileId, error: any) => logger.warn('drive_stream.cache_failed', { fileId, error: error?.message }),
});

app.get(
  '/api/content/resources/:resourceId',
  asyncRoute(async (req, res) => {
    const resource = await prisma.courseResource.findUnique({
      where: { id: req.params.resourceId },
    });
    if (!resource) return sendApiError(res, req, 404, 'RESOURCE_NOT_FOUND', 'Recurso no encontrado.');

    const hasAccess = await userHasResourceAccess(req.user, resource.id);
    if (!hasAccess) {
      return sendApiError(res, req, 403, 'RESOURCE_ACCESS_DENIED', 'No tienes autorización para acceder a este recurso.');
    }

    const safeUrl = safeExternalUrl(resource.privateUrl, config.DOCENTOS_ENV === 'development');
    if (!safeUrl) return sendApiError(res, req, 400, 'UNSAFE_RESOURCE_URL', 'URL privada del recurso no segura.');

    if (req.headers.accept?.includes('application/json')) {
      return res.json({
        id: resource.id,
        downloadUrl: safeUrl,
        title: resource.title,
        kind: resource.kind,
        mimeType: resource.mimeType,
      });
    }

    return res.redirect(safeUrl);
  }),
);

// Payments & Checkout
app.post(
  '/api/payments/checkout',
  requireAuthenticated,
  securityLimits.checkout,
  asyncRoute(async (req, res) => {
    const courseId = req.body.courseId || 'course-giantucchi-mastery';
    // La URL de vuelta de Stripe sale de la configuración, no de la cabecera Host,
    // que controla el cliente.
    const originUrl = config.APP_URL.replace(/\/$/, '');

    try {
      const result = await createCheckoutSession({
        userId: req.user!.id,
        courseId,
        userEmail: req.user!.email,
        returnBaseUrl: originUrl,
      });
      res.json({ success: true, ...result });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'No se pudo generar la sesión de pago.' });
    }
  }),
);

app.post(
  '/api/payments/webhook',
  asyncRoute(async (req, res) => {
    const signature = req.headers['stripe-signature'] as string | undefined;
    const rawBody = (req as any).rawBody || req.body;

    try {
      const result = await handleStripeWebhook(rawBody, signature);
      res.json(result);
    } catch (err: any) {
      console.error('[Webhook Error]:', err);
      res.status(400).json({ error: err.message || 'Error procesando webhook.' });
    }
  }),
);

app.get(
  '/api/payments/:paymentId/status',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const status = await getPaymentStatus({
      paymentId: req.params.paymentId,
      userId: req.user!.role === 'ADMIN' ? undefined : req.user!.id,
    });
    if (!status) return res.status(404).json({ error: 'Registro de pago no encontrado.' });
    res.json(status);
  }),
);

app.post(
  '/api/payments/dev-simulate',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    if (config.DOCENTOS_ENV === 'production') {
      return res.status(404).json({ error: 'Recurso no disponible.' });
    }
    const paymentId = String(req.body.paymentId || '');
    if (!paymentId) return res.status(400).json({ error: 'paymentId es requerido.' });
    try {
      const result = await simulateDevPaymentSuccess(paymentId, req.user!.id);
      res.json(result);
    } catch (err: any) {
      res.status(403).json({ error: err.message || 'No se pudo simular el pago.' });
    }
  }),
);

/**
 * Alta de alumno y matricula desde la API de pagos (servidor a servidor).
 * Sin INTEGRATION_API_TOKEN configurado responde 404, como si no existiera.
 * Detalle de las reglas en server/integrationEnrollment.ts.
 */
app.post(
  '/api/integrations/enrollments',
  asyncRoute(async (req, res) => {
    if (!config.INTEGRATION_API_TOKEN) return res.status(404).json({ error: 'Recurso no encontrado.' });
    if (!isIntegrationAuthorized(req.get('authorization'))) {
      return res.status(401).json({ error: 'No autorizado.' });
    }
    const parsed = integrationEnrollmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación de entrada',
        details: parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
      });
    }
    try {
      const result = await enrollFromIntegration(parsed.data);
      res.json({ success: true, ...result });
    } catch (error) {
      if (error instanceof IntegrationError) return res.status(error.status).json({ error: error.message });
      throw error;
    }
  }),
);

/**
 * Revocación de acceso por vencimiento de vigencia — llamado desde n8n.
 * Protegido con el mismo INTEGRATION_API_TOKEN que el endpoint de matrícula.
 * Sin token configurado responde 404 como si la ruta no existiera.
 *
 * Body: { userEmail: string, reason?: string, degradeVip?: boolean }
 * Responde: { success, userId, userEmail, enrollmentsExpired, vipDegraded, newRole }
 */
app.post(
  '/api/integrations/access/revoke',
  asyncRoute(async (req, res) => {
    if (!config.INTEGRATION_API_TOKEN) return res.status(404).json({ error: 'Recurso no encontrado.' });
    if (!isIntegrationAuthorized(req.get('authorization'))) {
      return res.status(401).json({ error: 'No autorizado.' });
    }

    const { userEmail, reason = 'CONTRACT_EXPIRED', degradeVip = false } = req.body || {};
    if (!userEmail || typeof userEmail !== 'string') {
      return res.status(400).json({ error: 'El campo userEmail es obligatorio.' });
    }

    const user = await prisma.user.findUnique({
      where: { email: userEmail.toLowerCase().trim() },
      select: { id: true, email: true, name: true, role: true },
    });

    if (!user) {
      return res.status(404).json({ error: `Usuario no encontrado: ${userEmail}` });
    }

    const now = new Date();

    // Marcar todas las matrículas ACTIVE del usuario como EXPIRED
    const expiredResult = await prisma.courseEnrollment.updateMany({
      where: {
        userId: user.id,
        status: 'ACTIVE',
      },
      data: {
        status: 'EXPIRED',
        accessExpiresAt: now,
      },
    });

    // Si el usuario tiene rol VIP y se solicita degradar, bajar a PUBLIC_USER
    let vipDegraded = false;
    let newRole: string = user.role;
    if (degradeVip && user.role === 'VIP') {
      await prisma.user.update({
        where: { id: user.id },
        data: { role: 'PUBLIC_USER' },
      });
      vipDegraded = true;
      newRole = 'PUBLIC_USER';
    }

    // Registro en auditoría
    await prisma.auditLog.create({
      data: {
        actorUserId: null,
        action: 'integration.access_revoked',
        targetType: 'User',
        targetId: user.id,
        metadataJson: JSON.stringify({
          reason,
          enrollmentsExpired: expiredResult.count,
          vipDegraded,
          revokedAt: now.toISOString(),
        }),
      },
    });

    return res.json({
      success: true,
      userId: user.id,
      userEmail: user.email,
      enrollmentsExpired: expiredResult.count,
      vipDegraded,
      newRole,
    });
  }),
);


app.post(
  '/api/vip/activate',
  requireAuthenticated,
  (_req, res) =>
    res.status(501).json({
      error: 'La activación VIP directa está deshabilitada. Los pases VIP se gestionan mediante pago verificado o asignación administrativa.',
    }),
);

// Google Drive integration
app.get(
  '/api/drive/videos',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    let videos;
    try {
      videos = await searchDriveVideos(req.query.q as string, req.query.folderId as string);
    } catch (error) {
      if (error instanceof DriveQueryError) return res.status(400).json({ error: error.message });
      throw error;
    }
    // Sin credenciales el buscador devuelve un catalogo de demostracion con
    // identificadores ficticios: enlazarlos deja el reproductor vacio, asi que
    // la interfaz necesita poder advertirlo.
    const configured = isDriveConfigured();
    res.json({
      success: true,
      count: videos.length,
      videos,
      configured,
      isDemo: !configured,
    });
  }),
);

app.get(
  '/api/drive/file/:fileId',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const fileInfo = await getDriveFileInfo(req.params.fileId);
    res.json({ success: true, file: fileInfo });
  }),
);

/**
 * Traduce el fallo del lector a un codigo HTTP. Cada motivo tiene una salida
 * distinta para el administrador, asi que no se colapsan todos en un 400.
 */
const DRIVE_ERROR_STATUS: Record<DriveFolderError['code'], number> = {
  invalid_link: 400,
  not_public: 403,
  not_found: 404,
  format_changed: 502,
  upstream: 502,
  timeout: 504,
};

app.post(
  '/api/admin/drive/scan',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    if (!config.DRIVE_IMPORT_ENABLED) {
      return res.status(503).json({
        error: 'La importación desde Google Drive está desactivada en esta instancia (DRIVE_IMPORT_ENABLED).',
      });
    }

    const input = String(req.body.url ?? req.body.folderUrl ?? '').trim();
    if (!input) {
      return res.status(400).json({ error: 'Pega el enlace de la carpeta de Google Drive.' });
    }

    const folderId = parseDriveFolderId(input);
    if (!folderId) {
      return res.status(400).json({
        error: looksLikeDriveFileLink(input)
          ? 'Ese es el enlace de un archivo suelto, no de una carpeta. Abre la carpeta que contiene el curso y copia su enlace.'
          : 'No se reconoce el enlace. Debe ser una carpeta de Google Drive, por ejemplo https://drive.google.com/drive/folders/ABC123...',
      });
    }

    const startedAt = Date.now();
    try {
      const result = await walkDriveFolder(folderId, {
        maxDepth: config.DRIVE_IMPORT_MAX_DEPTH,
        maxNodes: config.DRIVE_IMPORT_MAX_NODES,
        concurrency: config.DRIVE_IMPORT_CONCURRENCY,
        timeoutMs: config.DRIVE_IMPORT_TIMEOUT_MS,
      });

      const incomplete =
        result.limits.depthReached || result.limits.nodeLimitReached || result.limits.timedOut;

      res.json({
        success: true,
        folderId,
        strategy: result.strategy,
        tree: result.tree,
        stats: {
          foldersScanned: result.scannedFolders,
          foldersInTree: countTreeFolders(result.tree),
          filesFound: countTreeFiles(result.tree),
          elapsedMs: Date.now() - startedAt,
        },
        limits: result.limits,
        incomplete,
      });
    } catch (error) {
      if (error instanceof DriveFolderError) {
        return res.status(DRIVE_ERROR_STATUS[error.code]).json({ error: error.message, code: error.code });
      }
      throw error;
    }
  }),
);

/**
 * Lee la carpeta y devuelve el plan de curso propuesto.
 *
 * Es deliberadamente de solo lectura: no crea nada. El administrador revisa el
 * plan, ajusta lo que quiera y solo entonces confirma. Importar de una sola
 * pasada sobre una carpeta ajena produce cursos basura dificiles de deshacer.
 */
app.post(
  '/api/admin/drive/import/preview',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    if (!config.DRIVE_IMPORT_ENABLED) {
      return res.status(503).json({
        error: 'La importación desde Google Drive está desactivada en esta instancia (DRIVE_IMPORT_ENABLED).',
      });
    }

    const input = String(req.body.url ?? req.body.folderUrl ?? '').trim();
    if (!input) {
      return res.status(400).json({ error: 'Pega el enlace de la carpeta de Google Drive.' });
    }

    const folderId = parseDriveFolderId(input);
    if (!folderId) {
      return res.status(400).json({
        error: looksLikeDriveFileLink(input)
          ? 'Ese es el enlace de un archivo suelto, no de una carpeta. Abre la carpeta que contiene el curso y copia su enlace.'
          : 'No se reconoce el enlace. Debe ser una carpeta de Google Drive, por ejemplo https://drive.google.com/drive/folders/ABC123...',
      });
    }

    const startedAt = Date.now();
    try {
      const walk = await walkDriveFolder(folderId, {
        maxDepth: config.DRIVE_IMPORT_MAX_DEPTH,
        maxNodes: config.DRIVE_IMPORT_MAX_NODES,
        concurrency: config.DRIVE_IMPORT_CONCURRENCY,
        timeoutMs: config.DRIVE_IMPORT_TIMEOUT_MS,
      });

      const plan = buildImportPlan({
        tree: walk.tree,
        sourceUrl: input,
        sourceFolderId: folderId,
        strategy: walk.strategy,
        foldersScanned: walk.scannedFolders,
        filesFound: walk.filesFound,
        limits: walk.limits,
      });

      // Si esta carpeta ya se importo, la interfaz debe decirlo antes de que
      // el administrador confirme, no despues con un 409 en la cara.
      const existing = await prisma.course.findFirst({
        where: { driveFolderId: folderId },
        select: { id: true, title: true, createdAt: true },
        orderBy: { createdAt: 'asc' },
      });

      res.json({
        success: true,
        plan,
        existingCourse: existing,
        aiAvailable: config.AI_PROVIDER !== 'none',
        aiProvider: config.AI_PROVIDER,
        elapsedMs: Date.now() - startedAt,
      });
    } catch (error) {
      if (error instanceof DriveFolderError) {
        return res.status(DRIVE_ERROR_STATUS[error.code]).json({ error: error.message, code: error.code });
      }
      throw error;
    }
  }),
);

/**
 * Crea el curso a partir de un plan revisado.
 *
 * El plan llega editado desde el navegador, asi que se revalida entero antes de
 * tocar la base de datos: los identificadores de Drive se comprueban y las URLs
 * se reconstruyen aqui (nunca se guardan las del cuerpo de la peticion).
 *
 * Reimportar la misma carpeta no duplica nada: si ya existe un curso con ese
 * `driveFolderId` se avisa con un 409 y, cuando el administrador confirma
 * `onDuplicate: 'append'`, solo se anade lo que falte.
 */
app.post(
  '/api/admin/drive/import/apply',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    if (!config.DRIVE_IMPORT_ENABLED) {
      return res.status(503).json({
        error: 'La importación desde Google Drive está desactivada en esta instancia (DRIVE_IMPORT_ENABLED).',
      });
    }

    let plan: SanitizedPlan;
    try {
      plan = sanitizeImportPlan(req.body.plan);
    } catch (error) {
      if (error instanceof ImportPlanError) {
        return res.status(400).json({ error: error.message, code: error.code });
      }
      throw error;
    }

    const onDuplicate = String(req.body.onDuplicate ?? '');
    const requestedCourseId = String(req.body.courseId ?? '').trim();
    const withContent = {
      modules: { include: { videos: { select: { driveFileId: true, order: true } } } },
      resources: { select: { externalFileId: true, order: true, moduleId: true } },
    } as const;

    let target = requestedCourseId
      ? await prisma.course.findUnique({ where: { id: requestedCourseId }, include: withContent })
      : await prisma.course.findFirst({
        where: { driveFolderId: plan.sourceFolderId },
        include: withContent,
        orderBy: { createdAt: 'asc' },
      });

    if (requestedCourseId && !target) {
      return res.status(404).json({ error: 'El curso al que querías añadir el contenido ya no existe.' });
    }

    // Reimportacion no confirmada: se para y se pregunta en vez de crear un
    // curso gemelo que despues hay que localizar y borrar a mano.
    if (!requestedCourseId && target && onDuplicate !== 'append' && onDuplicate !== 'create') {
      return res.status(409).json({
        code: 'duplicate',
        error: `Esta carpeta de Drive ya se importó como "${target.title}".`,
        course: { id: target.id, title: target.title, modules: target.modules.length },
      });
    }
    if (!requestedCourseId && target && onDuplicate === 'create') target = null;

    const appending = target !== null;
    // Lo que ya esta importado no se vuelve a crear: el reparto se hace por
    // identificador de Drive, no por titulo, porque el titulo se puede editar.
    const knownFileIds = new Set<string>();
    if (target) {
      for (const moduleEntry of target.modules) {
        for (const video of moduleEntry.videos) knownFileIds.add(video.driveFileId);
      }
      for (const resource of target.resources) {
        if (resource.externalFileId) knownFileIds.add(resource.externalFileId);
      }
    }

    const published = Boolean(req.body.published);
    const created = { modules: 0, lessons: 0, resources: 0 };
    const skipped = { lessons: 0, resources: 0 };

    const resolvedTitle = String(req.body.title || plan.title).trim().slice(0, 200);
    const resolvedDescription = String(req.body.description || plan.description).trim().slice(0, 2_000);
    const resolvedCategory = String(req.body.category || plan.category).trim().slice(0, 80);
    let resolvedDriveCoverImage = String(req.body.coverImage || '').trim();
    if (!target && isGenericCoverImage(resolvedDriveCoverImage)) {
      resolvedDriveCoverImage = await generateCourseCoverWithAi({
        title: resolvedTitle,
        category: resolvedCategory,
        description: resolvedDescription,
      });
    }

    const courseId = await prisma.$transaction(
      async (tx) => {
        let id: string;
        let moduleOrder: number;
        const modulesByTitle = new Map<string, { id: string; videoOrder: number; resourceOrder: number }>();

        if (target) {
          id = target.id;
          moduleOrder = target.modules.reduce((max, entry) => Math.max(max, entry.order), 0);
          for (const moduleEntry of target.modules) {
            modulesByTitle.set(moduleEntry.title.trim().toLocaleLowerCase(), {
              id: moduleEntry.id,
              videoOrder: moduleEntry.videos.reduce((max, video) => Math.max(max, video.order), 0),
              resourceOrder: target.resources
                .filter((resource) => resource.moduleId === moduleEntry.id)
                .reduce((max, resource) => Math.max(max, resource.order), 0),
            });
          }
          // La carpeta de origen queda anotada tambien cuando el curso se creo a
          // mano y ahora recibe contenido importado.
          if (!target.driveFolderId) {
            await tx.course.update({
              where: { id },
              data: { driveFolderId: plan.sourceFolderId },
            });
          }
        } else {
          const course = await tx.course.create({
            data: {
              title: resolvedTitle,
              description: resolvedDescription,
              price: Math.max(0, Number(req.body.price) || 0),
              currency: String(req.body.currency || 'USD').toUpperCase().slice(0, 8),
              published,
              publishedAt: published ? new Date() : null,
              coverImage: resolvedDriveCoverImage,
              category: resolvedCategory,
              isDemo: false,
              driveFolderId: plan.sourceFolderId,
            },
          });
          id = course.id;
          moduleOrder = 0;
        }

        for (const plannedModule of plan.modules) {
          const lessons = plannedModule.lessons.filter((lesson) => !knownFileIds.has(lesson.driveFileId));
          const resources = plannedModule.resources.filter(
            (resource) => !knownFileIds.has(resource.driveFileId),
          );
          skipped.lessons += plannedModule.lessons.length - lessons.length;
          skipped.resources += plannedModule.resources.length - resources.length;
          if (lessons.length === 0 && resources.length === 0) continue;

          const key = plannedModule.title.trim().toLocaleLowerCase();
          let slot = modulesByTitle.get(key);
          if (!slot) {
            const moduleRecord = await tx.module.create({
              data: { courseId: id, title: plannedModule.title, order: ++moduleOrder },
            });
            slot = { id: moduleRecord.id, videoOrder: 0, resourceOrder: 0 };
            modulesByTitle.set(key, slot);
            created.modules++;
          }

          if (lessons.length > 0) {
            await tx.videoDriveLink.createMany({
              data: lessons.map((lesson, index) => ({
                moduleId: slot!.id,
                driveFileId: lesson.driveFileId,
                title: lesson.title,
                duration: lesson.duration,
                mimeType: lesson.mimeType,
                embedUrl: lesson.embedUrl,
                source: 'GOOGLE_DRIVE' as const,
                order: slot!.videoOrder + index + 1,
              })),
            });
            slot.videoOrder += lessons.length;
            created.lessons += lessons.length;
          }

          if (resources.length > 0) {
            // Lección de cada recurso (mismo nombre base en Drive): se resuelve
            // contra la base porque `createMany` no devuelve los ids creados.
            const lessonDriveIds = [...new Set(resources.map((r) => r.lessonDriveFileId).filter((v): v is string => Boolean(v)))];
            const lessonRows = lessonDriveIds.length
              ? await tx.videoDriveLink.findMany({
                  where: { moduleId: slot.id, driveFileId: { in: lessonDriveIds } },
                  select: { id: true, driveFileId: true },
                })
              : [];
            const lessonIdByDrive = new Map(lessonRows.map((row) => [row.driveFileId, row.id]));
            await tx.courseResource.createMany({
              data: resources.map((resource, index) => ({
                courseId: id,
                moduleId: slot!.id,
                videoId: resource.lessonDriveFileId ? lessonIdByDrive.get(resource.lessonDriveFileId) ?? null : null,
                title: resource.title,
                description: resource.isSubtitle ? 'Subtítulos de la lección.' : null,
                kind: 'FILE' as const,
                source: 'GOOGLE_DRIVE' as const,
                externalFileId: resource.driveFileId,
                privateUrl: resource.downloadUrl,
                mimeType: resource.mimeType,
                sizeBytes: resource.sizeBytes === null ? null : BigInt(resource.sizeBytes),
                order: slot!.resourceOrder + index + 1,
              })),
            });
            slot.resourceOrder += resources.length;
            created.resources += resources.length;
          }

          for (const lesson of lessons) knownFileIds.add(lesson.driveFileId);
          for (const resource of resources) knownFileIds.add(resource.driveFileId);
        }

        return id;
      },
      // Un curso de doscientos archivos no cabe en los cinco segundos que
      // Prisma da por defecto, y a medias no sirve de nada.
      { timeout: 120_000, maxWait: 20_000 },
    );

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: { modules: { include: { videos: true }, orderBy: { order: 'asc' } } },
    });

    await recordAuditEvent(req, {
      action: appending ? 'course.import.drive.append' : 'course.import.drive',
      targetType: 'Course',
      targetId: courseId,
      metadata: {
        driveFolderId: plan.sourceFolderId,
        title: plan.title,
        created,
        skipped,
      },
    });

    res.json({
      success: true,
      mode: appending ? 'append' : 'create',
      courseId,
      course: course ? serializeCourseForAdmin(course) : null,
      created,
      skipped,
    });
  }),
);

/**
 * Pule el plan con IA, sin tocar la base de datos.
 *
 * Es un paso intermedio y opcional entre `preview` y `apply`: devuelve otro
 * plan para que el administrador lo revise. Si la IA no esta configurada, falla
 * o propone algo que no cuadra, se devuelve el plan tal cual con el motivo en
 * `reason` y `organized: false`; nunca es un error para quien importa.
 */
app.post(
  '/api/admin/drive/import/organize',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    if (!config.DRIVE_IMPORT_ENABLED) {
      return res.status(503).json({
        error: 'La importación desde Google Drive está desactivada en esta instancia (DRIVE_IMPORT_ENABLED).',
      });
    }
    if (config.AI_PROVIDER === 'none') {
      return res.status(503).json({
        code: 'ai_disabled',
        error:
          'No hay proveedor de IA configurado. Añade OPENAI_API_KEY o DEEPSEEK_API_KEY para organizar el curso automáticamente; la importación funciona igual sin ello.',
      });
    }

    // El plan se revalida antes de gastar una llamada al modelo: si trae basura,
    // el problema esta en el navegador y no en la IA.
    try {
      sanitizeImportPlan(req.body.plan);
    } catch (error) {
      if (error instanceof ImportPlanError) {
        return res.status(400).json({ error: error.message, code: error.code });
      }
      throw error;
    }

    const outcome = await organizeImportPlan(req.body.plan as ImportPlan);

    res.json({
      success: true,
      organized: outcome.organized,
      plan: outcome.plan,
      provider: outcome.provider ?? config.AI_PROVIDER,
      model: outcome.model,
      elapsedMs: outcome.elapsedMs,
      reason: outcome.reason,
    });
  }),
);

/** Estado de la integracion, para que la interfaz sepa que puede ofrecer. */
app.get(
  '/api/admin/drive/status',
  requireRole(['ADMIN']),
  asyncRoute(async (_req, res) => {
    res.json({
      success: true,
      importEnabled: config.DRIVE_IMPORT_ENABLED,
      strategy: resolveWalkStrategy(),
      driveConfigured: isDriveConfigured(),
      aiProvider: config.AI_PROVIDER,
      limits: {
        maxDepth: config.DRIVE_IMPORT_MAX_DEPTH,
        maxNodes: config.DRIVE_IMPORT_MAX_NODES,
        timeoutMs: config.DRIVE_IMPORT_TIMEOUT_MS,
      },
    });
  }),
);

// Mentorship comments
app.get(
  '/api/videos/:videoId/comments',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    if (!(await userHasVideoAccess(req.user, req.params.videoId))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }
    const comments = await prisma.mentorshipComment.findMany({
      where: { videoId: req.params.videoId, parentId: null },
      include: {
        user: true,
        replies: { include: { user: true }, orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ comments: comments.map(toApiComment) });
  }),
);

app.post(
  '/api/videos/:videoId/comments',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    if (!(await userHasVideoAccess(req.user, req.params.videoId))) {
      return sendApiError(res, req, 403, 'CONTENT_ACCESS_DENIED', 'No tienes acceso a este contenido.');
    }
    const content = String(req.body.content || '').trim();
    if (!content) return sendApiError(res, req, 400, 'FIELD_REQUIRED', 'El contenido del comentario es obligatorio');

    const comment = await prisma.mentorshipComment.create({
      data: {
        videoId: req.params.videoId,
        userId: req.user!.id,
        content,
        isMentorResponse: ['ADMIN', 'MENTOR'].includes(req.user!.role),
      },
      include: { user: true, replies: { include: { user: true } } },
    });
    res.json({ success: true, comment: toApiComment(comment) });

    // Aviso a los mentores del curso y a los administradores. No bloquea ni
    // rompe la respuesta: la pregunta ya quedó guardada.
    if (!comment.isMentorResponse) {
      const author = req.user!;
      fireAndForget('new_question', () =>
        notifyNewQuestion({ id: comment.id, videoId: comment.videoId, content: comment.content, author }),
      );
    }
  }),
);

app.post(
  '/api/comments/:commentId/reply',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const content = String(req.body.content || '').trim();
    if (!content) return sendApiError(res, req, 400, 'FIELD_REQUIRED', 'El contenido de la respuesta es obligatorio');

    const parent = await prisma.mentorshipComment.findUnique({ where: { id: req.params.commentId } });
    if (!parent) return sendApiError(res, req, 404, 'PARENT_COMMENT_NOT_FOUND', 'Comentario original no encontrado');
    if (!(await userHasVideoAccess(req.user, parent.videoId))) {
      return sendApiError(res, req, 403, 'CONTENT_ACCESS_DENIED', 'No tienes acceso a este contenido.');
    }

    const isMentor = ['ADMIN', 'MENTOR'].includes(req.user!.role);
    const reply = await prisma.mentorshipComment.create({
      data: {
        videoId: parent.videoId,
        userId: req.user!.id,
        parentId: parent.id,
        content,
        isMentorResponse: isMentor,
        isResolved: isMentor,
        likes: isMentor ? 1 : 0,
      },
      include: { user: true, replies: { include: { user: true } } },
    });
    if (isMentor) {
      await prisma.mentorshipComment.update({ where: { id: parent.id }, data: { isResolved: true } });
    }
    res.json({ success: true, reply: toApiComment(reply) });

    // Aviso al alumno que hizo la pregunta. No bloquea ni rompe la respuesta.
    if (isMentor) {
      const mentor = req.user!;
      fireAndForget('question_answered', () =>
        notifyQuestionAnswered({ question: parent, reply, mentor }),
      );
    }
  }),
);

app.post(
  '/api/comments/:commentId/like',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const existing = await prisma.mentorshipComment.findUnique({ where: { id: req.params.commentId } });
    if (!existing) return sendApiError(res, req, 404, 'COMMENT_NOT_FOUND', 'Comentario no encontrado');
    if (!(await userHasVideoAccess(req.user, existing.videoId))) {
      return sendApiError(res, req, 403, 'CONTENT_ACCESS_DENIED', 'No tienes acceso a este contenido.');
    }
    const comment = await prisma.mentorshipComment.update({
      where: { id: existing.id },
      data: { likes: { increment: 1 } },
    });
    res.json({ success: true, likes: comment.likes });
  }),
);

// Progress, tracking and certificates
app.get(
  '/api/progress',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const [progress, certificates] = await Promise.all([
      prisma.userProgress.findMany({ where: { userId: req.user!.id, completed: true } }),
      prisma.certificate.findMany({
        where: { userId: req.user!.id },
        select: {
          id: true,
          verificationCode: true,
          courseId: true,
          courseTitle: true,
          completionPercent: true,
          issuedAt: true,
          revokedAt: true,
        },
      }),
    ]);
    const completedVideos = Object.fromEntries(progress.map((item) => [item.videoId, true]));

    // El curso que el alumno estaba estudiando. Sin este dato la aplicacion
    // abre siempre por el primero del catalogo, que en cuanto hay mas de un
    // curso deja de ser el que le interesa. Se deduce de la ultima leccion
    // marcada, que es la unica huella de estudio que ya se guarda.
    const lastCompleted = await prisma.userProgress.findFirst({
      where: { userId: req.user!.id, completed: true },
      orderBy: { completedAt: 'desc' },
      select: { video: { select: { module: { select: { courseId: true } } } } },
    });

    res.json({
      success: true,
      completedVideos,
      lastCourseId: lastCompleted?.video.module.courseId || null,
      certificates: certificates.map((c) => ({
        ...c,
        issuedAt: c.issuedAt.toISOString(),
        revokedAt: c.revokedAt?.toISOString() || null,
      })),
    });
  }),
);

app.post(
  '/api/progress',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const { videoId, completed } = req.body;
    if (!videoId) return res.status(400).json({ error: 'videoId es requerido' });
    if (!(await userHasVideoAccess(req.user, videoId))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }

    // El progreso de una lección solo avanza: una completada no se desmarca ni se
    // reescribe, para nadie (administración incluida). Los borrados de contenido
    // (curso, módulo o video) son otra operación y limpian el progreso por su cuenta.
    if (completed === false) {
      return res.status(403).json({
        error: 'Una lección completada no se puede desmarcar.',
        code: 'PROGRESS_LOCKED',
      });
    }

    const alreadyCompleted = await prisma.userProgress.findFirst({
      where: { userId: req.user!.id, videoId, completed: true },
      select: { id: true },
    });
    // Ya completada: no se vuelve a escribir (ni siquiera la fecha de completado).
    if (!alreadyCompleted) {
      // El servidor decide el 90%: completar una lección medida exige haberla visto.
      const watch = await getWatchStatus(req.user!.id, videoId);
      if (!watch.unlocked) {
        return res.status(409).json({
          error: 'Para completar esta clase debes ver al menos el 90% del video, sin adelantarlo.',
          code: 'WATCH_REQUIRED',
          watchedPercent: Math.floor(watch.fraction * 100),
        });
      }
      await prisma.userProgress.upsert({
        where: { userId_videoId: { userId: req.user!.id, videoId } },
        update: { completed: true, completedAt: new Date() },
        create: { userId: req.user!.id, videoId, completed: true },
      });
    }

    const video = await prisma.videoDriveLink.findUnique({
      where: { id: videoId },
      select: { module: { select: { courseId: true } } },
    });

    let progressReport = null;
    if (video) {
      progressReport = await calculateCourseProgress(req.user!.id, video.module.courseId);
    }

    res.json({
      success: true,
      videoId,
      completed: completed !== false,
      progress: progressReport,
      certificate: progressReport?.certificate || null,
    });
  }),
);

// Notificaciones en tiempo real (SSE) y bandeja de avisos.
app.get(
  '/api/notifications/stream',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const userId = req.user!.id;
    if (!notificationHub.canAccept(userId)) {
      return sendApiError(res, req, 429, 'LIVE_ALERTS_RATE_LIMITED', 'Tienes demasiadas pestañas abiertas con avisos en vivo.');
    }
    const { unreadCount } = await listNotifications(userId);

    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, no-transform');
    res.setHeader('Connection', 'keep-alive');
    // Nginx/Traefik: no acumular la respuesta.
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
    res.write('retry: 5000\n\n');
    res.write(formatSseEvent('ready', { unreadCount }));

    const sessionExpiresAt = req.authSession?.expiresAt ? new Date(req.authSession.expiresAt).getTime() : null;
    notificationHub.add(userId, res, req.authSession?.id || null);
    const heartbeat = setInterval(() => {
      // Una sesión vencida no sigue recibiendo avisos.
      if (sessionExpiresAt && Date.now() >= sessionExpiresAt) {
        res.end();
        return;
      }
      res.write(': ping\n\n');
    }, HEARTBEAT_MS);
    heartbeat.unref?.();

    const cleanup = () => {
      clearInterval(heartbeat);
      notificationHub.remove(userId, res);
    };
    req.on('close', cleanup);
    res.on('close', cleanup);
  }),
);

app.get(
  '/api/notifications',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    res.json({ success: true, ...(await listNotifications(req.user!.id)) });
  }),
);

app.post(
  '/api/notifications/read',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const updated = await markNotificationsRead(req.user!.id, req.body?.ids);
    const { unreadCount } = await listNotifications(req.user!.id);
    res.json({ success: true, updated, unreadCount });
  }),
);

// Seguimiento de reproducción: tramos vistos de verdad, para exigir el 90%.
app.get(
  '/api/progress/watch/:videoId',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const videoId = String(req.params.videoId || '');
    if (!(await userHasVideoAccess(req.user, videoId))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }
    res.json({ success: true, ...(await getWatchStatus(req.user!.id, videoId)) });
  }),
);

app.post(
  '/api/progress/watch',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const { videoId, ranges, duration } = req.body || {};
    if (!videoId || typeof videoId !== 'string') return res.status(400).json({ error: 'videoId es requerido' });
    if (!(await userHasVideoAccess(req.user, videoId))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }
    res.json({ success: true, ...(await recordWatchHeartbeat(req.user!, videoId, { ranges, duration })) });
  }),
);

// Public certificate verification endpoint (no auth required)
app.get(
  '/api/certificates/verify/:code',
  asyncRoute(async (req, res) => {
    const code = req.params.code.trim().toUpperCase();
    const certificate = await prisma.certificate.findUnique({
      where: { verificationCode: code },
      include: {
        course: { select: { id: true, title: true, coverImage: true } },
      },
    });

    if (!certificate) {
      return res.status(404).json({
        valid: false,
        error: 'Certificado no encontrado con el código proporcionado.',
      });
    }

    const isRevoked = Boolean(certificate.revokedAt);

    res.json({
      valid: !isRevoked,
      isRevoked,
      certificate: {
        verificationCode: certificate.verificationCode,
        recipientName: certificate.recipientName,
        courseTitle: certificate.courseTitle,
        completionPercent: certificate.completionPercent,
        issuedAt: certificate.issuedAt.toISOString(),
        revokedAt: certificate.revokedAt?.toISOString() || null,
        revocationReason: certificate.revocationReason || null,
      },
    });
  }),
);

// Student: get certificate for specific course
app.get(
  '/api/courses/:courseId/certificate',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const certificate = await prisma.certificate.findUnique({
      where: {
        userId_courseId: {
          userId: req.user!.id,
          courseId: req.params.courseId,
        },
      },
    });
    if (!certificate) {
      return sendApiError(res, req, 404, 'CERTIFICATE_NOT_ISSUED', 'Aún no se ha emitido un certificado para este curso.');
    }
    res.json({
      certificate: {
        id: certificate.id,
        verificationCode: certificate.verificationCode,
        recipientName: certificate.recipientName,
        courseTitle: certificate.courseTitle,
        completionPercent: certificate.completionPercent,
        issuedAt: certificate.issuedAt.toISOString(),
        revokedAt: certificate.revokedAt?.toISOString() || null,
      },
    });
  }),
);

// Admin: list all issued certificates
app.get(
  '/api/admin/certificates',
  requireRole(['ADMIN']),
  asyncRoute(async (_req, res) => {
    const certificates = await prisma.certificate.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, title: true } },
      },
      orderBy: { issuedAt: 'desc' },
    });
    res.json({
      certificates: certificates.map((c) => ({
        id: c.id,
        userId: c.userId,
        verificationCode: c.verificationCode,
        recipientName: c.recipientName,
        courseTitle: c.courseTitle,
        userName: c.user.name,
        userEmail: c.user.email,
        completionPercent: c.completionPercent,
        issuedAt: c.issuedAt.toISOString(),
        revokedAt: c.revokedAt?.toISOString() || null,
        revocationReason: c.revocationReason || null,
      })),
    });
  }),
);

// Admin: revoke certificate
app.put(
  '/api/admin/certificates/:id/revoke',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const reason = String(req.body.reason || 'Revocado por administración').trim();
    const certificate = await prisma.certificate.findUnique({
      where: { id: req.params.id },
    });
    if (!certificate) return sendApiError(res, req, 404, 'CERTIFICATE_NOT_FOUND', 'Certificado no encontrado.');

    const updated = await prisma.certificate.update({
      where: { id: certificate.id },
      data: {
        revokedAt: new Date(),
        revocationReason: reason,
      },
    });

    await recordAuditEvent(req, {
      action: 'certificate.revoke',
      targetType: 'Certificate',
      targetId: certificate.id,
      metadata: { verificationCode: certificate.verificationCode, reason },
    });

    res.json({ success: true, message: 'Certificado revocado exitosamente.', certificate: updated });
  }),
);

app.get(
  '/api/notes/:videoId',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    if (!(await userHasVideoAccess(req.user, req.params.videoId))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }
    const notes = await prisma.videoNote.findMany({
      where: { videoId: req.params.videoId, userId: req.user!.id },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      success: true,
      notes: notes.map((note) => ({
        id: note.id,
        videoId: note.videoId,
        userId: note.userId,
        userName: note.user.name,
        timestampSeconds: note.timestampSeconds,
        content: note.content,
        createdAt: note.createdAt.toISOString(),
      })),
    });
  }),
);

app.get(
  '/api/videos/:videoId/tutor/session',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const videoId = req.params.videoId;
    if (!(await userHasVideoAccess(req.user, videoId))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }
    const video = await prisma.videoDriveLink.findUnique({
      where: { id: videoId },
      select: {
        id: true,
        title: true,
        module: { select: { courseId: true } },
      },
    });
    if (!video) return res.status(404).json({ error: 'Lección no encontrada.' });
    if (!isTutorExperimentEnabledForUser(req.user, video.module.courseId)) {
      return res.status(403).json({ error: 'El Tutor IA experimental no está habilitado para esta cuenta.' });
    }
    const [notesCount, turnLogs, feedbackLog] = await Promise.all([
      prisma.videoNote.count({ where: { videoId, userId: req.user!.id } }),
      prisma.auditLog.findMany({
        where: {
          actorUserId: req.user!.id,
          action: 'tutor.chat.turn',
          targetType: 'Video',
          targetId: videoId,
        },
        orderBy: { createdAt: 'desc' },
        take: 24,
        select: { id: true, metadataJson: true, createdAt: true },
      }),
      prisma.auditLog.findFirst({
        where: {
          actorUserId: req.user!.id,
          action: 'tutor.feedback.submitted',
          targetType: 'Video',
          targetId: videoId,
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true, metadataJson: true, createdAt: true },
      }),
    ]);
    const turns: TutorChatTurn[] = [...turnLogs].reverse().flatMap((row) => {
      try {
        const meta = JSON.parse(row.metadataJson || '{}');
        if (!meta?.role || typeof meta?.text !== 'string') return [];
        return [{
          id: row.id,
          role: meta.role,
          mode: (meta.mode || 'chat') as TutorMode,
          text: meta.text,
          examples: Array.isArray(meta.examples) ? meta.examples : undefined,
          practiceQuestions: Array.isArray(meta.practiceQuestions) ? meta.practiceQuestions : undefined,
          notesInsights: typeof meta.notesInsights === 'string' ? meta.notesInsights : null,
          followUpTip: typeof meta.followUpTip === 'string' ? meta.followUpTip : null,
          provider: typeof meta.provider === 'string' ? meta.provider : undefined,
          model: typeof meta.model === 'string' ? meta.model : undefined,
          isRecovery: Boolean(meta.isRecovery),
          createdAt: row.createdAt.toISOString(),
        }];
      } catch {
        return [];
      }
    });
    let latestFeedback: TutorFeedbackRecord | null = null;
    if (feedbackLog) {
      try {
        const meta = JSON.parse(feedbackLog.metadataJson || '{}');
        if (typeof meta?.rating === 'number') {
          latestFeedback = {
            id: feedbackLog.id,
            rating: meta.rating,
            reason: typeof meta.reason === 'string' ? meta.reason : null,
            isCritical: Boolean(meta.isCritical),
            createdAt: feedbackLog.createdAt.toISOString(),
          };
        }
      } catch {
        latestFeedback = null;
      }
    }
    res.set('Cache-Control', 'no-store').json({
      success: true,
      videoTitle: video.title,
      notesCount,
      turns,
      latestFeedback,
    });
  }),
);

app.post(
  '/api/videos/:videoId/tutor/chat',
  requireAuthenticated,
  securityLimits.expensive,
  asyncRoute(async (req, res) => {
    const videoId = req.params.videoId;
    if (!(await userHasVideoAccess(req.user, videoId))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }
    const video = await prisma.videoDriveLink.findUnique({
      where: { id: videoId },
      select: {
        id: true,
        title: true,
        description: true,
        module: {
          select: {
            title: true,
            courseId: true,
            course: { select: { title: true } },
          },
        },
      },
    });
    if (!video) return res.status(404).json({ error: 'Lección no encontrada.' });
    if (!isTutorExperimentEnabledForUser(req.user, video.module.courseId)) {
      return res.status(403).json({ error: 'El Tutor IA experimental no está habilitado para esta cuenta.' });
    }
    const message = String(req.body?.message || '').trim().slice(0, 1200);
    if (!message) return res.status(400).json({ error: 'Escribe una pregunta o mensaje para tu tutor.' });
    const rawMode = String(req.body?.mode || 'chat');
    const allowedModes = ['chat', 'quiz_me', 'examples', 'review_notes'] as const;
    const mode: TutorMode = (allowedModes as readonly string[]).includes(rawMode) ? (rawMode as TutorMode) : 'chat';

    const [notes, historyLogs] = await Promise.all([
      prisma.videoNote.findMany({
        where: { videoId, userId: req.user!.id },
        orderBy: { timestampSeconds: 'asc' },
        take: 15,
        select: { content: true, timestampSeconds: true },
      }),
      prisma.auditLog.findMany({
        where: {
          actorUserId: req.user!.id,
          action: 'tutor.chat.turn',
          targetType: 'Video',
          targetId: videoId,
        },
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: { metadataJson: true },
      }),
    ]);

    const history = [...historyLogs].reverse().flatMap((row) => {
      try {
        const meta = JSON.parse(row.metadataJson || '{}');
        if (meta?.role && typeof meta?.text === 'string') {
          return [{ role: meta.role as 'student' | 'tutor', text: meta.text }];
        }
        return [];
      } catch {
        return [];
      }
    });

    const studentLog = await prisma.auditLog.create({
      data: {
        actorUserId: req.user!.id,
        action: 'tutor.chat.turn',
        targetType: 'Video',
        targetId: videoId,
        metadataJson: JSON.stringify({ role: 'student', mode, text: message }),
      },
    });

    const generated = await generateVideoTutorReply({
      courseTitle: video.module.course.title,
      moduleTitle: video.module.title,
      videoTitle: video.title,
      videoGuide: video.description || '',
      studentName: req.user!.name || req.user!.email,
      notes,
      history,
      userMessage: message,
      mode,
    });

    const tutorLog = await prisma.auditLog.create({
      data: {
        actorUserId: req.user!.id,
        action: 'tutor.chat.turn',
        targetType: 'Video',
        targetId: videoId,
        metadataJson: JSON.stringify({
          role: 'tutor',
          mode,
          text: generated.reply,
          examples: generated.examples,
          practiceQuestions: generated.practiceQuestions,
          notesInsights: generated.notesInsights,
          followUpTip: generated.followUpTip,
          provider: generated.provider,
          model: generated.model,
          isRecovery: false,
        }),
      },
    });

    const studentTurn: TutorChatTurn = {
      id: studentLog.id,
      role: 'student',
      mode,
      text: message,
      createdAt: studentLog.createdAt.toISOString(),
    };
    const turn: TutorChatTurn = {
      id: tutorLog.id,
      role: 'tutor',
      mode,
      text: generated.reply,
      examples: generated.examples,
      practiceQuestions: generated.practiceQuestions,
      notesInsights: generated.notesInsights,
      followUpTip: generated.followUpTip,
      provider: generated.provider,
      model: generated.model,
      isRecovery: false,
      createdAt: tutorLog.createdAt.toISOString(),
    };

    res.json({
      success: true,
      studentTurn,
      turn,
      notesCount: notes.length,
      provider: generated.provider,
      model: generated.model,
    });
  }),
);

app.post(
  '/api/videos/:videoId/tutor/feedback',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const videoId = req.params.videoId;
    if (!(await userHasVideoAccess(req.user, videoId))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }
    const video = await prisma.videoDriveLink.findUnique({
      where: { id: videoId },
      select: {
        id: true,
        title: true,
        description: true,
        module: {
          select: {
            title: true,
            courseId: true,
            course: { select: { title: true } },
          },
        },
      },
    });
    if (!video) return res.status(404).json({ error: 'Lección no encontrada.' });
    if (!isTutorExperimentEnabledForUser(req.user, video.module.courseId)) {
      return res.status(403).json({ error: 'El Tutor IA experimental no está habilitado para esta cuenta.' });
    }

    const check = validateTutorFeedbackInput(req.body?.rating, req.body?.reason);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const fbLog = await prisma.auditLog.create({
      data: {
        actorUserId: req.user!.id,
        action: 'tutor.feedback.submitted',
        targetType: 'Video',
        targetId: videoId,
        metadataJson: JSON.stringify({
          rating: check.rating,
          reason: check.reason,
          isCritical: check.isCritical,
          courseId: video.module.courseId,
          videoTitle: video.title,
        }),
      },
    });

    const feedback: TutorFeedbackRecord = {
      id: fbLog.id,
      rating: check.rating,
      reason: check.reason,
      isCritical: check.isCritical,
      createdAt: fbLog.createdAt.toISOString(),
    };

    let recoveryTurn: TutorChatTurn | null = null;
    if (check.isCritical) {
      await prisma.auditLog.create({
        data: {
          actorUserId: req.user!.id,
          action: 'tutor.feedback.critical',
          targetType: 'Video',
          targetId: videoId,
          metadataJson: JSON.stringify({
            studentEmail: req.user!.email,
            studentName: req.user!.name,
            courseId: video.module.courseId,
            videoTitle: video.title,
            rating: check.rating,
            reason: check.reason,
          }),
        },
      });

      const [notes, historyLogs] = await Promise.all([
        prisma.videoNote.findMany({
          where: { videoId, userId: req.user!.id },
          orderBy: { timestampSeconds: 'asc' },
          take: 15,
          select: { content: true, timestampSeconds: true },
        }),
        prisma.auditLog.findMany({
          where: {
            actorUserId: req.user!.id,
            action: 'tutor.chat.turn',
            targetType: 'Video',
            targetId: videoId,
          },
          orderBy: { createdAt: 'desc' },
          take: 6,
          select: { metadataJson: true },
        }),
      ]);
      const history = [...historyLogs].reverse().flatMap((row) => {
        try {
          const meta = JSON.parse(row.metadataJson || '{}');
          if (meta?.role && typeof meta?.text === 'string') {
            return [{ role: meta.role as 'student' | 'tutor', text: meta.text }];
          }
          return [];
        } catch {
          return [];
        }
      });

      const recovery = await generateVideoTutorReply({
        courseTitle: video.module.course.title,
        moduleTitle: video.module.title,
        videoTitle: video.title,
        videoGuide: video.description || '',
        studentName: req.user!.name || req.user!.email,
        notes,
        history,
        userMessage: `El alumno calificó la sesión con ${check.rating}/5 por el siguiente motivo: ${check.reason}`,
        mode: 'recovery',
        lowRatingReason: check.reason,
      });

      const recoveryLog = await prisma.auditLog.create({
        data: {
          actorUserId: req.user!.id,
          action: 'tutor.chat.turn',
          targetType: 'Video',
          targetId: videoId,
          metadataJson: JSON.stringify({
            role: 'tutor',
            mode: 'recovery',
            text: recovery.reply,
            examples: recovery.examples,
            practiceQuestions: recovery.practiceQuestions,
            notesInsights: recovery.notesInsights,
            followUpTip: recovery.followUpTip,
            provider: recovery.provider,
            model: recovery.model,
            isRecovery: true,
          }),
        },
      });

      recoveryTurn = {
        id: recoveryLog.id,
        role: 'tutor',
        mode: 'recovery',
        text: recovery.reply,
        examples: recovery.examples,
        practiceQuestions: recovery.practiceQuestions,
        notesInsights: recovery.notesInsights,
        followUpTip: recovery.followUpTip,
        provider: recovery.provider,
        model: recovery.model,
        isRecovery: true,
        createdAt: recoveryLog.createdAt.toISOString(),
      };
    }

    res.json({ success: true, feedback, recoveryTurn });
  }),
);

app.post(
  '/api/notes',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const { videoId, timestampSeconds, content } = req.body;
    if (!videoId || !String(content || '').trim()) {
      return res.status(400).json({ error: 'videoId y content son obligatorios' });
    }
    if (!(await userHasVideoAccess(req.user, videoId))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }
    const note = await prisma.videoNote.create({
      data: {
        videoId,
        userId: req.user!.id,
        timestampSeconds: Number(timestampSeconds) || 0,
        content: String(content).trim(),
      },
      include: { user: true },
    });
    res.json({
      success: true,
      note: {
        id: note.id,
        videoId: note.videoId,
        userId: note.userId,
        userName: note.user.name,
        timestampSeconds: note.timestampSeconds,
        content: note.content,
        createdAt: note.createdAt.toISOString(),
      },
    });
  }),
);

/**
 * Administradores activos distintos de `exceptoId`. Es la unica guarda que
 * queda sobre el rol ADMIN: se puede nombrar a cuantos haga falta y retirar el
 * rol a cualquiera, pero no dejar el panel sin nadie dentro.
 */
async function countOtherActiveAdmins(exceptoId: string): Promise<number> {
  return prisma.user.count({ where: { role: 'ADMIN', isActive: true, id: { not: exceptoId } } });
}

// Admin operations
app.put(
  '/api/admin/users/:userId/moderation',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const data: { strikes?: number; isActive?: boolean } = {};
    if (typeof req.body.strikes === 'number') {
      // Se puede quitar un strike puesto por error, pero nunca bajar de 0 ni pasar del máximo.
      if (!Number.isInteger(req.body.strikes) || req.body.strikes < 0 || req.body.strikes > MAX_USER_STRIKES) {
        return res.status(400).json({ error: 'Número de strikes no válido' });
      }
      data.strikes = req.body.strikes;
    }
    if (typeof req.body.isActive === 'boolean') data.isActive = req.body.isActive;
    const existing = await prisma.user.findUnique({ where: { id: req.params.userId } });
    if (!existing) return res.status(404).json({ error: 'Usuario no encontrado' });

    const strikes = data.strikes ?? existing.strikes;
    let isActive = data.isActive ?? existing.isActive;
    if (data.isActive === true && !existing.isActive && strikesSuspendAccount(strikes)) {
      return res.status(400).json({
        error: 'Con 5 strikes la cuenta no se puede reactivar. Quita antes un strike.',
      });
    }
    // Al llegar al máximo de strikes la cuenta se suspende sola.
    const autoSuspended = isActive && strikesSuspendAccount(strikes);
    if (autoSuspended) isActive = false;

    if (
      existing.role === 'ADMIN' &&
      existing.isActive &&
      !isActive &&
      (await countOtherActiveAdmins(existing.id)) === 0
    ) {
      return res.status(400).json({
        error: 'No se puede suspender al último administrador activo. Nombra antes a otro.',
      });
    }

    // Cada cambio queda registrado con quién lo hizo.
    const actor = { actorUserId: req.user!.id, actorName: req.user!.name || '', actorEmail: req.user!.email || '' };
    const events: { action: string; strikesBefore: number; strikesAfter: number }[] = [];
    if (strikes !== existing.strikes) {
      events.push({
        action: strikes > existing.strikes ? 'strike_added' : 'strike_removed',
        strikesBefore: existing.strikes,
        strikesAfter: strikes,
      });
    }
    if (isActive !== existing.isActive) {
      events.push({
        action: autoSuspended ? 'auto_suspended' : isActive ? 'reactivated' : 'suspended',
        strikesBefore: strikes,
        strikesAfter: strikes,
      });
    }

    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({ where: { id: existing.id }, data: { strikes, isActive } });
      if (events.length) {
        await tx.moderationEvent.createMany({
          data: events.map((event) => ({ userId: existing.id, ...actor, ...event })),
        });
      }
      return updated;
    });
    if (!isActive && existing.isActive) await revokeAllUserSessions(user.id);
    await recordAuditEvent(req, {
      action: 'user.moderation_updated',
      targetType: 'User',
      targetId: user.id,
      metadata: {
        previousStrikes: existing.strikes,
        strikes: user.strikes,
        previousIsActive: existing.isActive,
        isActive: user.isActive,
        autoSuspended,
      },
    });
    res.json({ success: true, autoSuspended, user: toRuntimeUser(user) });
  }),
);

// Historial de moderación de una persona: quién puso o quitó cada strike y cuándo.
app.get(
  '/api/admin/users/:userId/moderation-history',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const target = await prisma.user.findUnique({ where: { id: req.params.userId }, select: { id: true } });
    if (!target) return res.status(404).json({ error: 'Usuario no encontrado' });
    const events = await prisma.moderationEvent.findMany({
      where: { userId: target.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { actor: { select: { name: true, email: true } } },
    });
    res.json({
      events: events.map((event) => ({
        id: event.id,
        action: event.action,
        strikesBefore: event.strikesBefore,
        strikesAfter: event.strikesAfter,
        actorName: event.actor?.name || event.actorName,
        actorEmail: event.actor?.email || event.actorEmail,
        createdAt: event.createdAt.toISOString(),
      })),
    });
  }),
);

app.put(
  '/api/courses/:courseId/price',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const existing = await prisma.course.findUnique({ where: { id: req.params.courseId } });
    if (!existing) return res.status(404).json({ error: 'Curso no encontrado' });
    const course = await prisma.course.update({
      where: { id: existing.id },
      // Se acota igual que en los otros tres sitios que escriben un precio. Sin
      // el tope inferior, este endpoint —y solo este— aceptaba precios
      // negativos, que el muro de pago lee como "gratis".
      data: { price: Math.max(0, Number(req.body.price) || 0) },
    });
    res.json({ success: true, course });
  }),
);

// Single Sign-On (SSO) oficial con la base de datos de Giantucchi (sb.giantucchi.com)
app.post(
  '/api/auth/sso/giantucchi',
  asyncRoute(async (req, res) => {
    const parsed = ssoSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Parámetros inválidos para iniciar sesión con Giantucchi',
        details: parsed.error.issues.map((i) => i.message),
      });
    }

    const { email, password, accessToken } = parsed.data;
    const SUPABASE_URL = process.env.SUPABASE_URL || 'https://sb.giantucchi.com';
    // Las claves de sb.giantucchi.com NUNCA van en el código: solo por variables de entorno.
    const SUPABASE_ANON = process.env.SUPABASE_ANON_KEY || '';
    const SUPABASE_SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
    if (!SUPABASE_ANON || !SUPABASE_SERVICE) {
      console.error('SSO Giantucchi: faltan SUPABASE_ANON_KEY o SUPABASE_SERVICE_ROLE_KEY en el entorno.');
      return res.status(500).json({ error: 'El inicio de sesión con Giantucchi no está configurado en el servidor' });
    }

    let authUser: any = null;
    let tokenToUse = accessToken;

    // 1. Si se envía un token de acceso Supabase pre-existente, validarlo
    if (tokenToUse) {
      const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: {
          Authorization: `Bearer ${tokenToUse}`,
          apikey: SUPABASE_ANON,
        },
      });
      if (userRes.ok) {
        authUser = await userRes.json();
      }
    }

    // 2. Si se envían email y password, autenticar con Supabase Auth
    if (!authUser && email && password) {
      const loginRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON,
        },
        body: JSON.stringify({ email, password }),
      });
      if (loginRes.ok) {
        const loginData = await loginRes.json();
        tokenToUse = loginData.access_token;
        authUser = loginData.user;
      }
    }

    // Nunca permitir acceso sin autenticación verificada (token válido o email + contraseña válidos)
    if (!authUser || !authUser.email) {
      return res.status(401).json({
        error: 'Credenciales inválidas o usuario no registrado en Giantucchi',
      });
    }

    // 3. Resolución de Perfil en la Base de Datos de Giantucchi
    const targetEmail = authUser.email;

    let profileUrl = `${SUPABASE_URL}/rest/v1/profiles?email=eq.${encodeURIComponent(targetEmail)}&select=*`;
    if (authUser?.id) {
      profileUrl = `${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(authUser.id)}&select=*`;
    }

    const profileRes = await fetch(profileUrl, {
      headers: {
        Authorization: `Bearer ${SUPABASE_SERVICE}`,
        apikey: SUPABASE_SERVICE,
      },
    });

    let profileData: any = null;
    if (profileRes.ok) {
      const profiles = await profileRes.json();
      if (Array.isArray(profiles) && profiles.length > 0) {
        profileData = profiles[0];
      }
    }

    if (!authUser) {
      return res.status(401).json({
        error: 'Credenciales inválidas o usuario no registrado en Giantucchi',
      });
    }

    if (profileData && profileData.status === 'suspended') {
      return res.status(403).json({
        error: 'Tu cuenta corporativa de Giantucchi está suspendida. Contacta a gerencia@giantucchi.com',
      });
    }

    // 4. Mapeo de Roles automático para Docentos
    const mappedRole = mapGiantucchiRole(profileData || authUser);
    const resolvedEmail = (profileData?.email || authUser?.email || targetEmail).toLowerCase();
    const resolvedName = profileData?.full_name?.trim() || authUser?.user_metadata?.full_name || resolvedEmail.split('@')[0];
    const avatarUrl = profileData?.avatar_url || authUser?.user_metadata?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80';

    // 5. Persistencia y sincronización directa con PostgreSQL (Prisma)
    const user = await prisma.user.upsert({
      where: { email: resolvedEmail },
      update: {
        name: resolvedName,
        role: mappedRole,
        avatarUrl,
        isActive: true,
      },
      create: {
        email: resolvedEmail,
        name: resolvedName,
        role: mappedRole,
        avatarUrl,
        isActive: true,
      },
    });

    // 6. Creación de Sesión segura y Cookie HttpOnly
    await revokeRequestSession(req);
    const { token } = await createUserSession(user.id, req);
    setSessionCookie(res, token);

    await recordAuditEvent(req, {
      actorUserId: user.id,
      action: 'auth.sso_login_succeeded',
      targetType: 'User',
      targetId: user.id,
      metadata: {
        ssoProvider: 'sb.giantucchi.com',
        mappedRole: user.role,
        giantucchiRole: profileData?.role,
        giantucchiUserType: profileData?.user_type,
      },
    });

    // 7. Señal a Medusa OS / Gateway para trazabilidad
    await emitMedusaSignal(`user:${user.id}`, 'sso_login', 'docentos:lms', {
      email: resolvedEmail,
      role: mappedRole,
      giantucchi_role: profileData?.role,
      giantucchi_user_type: profileData?.user_type,
      sso_provider: 'sb.giantucchi.com',
    });

    const roleDisplayName =
      user.role === 'VIP'
        ? 'Estudiante VIP (Personal Staff Giantucchi)'
        : user.role === 'MENTEE'
        ? 'Mentee Giantucchi'
        : user.role === 'ADMIN'
        ? 'Administrador Giantucchi'
        : 'Usuario de la Plataforma';

    res.json({
      success: true,
      user: toRuntimeUser(user),
      redirectPath: redirectPathForRole(user.role),
      token,
      ssoProvider: 'Giantucchi',
      assignedRoleName: roleDisplayName,
    });
  }),
);

// Revocación centralizada desde Giantucchi Universe / Medusa OS (desvincula sesiones activas en DocentOS)
app.post(
  '/api/auth/sso/giantucchi/revoke',
  asyncRoute(async (req, res) => {
    const expected = process.env.GU_MEDUSA_INTERNAL_TOKEN || process.env.DOCENTOS_SSO_REVOKE_TOKEN || '';
    const authHeader = req.get('authorization') || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!expected || bearer !== expected) {
      return res.status(401).json({ ok: false, error: 'No autorizado' });
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const motivo = typeof req.body?.motivo === 'string' ? req.body.motivo.trim() : 'Baja centralizada Giantucchi SSO';
    if (!email) {
      return res.status(400).json({ ok: false, error: 'email requerido' });
    }
    const existing = await prisma.user.findUnique({ where: { email } });
    if (!existing) {
      return res.json({ ok: true, found: false, email });
    }
    // Nunca desactivar un ADMIN local por esta vía si no corresponde, pero sí revocar VIP/MENTEE/STAFF
    await prisma.user.update({
      where: { id: existing.id },
      data: { isActive: false },
    });
    await revokeAllUserSessions(existing.id);
    await recordAuditEvent(req, {
      actorUserId: existing.id,
      action: 'auth.sso_revoked_by_medusa',
      targetType: 'User',
      targetId: existing.id,
      metadata: { email, motivo, source: 'giantucchi-universe' },
    });
    return res.json({ ok: true, found: true, email, userId: existing.id });
  }),
);

// Authentication backed by password hashes and independent persistent sessions.
app.post(
  '/api/auth/login',
  asyncRoute(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación de entrada',
        details: parsed.error.issues.map((issue) => issue.message),
      });
    }

    const email = parsed.data.email.toLowerCase();
    const ticket = await securityLimits.beginLogin(email, res);
    if (!ticket) return;
    try {
      const user = await prisma.user.findUnique({ where: { email } });
      const passwordMatches = await verifyPassword(
        parsed.data.password,
        user?.passwordHash || DUMMY_PASSWORD_HASH,
      );

      if (!user || !user.passwordHash || !passwordMatches) {
        if (!(await securityLimits.finishLogin(email, ticket, 'failure', res))) return;
        return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
      }

      if (!user.isActive) return res.status(403).json({ error: 'La cuenta se encuentra desactivada.' });

      /**
       * Con segundo factor activo la contraseña correcta **no abre sesión**.
       * Devuelve un reto de vida corta y ahí se detiene: mientras no llegue un
       * código válido no existe ninguna sesión, ni completa ni a medias.
       */
      if (user.twoFactorEnabledAt) {
        if (!(await securityLimits.allowChallenge(req, res))) return;
        await revokeRequestSession(req);
        const { token: challengeToken } = await crearRetoDosFactores(user.id, req);
        await recordAuditEvent(req, {
          actorUserId: user.id,
          action: 'auth.two_factor_challenged',
          targetType: 'User',
          targetId: user.id,
        });
        return res.json({
          success: true,
          twoFactorRequired: true,
          challengeToken,
          expiresInMinutes: config.TWO_FACTOR_CHALLENGE_TTL_MINUTES,
        });
      }

      await revokeRequestSession(req);
      const { token } = await createUserSession(user.id, req);
      if (!(await securityLimits.finishLogin(email, ticket, 'success', res))) return;
      setSessionCookie(res, token);
      await recordAuditEvent(req, {
        actorUserId: user.id,
        action: 'auth.login_succeeded',
        targetType: 'User',
        targetId: user.id,
      });

      res.json({
        success: true,
        user: toRuntimeUser(user),
        redirectPath: redirectPathForRole(user.role),
      });
    } finally {
      await securityLimits.releaseLogin(email, ticket);
    }
  }),
);

/**
 * Segundo tramo del inicio de sesión.
 *
 * Es el único sitio donde nace una sesión para una cuenta con segundo factor.
 * Acepta indistintamente el código de la aplicación y uno de recuperación: quien
 * ha perdido el móvil necesita entrar igual, y distinguirlos en la respuesta
 * solo ayudaría a quien prueba códigos.
 */
app.post(
  '/api/auth/2fa/verify',
  asyncRoute(async (req, res) => {
    const parsed = twoFactorVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación de entrada',
        details: parsed.error.issues.map((issue) => issue.message),
      });
    }

    const resultado = await resolverRetoDosFactores(parsed.data.challengeToken, parsed.data.code, req);
    if (resultado.estado !== 'ok') {
      const mensajes = {
        'reto-invalido': 'La verificación caducó o ya se usó. Vuelve a iniciar sesión.',
        'codigo-invalido': 'El código no es válido.',
        'sin-intentos': 'Demasiados códigos incorrectos. Vuelve a iniciar sesión.',
      } as const;
      await recordAuditEvent(req, {
        actorUserId: null,
        action: 'auth.two_factor_failed',
        targetType: 'TwoFactorChallenge',
        targetId: null,
        metadata: { motivo: resultado.estado },
      });
      return res.status(resultado.estado === 'codigo-invalido' ? 401 : 410).json({ error: mensajes[resultado.estado] });
    }

    const user = await prisma.user.findUnique({ where: { id: resultado.userId } });
    if (!user || !user.isActive) return res.status(403).json({ error: 'La cuenta se encuentra desactivada.' });

    await securityLimits.resetLogin(user.email);
    const { token } = await createUserSession(user.id, req);
    setSessionCookie(res, token);
    await recordAuditEvent(req, {
      actorUserId: user.id,
      action: 'auth.two_factor_succeeded',
      targetType: 'User',
      targetId: user.id,
      metadata: { via: resultado.via },
    });

    const codigosRestantes = await prisma.twoFactorRecoveryCode.count({
      where: { userId: user.id, usedAt: null },
    });

    res.json({
      success: true,
      user: toRuntimeUser(user),
      redirectPath: redirectPathForRole(user.role),
      // Quien entra con un código de recuperación se queda con uno menos y no
      // se entera si nadie se lo dice. Avisar aquí es la única ocasión.
      usedRecoveryCode: resultado.via === 'recuperacion',
      remainingRecoveryCodes: codigosRestantes,
    });
  }),
);

app.get(
  '/api/auth/2fa',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    res.json({ success: true, ...(await estadoDosFactores(req.user!.id)) });
  }),
);

/** Genera el secreto y el QR. No activa nada: eso lo hace `/activate` con un código válido. */
app.post(
  '/api/auth/2fa/setup',
  requireAuthenticated,
  securityLimits.password,
  requireSameOrigin,
  asyncRoute(async (req, res) => {
    const parsed = twoFactorPasswordSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'La contraseña actual es obligatoria.' });
    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { passwordHash: true } });
    if (!user?.passwordHash || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return res.status(401).json({ error: 'La contraseña actual es incorrecta.' });
    }
    try {
      const { uri, qr, secreto } = await iniciarDosFactores(req.user!.id);
      await recordAuditEvent(req, {
        actorUserId: req.user!.id,
        action: 'auth.two_factor_setup_started',
        targetType: 'User',
        targetId: req.user!.id,
      });
      res.json({ success: true, otpauthUri: uri, qrDataUrl: qr, secret: secreto });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'No se pudo iniciar la configuración.' });
    }
  }),
);

app.post(
  '/api/auth/2fa/activate',
  requireAuthenticated,
  securityLimits.password,
  requireSameOrigin,
  asyncRoute(async (req, res) => {
    const parsed = twoFactorActivateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación de entrada',
        details: parsed.error.issues.map((issue) => issue.message),
      });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { passwordHash: true } });
    if (!user?.passwordHash || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return res.status(401).json({ error: 'La contraseña actual es incorrecta.' });
    }

    try {
      const resultado = await activarDosFactores(req.user!.id, parsed.data.code);
      if (!resultado) {
        return res.status(401).json({ error: 'El código no coincide. Comprueba la hora del teléfono e inténtalo otra vez.' });
      }
      await prisma.session.updateMany({
        where: { userId: req.user!.id, id: { not: req.authSession!.id }, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await recordAuditEvent(req, {
        actorUserId: req.user!.id,
        action: 'auth.two_factor_enabled',
        targetType: 'User',
        targetId: req.user!.id,
      });
      res.json({
        success: true,
        recoveryCodes: resultado.codigos,
        message: 'Verificación en dos pasos activada. Guarda los códigos de recuperación: no se vuelven a mostrar.',
      });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'No se pudo activar.' });
    }
  }),
);

/**
 * Retirar el segundo factor exige la contraseña.
 *
 * Sin ella, una sesión robada bastaría para desactivar justo la defensa que
 * existe por si roban la contraseña.
 */
app.delete(
  '/api/auth/2fa',
  requireAuthenticated,
  securityLimits.password,
  requireSameOrigin,
  asyncRoute(async (req, res) => {
    const parsed = twoFactorPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación de entrada',
        details: parsed.error.issues.map((issue) => issue.message),
      });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user?.passwordHash || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return res.status(401).json({ error: 'La contraseña es incorrecta.' });
    }

    await desactivarDosFactores(user.id);
    await recordAuditEvent(req, {
      actorUserId: user.id,
      action: 'auth.two_factor_disabled',
      targetType: 'User',
      targetId: user.id,
    });
    res.json({ success: true, message: 'Verificación en dos pasos desactivada.' });
  }),
);

app.post(
  '/api/auth/2fa/recovery-codes',
  requireAuthenticated,
  securityLimits.password,
  requireSameOrigin,
  asyncRoute(async (req, res) => {
    const parsed = twoFactorPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación de entrada',
        details: parsed.error.issues.map((issue) => issue.message),
      });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user?.passwordHash || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return res.status(401).json({ error: 'La contraseña es incorrecta.' });
    }
    if (!user.twoFactorEnabledAt) {
      return res.status(400).json({ error: 'La verificación en dos pasos no está activa en esta cuenta.' });
    }

    const codigos = await regenerarCodigosDosFactores(user.id);
    await recordAuditEvent(req, {
      actorUserId: user.id,
      action: 'auth.two_factor_recovery_codes_regenerated',
      targetType: 'User',
      targetId: user.id,
    });
    res.json({
      success: true,
      recoveryCodes: codigos,
      message: 'Códigos nuevos generados. Los anteriores dejaron de servir.',
    });
  }),
);

app.post(
  '/api/auth/register',
  asyncRoute(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación de entrada',
        details: parsed.error.issues.map((issue) => issue.message),
      });
    }

    const { name, password } = parsed.data;
    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(400).json({ error: 'El email ya se encuentra registrado. Inicia sesión.' });

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, role: 'EXTERNAL', avatarUrl: DEFAULT_AVATAR },
    });
    await revokeRequestSession(req);
    const { token } = await createUserSession(user.id, req);
    setSessionCookie(res, token);
    await recordAuditEvent(req, {
      actorUserId: user.id,
      action: 'auth.user_registered',
      targetType: 'User',
      targetId: user.id,
      metadata: { role: user.role },
    });

    res.json({
      success: true,
      user: toRuntimeUser(user),
      redirectPath: '/courses',
    });
  }),
);

app.get('/api/auth/me', (req, res) => {
  if (!req.user || !req.authSession) {
    return res.json({ authenticated: false, user: null, hasAccess: false });
  }
  res.json({
    authenticated: true,
    user: req.user,
    hasAccess: ['ADMIN', 'MENTOR', 'MENTEE', 'VIP'].includes(req.user.role),
    sessionExpiresAt: req.authSession.expiresAt,
  });
});

app.post(
  '/api/auth/logout',
  asyncRoute(async (req, res) => {
    if (req.user) {
      await recordAuditEvent(req, {
        action: 'auth.logout',
        targetType: 'Session',
        targetId: req.authSession?.id,
      });
    }
    const closingSessionId = req.authSession?.id;
    await revokeRequestSession(req);
    clearSessionCookie(res);
    if (closingSessionId) notificationHub.closeSession(closingSessionId);
    res.json({ success: true, message: 'Sesión cerrada correctamente' });
  }),
);

app.post(
  '/api/auth/password/forgot',
  asyncRoute(async (req, res) => {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación de entrada',
        details: parsed.error.issues.map((issue) => issue.message),
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
      select: { id: true, email: true, name: true, isActive: true },
    });
    let developmentReset: { resetToken?: string; resetUrl?: string } = {};

    if (user?.isActive) {
      const { token, expiresAt } = await createPasswordResetToken(user.id);
      developmentReset = await deliverPasswordReset(req, user, token, expiresAt);
      await recordAuditEvent(req, {
        actorUserId: user.id,
        action: 'auth.password_reset_requested',
        targetType: 'User',
        targetId: user.id,
      });
    }

    res.json({
      success: true,
      message: 'Si la cuenta existe, se enviaron las instrucciones para restablecer la contraseña.',
      ...developmentReset,
    });
  }),
);

app.post(
  '/api/auth/password/reset',
  asyncRoute(async (req, res) => {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación de entrada',
        details: parsed.error.issues.map((issue) => issue.message),
      });
    }

    const tokenRecord = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashSessionToken(parsed.data.token) },
      include: { user: true },
    });
    if (!tokenRecord || tokenRecord.usedAt || tokenRecord.expiresAt <= new Date() || !tokenRecord.user.isActive) {
      return res.status(400).json({ error: 'El enlace de recuperación es inválido o ha expirado.' });
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);
    const changedAt = new Date();
    const passwordChanged = await prisma.$transaction(async (tx) => {
      const consumed = await tx.passwordResetToken.updateMany({
        where: { id: tokenRecord.id, usedAt: null, expiresAt: { gt: changedAt } },
        data: { usedAt: changedAt },
      });
      if (consumed.count !== 1) return false;

      await tx.user.update({ where: { id: tokenRecord.userId }, data: { passwordHash } });
      await tx.session.updateMany({
        where: { userId: tokenRecord.userId, revokedAt: null },
        data: { revokedAt: changedAt },
      });
      return true;
    });

    if (!passwordChanged) {
      return res.status(400).json({ error: 'El enlace de recuperación ya fue utilizado.' });
    }
    await securityLimits.resetLogin(tokenRecord.user.email);
    clearSessionCookie(res);
    await recordAuditEvent(req, {
      actorUserId: tokenRecord.userId,
      action: 'auth.password_reset_completed',
      targetType: 'User',
      targetId: tokenRecord.userId,
    });
    res.json({ success: true, message: 'Contraseña actualizada. Inicia sesión con tu nueva contraseña.' });
  }),
);

app.put(
  '/api/auth/password',
  requireAuthenticated,
  securityLimits.password,
  asyncRoute(async (req, res) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación de entrada',
        details: parsed.error.issues.map((issue) => issue.message),
      });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user?.passwordHash || !(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
      return res.status(401).json({ error: 'La contraseña actual es incorrecta.' });
    }
    if (await verifyPassword(parsed.data.newPassword, user.passwordHash)) {
      return res.status(400).json({ error: 'La nueva contraseña debe ser diferente de la actual.' });
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);
    const changedAt = new Date();
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
      prisma.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: changedAt },
      }),
      prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: changedAt },
      }),
    ]);
    await recordAuditEvent(req, {
      actorUserId: user.id,
      action: 'auth.password_changed',
      targetType: 'User',
      targetId: user.id,
    });
    clearSessionCookie(res);
    res.json({
      success: true,
      requiresLogin: true,
      message: 'Contraseña actualizada. Se cerraron todas las sesiones por seguridad.',
    });
  }),
);

// Plugins
app.get(
  '/api/plugins',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const isAdmin = req.user?.role === 'ADMIN';
    const plugins = await prisma.plugin.findMany({ orderBy: { createdAt: 'asc' } });
    res.json({ success: true, plugins: plugins.map((p) => parsePlugin(p, isAdmin)) });
  }),
);

app.post(
  '/api/plugins/toggle',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const plugin = await prisma.plugin.findUnique({ where: { id: req.body.pluginId } });
    if (!plugin) return res.status(404).json({ error: 'Plugin no encontrado' });
    const updated = await prisma.plugin.update({
      where: { id: plugin.id },
      data: { enabled: req.body.enabled !== undefined ? Boolean(req.body.enabled) : !plugin.enabled },
    });
    // La respuesta se recorta igual que en GET /api/plugins.
    const isAdmin = req.user?.role === 'ADMIN';
    const plugins = await prisma.plugin.findMany({ orderBy: { createdAt: 'asc' } });
    res.json({
      success: true,
      plugin: parsePlugin(updated, isAdmin),
      plugins: plugins.map((p) => parsePlugin(p, isAdmin)),
    });
  }),
);

app.post(
  '/api/plugins/config',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const parsed = pluginConfigSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación de entrada',
        details: parsed.error.issues.map((issue) => issue.message),
      });
    }
    const plugin = await prisma.plugin.findUnique({ where: { id: parsed.data.pluginId } });
    if (!plugin) return res.status(404).json({ error: 'Plugin no encontrado' });
    // La fusion parte de la configuracion completa para conservar claves no enviadas.
    const mergedConfig = { ...parsePlugin(plugin, true).config, ...(parsed.data.config || {}) };
    if (plugin.id === 'interactive-quizzes') {
      try { validateQuizPolicy(mergedConfig); }
      catch (error) { return res.status(400).json({ error: (error as Error).message }); }
    }
    if (plugin.id === 'seasonal-festivities') {
      const mode = typeof mergedConfig.mode === 'string' ? mergedConfig.mode : 'auto';
      if (!SEASONAL_MODE_VALUES.has(mode)) {
        return res.status(400).json({ error: 'Modo de festividad no válido' });
      }
      mergedConfig.mode = mode;
      mergedConfig.showBanner = mergedConfig.showBanner !== false;
      mergedConfig.showParticles = mergedConfig.showParticles !== false;
      mergedConfig.showFestiveHats = mergedConfig.showFestiveHats !== false;
    }
    const updated = await prisma.plugin.update({
      where: { id: plugin.id },
      // Se guarda cifrada: aqui es donde entran las URL de webhook y las
      // claves de API que `server/pluginConfig.ts` ya oculta al leerlas.
      data: { configJson: cifrar(JSON.stringify(mergedConfig)) },
    });
    if (plugin.id === 'docentos-customizer') {
      try {
        await syncCoursesCoversWithBrand({ forceAllAiCovers: true });
      } catch (err) {
        logger.warn('No se pudieron sincronizar las portadas de cursos tras actualizar docentos-customizer', {
          error: String(err),
        });
      }
    }
    // Lo que se devuelve, en cambio, se recorta segun quien pregunta.
    const isAdmin = req.user?.role === 'ADMIN';
    const plugins = await prisma.plugin.findMany({ orderBy: { createdAt: 'asc' } });
    res.json({
      success: true,
      plugin: parsePlugin(updated, isAdmin),
      plugins: plugins.map((p) => parsePlugin(p, isAdmin)),
    });
  }),
);

// Live Meetings Endpoints (Plugin LiveMeetings)
const createMeetingSchema = z.object({
  title: z.string().trim().min(2, 'El título debe tener al menos 2 caracteres').max(200),
  description: z.string().trim().max(2000).optional().nullable(),
  meetingType: z.enum(['meet', 'jitsi', 'async_record']).default('meet'),
  meetingUrl: z.string().trim().min(3, 'La URL de la reunión es requerida').max(1000),
  scheduledAt: z.string().optional(),
  isLive: z.boolean().default(false),
  courseId: z.string().optional().nullable(),
  moduleId: z.string().optional().nullable(),
  recordingUrl: z.string().trim().max(1000).optional().nullable(),
});

const updateMeetingSchema = z.object({
  title: z.string().trim().min(2, 'El título debe tener al menos 2 caracteres').max(200).optional(),
  description: z.string().trim().max(2000).optional().nullable(),
  meetingType: z.enum(['meet', 'jitsi', 'async_record']).optional(),
  meetingUrl: z.string().trim().min(3).max(1000).optional(),
  scheduledAt: z.string().optional(),
  isLive: z.boolean().optional(),
  courseId: z.string().optional().nullable(),
  moduleId: z.string().optional().nullable(),
  recordingUrl: z.string().trim().max(1000).optional().nullable(),
});

async function visibleMeetings<T extends { courseId: string | null; moduleId: string | null }>(user: AuthenticatedUser, meetings: T[]): Promise<T[]> {
  if (user.role === 'ADMIN' || user.role === 'MENTOR') return meetings;
  const moduleIds = [...new Set(meetings.map((meeting) => meeting.moduleId).filter((id): id is string => id !== null))];
  const modules = moduleIds.length ? await prisma.module.findMany({ where: { id: { in: moduleIds } }, select: { id: true, courseId: true } }) : [];
  const moduleCourses = new Map(modules.map((module) => [module.id, module.courseId]));
  const courseIdFor = (meeting: T) => meeting.courseId || (meeting.moduleId ? moduleCourses.get(meeting.moduleId) : null);
  const ids = [...new Set(meetings.map(courseIdFor).filter((id): id is string => typeof id === 'string'))];
  if (ids.length === 0) return meetings.filter((meeting) => !meeting.moduleId && !meeting.courseId);
  const courses = await prisma.course.findMany({
    where: { id: { in: ids } },
    select: { id: true, published: true, price: true, openToAllRegistered: true },
  });
  const access = await getCourseAccessDecisions(user, courses);
  return meetings.filter((meeting) => {
    const courseId = courseIdFor(meeting);
    return courseId ? access.get(courseId)?.allowed : !meeting.moduleId;
  });
}

app.get(
  '/api/meetings',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const { courseId, moduleId, isLive } = req.query;
    const where: any = {};
    if (courseId && typeof courseId === 'string') {
      where.courseId = courseId;
    }
    if (moduleId && typeof moduleId === 'string') {
      where.moduleId = moduleId;
    }
    if (isLive !== undefined) {
      where.isLive = String(isLive) === 'true';
    }

    const meetings = await prisma.meeting.findMany({
      where,
      include: {
        course: { select: { id: true, title: true } },
        module: { select: { id: true, title: true } },
        host: { select: { id: true, name: true } },
      },
      orderBy: [{ isLive: 'desc' }, { scheduledAt: 'asc' }],
    });

    res.json({ success: true, meetings: (await visibleMeetings(req.user!, meetings)).map(toApiMeeting) });
  }),
);

app.get(
  '/api/meetings/live',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const meetings = await prisma.meeting.findMany({
      where: { isLive: true },
      include: {
        course: { select: { id: true, title: true } },
        module: { select: { id: true, title: true } },
        host: { select: { id: true, name: true } },
      },
      orderBy: { scheduledAt: 'desc' },
    });
    res.json({ success: true, meetings: (await visibleMeetings(req.user!, meetings)).map(toApiMeeting) });
  }),
);

app.post(
  '/api/meetings',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const parsed = createMeetingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación',
        details: parsed.error.issues.map((i) => i.message),
      });
    }

    const data = parsed.data;
    let scheduledDate = new Date();
    if (data.scheduledAt) {
      const parsedDate = new Date(data.scheduledAt);
      if (!Number.isNaN(parsedDate.getTime())) {
        scheduledDate = parsedDate;
      }
    }

    const meeting = await prisma.meeting.create({
      data: {
        title: data.title,
        description: data.description || null,
        meetingType: data.meetingType,
        meetingUrl: data.meetingUrl,
        scheduledAt: scheduledDate,
        isLive: Boolean(data.isLive),
        courseId: data.courseId || null,
        moduleId: data.moduleId || null,
        hostId: req.user!.id,
        recordingUrl: data.recordingUrl || null,
      },
      include: {
        course: { select: { id: true, title: true } },
        module: { select: { id: true, title: true } },
        host: { select: { id: true, name: true } },
      },
    });

    await recordAuditEvent(req, {
      actorUserId: req.user!.id,
      action: 'meeting.created',
      targetType: 'Meeting',
      targetId: meeting.id,
      metadata: { title: meeting.title, type: meeting.meetingType, isLive: meeting.isLive },
    });

    res.json({ success: true, meeting: toApiMeeting(meeting) });
  }),
);

app.put(
  '/api/meetings/:id',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const meetingId = req.params.id;
    const existing = await prisma.meeting.findUnique({ where: { id: meetingId } });
    if (!existing) {
      return res.status(404).json({ error: 'Reunión no encontrada' });
    }
    if (req.user!.role !== 'ADMIN' && existing.hostId !== req.user!.id) {
      return res.status(403).json({ error: 'Solo el anfitrión puede editar esta reunión.' });
    }

    const parsed = updateMeetingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación',
        details: parsed.error.issues.map((i) => i.message),
      });
    }

    const data = parsed.data;
    const updateData: any = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.meetingType !== undefined) updateData.meetingType = data.meetingType;
    if (data.meetingUrl !== undefined) updateData.meetingUrl = data.meetingUrl;
    if (data.isLive !== undefined) updateData.isLive = Boolean(data.isLive);
    if (data.courseId !== undefined) updateData.courseId = data.courseId;
    if (data.moduleId !== undefined) updateData.moduleId = data.moduleId;
    if (data.recordingUrl !== undefined) updateData.recordingUrl = data.recordingUrl;
    if (data.scheduledAt) {
      const parsedDate = new Date(data.scheduledAt);
      if (!Number.isNaN(parsedDate.getTime())) {
        updateData.scheduledAt = parsedDate;
      }
    }

    const updated = await prisma.meeting.update({
      where: { id: meetingId },
      data: updateData,
      include: {
        course: { select: { id: true, title: true } },
        module: { select: { id: true, title: true } },
        host: { select: { id: true, name: true } },
      },
    });

    await recordAuditEvent(req, {
      actorUserId: req.user!.id,
      action: 'meeting.updated',
      targetType: 'Meeting',
      targetId: updated.id,
      metadata: { title: updated.title, isLive: updated.isLive },
    });

    res.json({ success: true, meeting: toApiMeeting(updated) });
  }),
);

app.post(
  '/api/meetings/:id/toggle-live',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const meetingId = req.params.id;
    const existing = await prisma.meeting.findUnique({ where: { id: meetingId } });
    if (!existing) {
      return res.status(404).json({ error: 'Reunión no encontrada' });
    }
    if (req.user!.role !== 'ADMIN' && existing.hostId !== req.user!.id) {
      return res.status(403).json({ error: 'Solo el anfitrión puede cambiar esta reunión.' });
    }

    const nextLiveStatus = req.body.isLive !== undefined ? Boolean(req.body.isLive) : !existing.isLive;
    const updated = await prisma.meeting.update({
      where: { id: meetingId },
      data: { isLive: nextLiveStatus },
      include: {
        course: { select: { id: true, title: true } },
        module: { select: { id: true, title: true } },
        host: { select: { id: true, name: true } },
      },
    });

    await recordAuditEvent(req, {
      actorUserId: req.user!.id,
      action: nextLiveStatus ? 'meeting.live_started' : 'meeting.live_ended',
      targetType: 'Meeting',
      targetId: updated.id,
      metadata: { title: updated.title, isLive: nextLiveStatus },
    });

    res.json({ success: true, isLive: updated.isLive, meeting: toApiMeeting(updated) });
  }),
);

app.delete(
  '/api/meetings/:id',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const meetingId = req.params.id;
    const existing = await prisma.meeting.findUnique({ where: { id: meetingId } });
    if (!existing) {
      return res.status(404).json({ error: 'Reunión no encontrada' });
    }
    if (req.user!.role !== 'ADMIN' && existing.hostId !== req.user!.id) {
      return res.status(403).json({ error: 'Solo el anfitrión puede eliminar esta reunión.' });
    }

    await prisma.meeting.delete({ where: { id: meetingId } });

    await recordAuditEvent(req, {
      actorUserId: req.user!.id,
      action: 'meeting.deleted',
      targetType: 'Meeting',
      targetId: meetingId,
      metadata: { title: existing.title },
    });

    res.json({ success: true, message: 'Reunión eliminada correctamente' });
  }),
);


// Mentor dashboard

/**
 * Cuantas lecciones tiene un curso. Se guarda en la asignacion para poder
 * pintar "3 de 12" sin recorrer el temario entero en cada listado.
 */
async function courseLessonCount(courseId: string) {
  return prisma.videoDriveLink.count({ where: { module: { courseId } } });
}

/**
 * Quien figura como mentor de una asignacion nueva.
 *
 * Se respeta el mentor que ya lleva a esa persona en otros cursos. Poner
 * siempre a quien pulsa el boton hacia que administracion, al repartir cursos,
 * se quedara de mentora de mentees que en realidad lleva otra persona.
 */
/**
 * Condicion para poder llevar un curso como mentee: cualquier cuenta activa
 * que no sea de administracion.
 *
 * Antes se exigia el rol MENTEE (o tener ya una asignacion viva), y el selector
 * de "Asignar mentees al curso" devolvia 4 cuentas de las 16 activas: el resto
 * estaba registrado, activo y era invisible. Como el acceso a un curso ya
 * no lo abre el precio, el reparto a mano es la via normal de dar acceso, y
 * tiene que poder alcanzar a todo el que tiene cuenta.
 *
 * Quedan fuera las cuentas ADMIN, que ya entran a todo por su rol, salvo que
 * alguna tenga una asignacion viva: excluir a alguien ya asignado no lo
 * escondia sin mas, hacia que guardar el reparto le retirase el curso.
 */
async function assignableMenteeFilter() {
  const asignados = await prisma.menteeAssignment.findMany({ select: { menteeId: true } });
  return assignableMenteeWhere(asignados.map((a) => a.menteeId));
}

/**
 * La cuenta que hay detras de un id, si este panel puede repartirle cursos.
 *
 * Misma condicion que el selector, mas una puerta de atras: quien ya tiene una
 * asignacion viva pasa siempre, aunque hoy su rol o su estado no cuadren.
 *
 * Sin esa puerta, el panel se contradecia solo: "Editar cursos" exigia el rol
 * MENTEE, asi que una cuenta PUBLIC_USER o VIP con curso asignado aparecia en
 * la lista de mentees y al pulsar el boton respondia "Mentee no encontrado".
 * Pasaba con vokerb4@gmail.com (PUBLIC_USER) y con roberto@empresa.com (VIP).
 */
async function findAssignableMentee(menteeId: string) {
  return prisma.user.findFirst({
    where: {
      id: menteeId,
      OR: [{ menteeAssignments: { some: {} } }, await assignableMenteeFilter()],
    },
  });
}

/**
 * Retira el acceso que venia de la mentoria y cuenta quien lo conserva por otra
 * via.
 *
 * Quitar a alguien de un curso en el panel borraba la asignacion, pero la
 * persona seguia entrando: ademas de la asignacion hay una matricula
 * (`CourseEnrollment`) que tambien concede acceso, y se quedaba viva. El panel
 * decia "retirado" y el alumno seguia dentro.
 *
 * Solo se anulan las matriculas de origen MENTORSHIP, que son la misma
 * concesion por otro nombre. Una matricula pagada, o dada de alta a mano por
 * administracion, no se toca: no es de este panel decidir sobre un pago. Quien
 * conserve el acceso asi se devuelve en `retienenAcceso` para poder decirlo.
 */
async function revokeMentorshipAccess(courseId: string, menteeIds: string[]) {
  if (menteeIds.length === 0) return { revoked: 0, retienenAcceso: [] as string[] };

  const { count } = await prisma.courseEnrollment.updateMany({
    where: {
      courseId,
      userId: { in: menteeIds },
      source: 'MENTORSHIP',
      status: { in: ['ACTIVE', 'COMPLETED'] },
    },
    data: { status: 'REVOKED' },
  });

  // Lo que queda concediendo acceso despues de retirar la mentoria.
  const [matriculas, pagos] = await Promise.all([
    prisma.courseEnrollment.findMany({
      where: {
        courseId,
        userId: { in: menteeIds },
        status: { in: ['ACTIVE', 'COMPLETED'] },
      },
      select: { user: { select: { name: true } } },
    }),
    // Los mismos estados que `courseAccess.ts` considera pago valido (excluye gratuitos / creators_cn).
    prisma.payment.findMany({
      where: {
        courseId,
        userId: { in: menteeIds },
        status: { in: ['COMPLETED', 'PARTIALLY_REFUNDED'] },
        amount: { gt: 0 },
        provider: { not: 'creators_cn' },
      },
      select: { user: { select: { name: true } } },
    }),
  ]);

  const nombres = new Set<string>();
  for (const fila of [...matriculas, ...pagos]) nombres.add(fila.user?.name || 'Una persona');

  return { revoked: count, retienenAcceso: Array.from(nombres) };
}

async function mentorForNewAssignment(menteeId: string, fallbackMentorId: string) {
  const previa = await prisma.menteeAssignment.findFirst({
    where: { menteeId },
    orderBy: { createdAt: 'asc' },
    select: { mentorId: true },
  });
  return previa?.mentorId || fallbackMentorId;
}

/**
 * Determina el ámbito de cursos permitidos para un usuario en tareas de tutoría.
 * Si es ADMIN, tiene acceso total a todos los cursos ('ALL').
 * Si es MENTOR, devuelve los IDs de los cursos explícitamente asignados en CourseMentor.
 */
async function getMentorAllowedCourseIds(userId: string, role: string): Promise<string[] | 'ALL'> {
  if (role === 'ADMIN') return 'ALL';
  const records = await prisma.courseMentor.findMany({
    where: { mentorId: userId },
    select: { courseId: true },
  });
  return records.map((r) => r.courseId);
}

/**
 * Cursos que el mentor o admin puede gestionar en su panel.
 * Si es ADMIN, devuelve todos los cursos con sus módulos y recursos.
 * Si es MENTOR, devuelve solo los cursos explícitamente asignados en CourseMentor.
 */
app.get(
  '/api/mentor/courses',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const scope = await getMentorAllowedCourseIds(req.user!.id, req.user!.role);
    const where = scope === 'ALL' ? {} : { id: { in: scope } };
    const courses = await prisma.course.findMany({
      where,
      include: {
        resources: { orderBy: { order: 'asc' } },
        modules: {
          orderBy: { order: 'asc' },
          include: {
            videos: { orderBy: { order: 'asc' } },
            resources: { orderBy: { order: 'asc' } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ success: true, courses });
  }),
);

app.get(
  '/api/mentor/mentees',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const scope = await getMentorAllowedCourseIds(req.user!.id, req.user!.role);
    const whereClause: any = req.user!.role === 'MENTOR'
      ? {
          OR: [
            { mentorId: req.user!.id },
            { courseId: { in: Array.isArray(scope) ? scope : [] } },
          ],
          status: { not: 'PENDING' },
        }
      : { status: { not: 'PENDING' } };
    const assignments = await prisma.menteeAssignment.findMany({
      where: whereClause,
      include: { mentee: true, course: true },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ success: true, mentees: groupAssignmentsByMentee(assignments) });
  }),
);

app.get(
  '/api/mentor/access-requests',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const scope = await getMentorAllowedCourseIds(req.user!.id, req.user!.role);
    const whereClause: any = {
      status: 'PENDING',
    };
    if (scope !== 'ALL') {
      whereClause.OR = [
        { mentorId: req.user!.id },
        { courseId: { in: Array.isArray(scope) ? scope : [] } },
      ];
    }

    const assignments = await prisma.menteeAssignment.findMany({
      where: whereClause,
      include: {
        mentee: { select: { id: true, name: true, email: true, avatarUrl: true } },
        course: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const requests = assignments.map((a) => ({
      id: a.id,
      menteeId: a.menteeId,
      menteeName: a.mentee?.name || 'Alumno',
      menteeEmail: a.mentee?.email || '',
      menteeAvatarUrl: a.mentee?.avatarUrl || null,
      courseId: a.courseId,
      courseTitle: a.course?.title || 'Curso',
      mentorId: a.mentorId,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
    }));

    res.json({ success: true, requests });
  }),
);

app.post(
  '/api/mentor/access-requests/:id/approve',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const { id } = req.params;
    const assignment = await prisma.menteeAssignment.findUnique({
      where: { id },
      include: {
        mentee: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, title: true } },
      },
    });

    if (!assignment) {
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }

    if (req.user!.role === 'MENTOR') {
      const scope = await getMentorAllowedCourseIds(req.user!.id, req.user!.role);
      const isAllowed = scope === 'ALL' || assignment.mentorId === req.user!.id || (Array.isArray(scope) && scope.includes(assignment.courseId));
      if (!isAllowed) {
        return res.status(403).json({ error: 'No tienes permisos para autorizar esta solicitud.' });
      }
    }

    const updated = await prisma.menteeAssignment.update({
      where: { id },
      data: {
        status: 'ACTIVE',
        lastActiveDate: 'Reciente',
      },
    });

    await prisma.auditLog.create({
      data: {
        actorUserId: req.user!.id,
        action: 'mentorship.access_request_approved',
        targetType: 'MenteeAssignment',
        targetId: assignment.courseId,
        metadataJson: JSON.stringify({
          menteeId: assignment.menteeId,
          assignmentId: id,
          courseTitle: assignment.course?.title || '',
        }),
      },
    });

    res.json({
      success: true,
      message: `Acceso al curso «${assignment.course?.title || 'Curso'}» aprobado para ${assignment.mentee?.name || 'el alumno'}.`,
      assignment: updated,
    });
  }),
);

app.post(
  '/api/mentor/access-requests/:id/reject',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const { id } = req.params;
    const assignment = await prisma.menteeAssignment.findUnique({
      where: { id },
      include: {
        mentee: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, title: true } },
      },
    });

    if (!assignment) {
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }

    if (req.user!.role === 'MENTOR') {
      const scope = await getMentorAllowedCourseIds(req.user!.id, req.user!.role);
      const isAllowed = scope === 'ALL' || assignment.mentorId === req.user!.id || (Array.isArray(scope) && scope.includes(assignment.courseId));
      if (!isAllowed) {
        return res.status(403).json({ error: 'No tienes permisos para rechazar esta solicitud.' });
      }
    }

    await prisma.menteeAssignment.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        actorUserId: req.user!.id,
        action: 'mentorship.access_request_rejected',
        targetType: 'MenteeAssignment',
        targetId: assignment.courseId,
        metadataJson: JSON.stringify({
          menteeId: assignment.menteeId,
          courseTitle: assignment.course?.title || '',
        }),
      },
    });

    res.json({
      success: true,
      message: 'Solicitud rechazada correctamente.',
    });
  }),
);

/**
 * A quien se puede asignar un curso: las cuentas que ya son mentee.
 *
 * Dar de alta a alguien nuevo sigue siendo cosa de "Asignar Mentee", que ademas
 * convierte la cuenta; esta lista es para repartir cursos entre quienes ya
 * estan, sin cambiarle el rol a nadie sin querer.
 */
app.get(
  '/api/mentor/mentee-candidates',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const candidatos = await prisma.user.findMany({
      where: await assignableMenteeFilter(),
      orderBy: { name: 'asc' },
      select: { id: true, name: true, email: true, avatarUrl: true },
    });
    res.json({ success: true, candidates: candidatos });
  }),
);

/**
 * Deja las asignaciones de un curso exactamente en la lista que se envia:
 * da de alta las que faltan y retira las que se han desmarcado.
 *
 * Un mentor solo toca las suyas; si un mentee esta asignado a ese curso con
 * otro mentor, ni lo ve ni puede quitarlo. Quien administra los ve todos.
 */
app.put(
  '/api/mentor/courses/:courseId/mentees',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const courseId = req.params.courseId;
    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      res.status(404).json({ error: 'Curso no encontrado' });
      return;
    }

    const scope = await getMentorAllowedCourseIds(req.user!.id, req.user!.role);
    if (scope !== 'ALL' && !scope.includes(courseId)) {
      res.status(403).json({ error: 'No tienes asignado este curso para gestionar mentorías.' });
      return;
    }

    const pedidos: string[] = Array.isArray(req.body.menteeIds)
      ? Array.from(new Set(req.body.menteeIds.map((id: any) => String(id))))
      : [];

    const ambito = req.user!.role === 'MENTOR' ? { mentorId: req.user!.id } : {};
    const actuales = await prisma.menteeAssignment.findMany({
      where: { courseId, ...ambito },
    });
    const yaAsignados = new Set(actuales.map((a) => a.menteeId));

    // Un alta nueva tiene que pasar el mismo filtro que alimenta el selector; si
    // no, esto valdria para dar acceso a un curso a cualquier cuenta.
    const permitidos = await prisma.user.findMany({
      where: { id: { in: pedidos }, ...(await assignableMenteeFilter()) },
      select: { id: true },
    });
    const cambios = resolveRosterChanges(
      pedidos,
      Array.from(yaAsignados),
      permitidos.map((u) => u.id),
    );
    const aAnadir = cambios.toAdd;
    const ignorados = cambios.ignored.length;
    const aQuitar = actuales
      .filter((a) => cambios.toRemove.includes(a.menteeId))
      .map((a) => a.id);

    const aReactivar = actuales.filter((a) => pedidos.includes(a.menteeId) && a.status === 'REVOKED');
    const reactivated = (await prisma.menteeAssignment.updateMany({
      where: { id: { in: aReactivar.map((a) => a.id) }, status: 'REVOKED', ...ambito },
      data: { status: 'ACTIVE' },
    })).count;
    const totalVideosCount = await courseLessonCount(courseId);

    const retirados = actuales.filter((a) => aQuitar.includes(a.id)).map((a) => a.menteeId);
    if (aQuitar.length > 0) {
      await prisma.menteeAssignment.deleteMany({ where: { id: { in: aQuitar } } });
    }
    const acceso = await revokeMentorshipAccess(courseId, retirados);

    for (const menteeId of aAnadir) {
      const mentorId = req.user!.role === 'MENTOR' ? req.user!.id : await mentorForNewAssignment(menteeId, req.user!.id);
      await prisma.menteeAssignment.upsert({
        where: { menteeId_courseId: { menteeId, courseId } },
        update: {},
        create: { menteeId, mentorId, courseId, totalVideosCount },
      });
    }

    // Asignar un curso da acceso a su contenido, asi que queda registrado.
    if (aQuitar.length > 0 || aAnadir.length > 0 || reactivated > 0) {
      await recordAuditEvent(req, {
        action: 'mentorship.course_roster_updated',
        targetType: 'Course',
        targetId: courseId,
        metadata: { added: aAnadir.length, removed: aQuitar.length, reactivated },
      });
    }

    const assignments = await prisma.menteeAssignment.findMany({
      where: req.user!.role === 'MENTOR' ? { mentorId: req.user!.id } : undefined,
      include: { mentee: true, course: true },
      orderBy: { createdAt: 'asc' },
    });
    res.json({
      success: true,
      added: aAnadir.length,
      reactivated,
      removed: aQuitar.length,
      ignored: ignorados,
      stillHaveAccess: acceso.retienenAcceso,
      mentees: groupAssignmentsByMentee(assignments),
    });
  }),
);

/**
 * El mismo reparto visto del otro lado: los cursos que lleva un mentee.
 * Sirve para el boton "Editar cursos" de la ficha.
 */
app.put(
  '/api/mentor/mentees/:menteeId/courses',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const menteeId = req.params.menteeId;
    const mentee = await findAssignableMentee(menteeId);
    if (!mentee) {
      res.status(404).json({ error: 'Mentee no encontrado' });
      return;
    }

    const pedidos: string[] = Array.isArray(req.body.courseIds)
      ? Array.from(new Set(req.body.courseIds.map((id: any) => String(id))))
      : [];

    const scope = await getMentorAllowedCourseIds(req.user!.id, req.user!.role);

    // Protección Multicurso: Si quien opera es mentor, se acotan estrictamente
    // los cursos solicitados a aquellos que tiene asignados.
    const cursosPermitidosIds = scope === 'ALL'
      ? pedidos
      : pedidos.filter((id) => scope.includes(id));

    const cursos = await prisma.course.findMany({
      where: { id: { in: cursosPermitidosIds } },
      select: { id: true },
    });

    // Para un mentor, el ámbito de evaluación de actuales son SOLO los cursos
    // de su competencia (scope). Cursos del mentee con otros mentores quedan
    // completamente aislados, imposibles de desasignar accidentalmente.
    const ambito = scope === 'ALL'
      ? {}
      : { courseId: { in: scope } };
    const actuales = await prisma.menteeAssignment.findMany({ where: { menteeId, ...ambito } });

    // Aqui lo que se valida es que el curso exista; el permiso ya lo resolvio
    // requireRole y el ambito del mentor limita sobre que filas se actua.
    const cambios = resolveRosterChanges(
      cursosPermitidosIds,
      actuales.map((a) => a.courseId),
      cursos.map((c) => c.id),
    );
    const aAnadir = cambios.toAdd;
    const ignorados = cambios.ignored.length;
    const aQuitar = actuales
      .filter((a) => cambios.toRemove.includes(a.courseId))
      .map((a) => a.id);

    const aReactivar = actuales.filter((a) => cursosPermitidosIds.includes(a.courseId) && a.status === 'REVOKED');
    const reactivated = (await prisma.menteeAssignment.updateMany({
      where: { id: { in: aReactivar.map((a) => a.id) }, status: 'REVOKED', ...ambito },
      data: { status: 'ACTIVE' },
    })).count;
    const cursosRetirados = actuales.filter((a) => aQuitar.includes(a.id)).map((a) => a.courseId);
    if (aQuitar.length > 0) {
      await prisma.menteeAssignment.deleteMany({ where: { id: { in: aQuitar } } });
    }
    const retienenAcceso = new Set<string>();
    for (const cursoId of cursosRetirados) {
      const acceso = await revokeMentorshipAccess(cursoId, [menteeId]);
      for (const nombre of acceso.retienenAcceso) retienenAcceso.add(nombre);
    }

    const mentorId = req.user!.role === 'MENTOR' ? req.user!.id : await mentorForNewAssignment(menteeId, req.user!.id);
    for (const courseId of aAnadir) {
      await prisma.menteeAssignment.upsert({
        where: { menteeId_courseId: { menteeId, courseId } },
        update: {},
        create: {
          menteeId,
          mentorId,
          courseId,
          totalVideosCount: await courseLessonCount(courseId),
        },
      });
    }

    if (aQuitar.length > 0 || aAnadir.length > 0 || reactivated > 0) {
      await recordAuditEvent(req, {
        action: 'mentorship.mentee_courses_updated',
        targetType: 'User',
        targetId: menteeId,
        metadata: { added: aAnadir.length, removed: aQuitar.length, reactivated },
      });
    }

    const assignments = await prisma.menteeAssignment.findMany({
      where: req.user!.role === 'MENTOR' ? { mentorId: req.user!.id } : undefined,
      include: { mentee: true, course: true },
      orderBy: { createdAt: 'asc' },
    });
    res.json({
      success: true,
      added: aAnadir.length,
      reactivated,
      removed: aQuitar.length,
      ignored: ignorados,
      stillHaveAccess: Array.from(retienenAcceso),
      mentees: groupAssignmentsByMentee(assignments),
    });
  }),
);

app.post(
  '/api/mentor/assign-mentee',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const { name, mentorId } = req.body;
    const email = String(req.body.email || '').toLowerCase();
    if (!name || !email) return res.status(400).json({ error: 'Nombre y email son requeridos' });

    const scope = await getMentorAllowedCourseIds(req.user!.id, req.user!.role);
    const requestedCourseId = req.body.courseId ? String(req.body.courseId) : null;

    if (scope !== 'ALL') {
      if (scope.length === 0) {
        return res.status(403).json({ error: 'No tienes cursos asignados para dar de alta mentees.' });
      }
      if (requestedCourseId && !scope.includes(requestedCourseId)) {
        return res.status(403).json({ error: 'No tienes asignado este curso para dar de alta mentees.' });
      }
    }

    const assignedMentorId = req.user!.role === 'MENTOR' ? req.user!.id : mentorId;
    const mentor = await prisma.user.findFirst({
      where: assignedMentorId
        ? { id: assignedMentorId, role: { in: ['ADMIN', 'MENTOR'] }, isActive: true }
        : { role: { in: ['ADMIN', 'MENTOR'] }, isActive: true },
      orderBy: { createdAt: 'asc' },
    });
    // El curso se elige desde el panel. Sin indicarlo se cae al primero
    // publicado dentro de los cursos permitidos para este mentor.
    const course = requestedCourseId
      ? await prisma.course.findUnique({ where: { id: requestedCourseId } })
      : await prisma.course.findFirst({
          where: scope === 'ALL' ? { published: true } : { id: { in: scope }, published: true },
          orderBy: { createdAt: 'asc' },
        });
    if (requestedCourseId && !course) {
      return res.status(404).json({ error: 'El curso indicado no existe.' });
    }
    if (!mentor || !course) return res.status(400).json({ error: 'No existe mentor o curso disponible para la asignación.' });

    const existingMentee = await prisma.user.findUnique({ where: { email } });
    if (existingMentee && ['ADMIN', 'MENTOR'].includes(existingMentee.role)) {
      return res.status(409).json({
        error: 'Una cuenta administrativa o de mentor no puede reasignarse como mentee.',
      });
    }
    if (existingMentee && !existingMentee.isActive) {
      return res.status(409).json({ error: 'La cuenta indicada está desactivada.' });
    }

    /**
     * Una cuenta que ya existe se asigna tal cual: ni se le cambia el rol ni se
     * le pisa el nombre.
     *
     * Antes este boton hacia `role: 'MENTEE'` sobre la cuenta encontrada, y eso
     * hacia dos danos. Uno, a una cuenta VIP le retiraba la membresia —y con
     * ella el acceso a todos los cursos publicados— a cambio de darle uno: el
     * saldo era negativo y nadie lo habia pedido. Dos, el panel se contradecia:
     * el selector "Asignar mentees al curso" reparte cursos a cualquier cuenta
     * registrada sin tocarle el rol, y este boton, para la misma persona,
     * respondia 403 si quien pulsaba era mentor.
     *
     * El rol no es lo que concede el acceso: lo concede `MenteeAssignment`, que
     * es lo que se crea abajo. Una cuenta nueva si nace MENTEE, porque ahi no
     * hay nada previo que destruir.
     */
    const mentee = existingMentee
      ? existingMentee
      : await prisma.user.create({ data: { name, email, role: 'MENTEE', avatarUrl: DEFAULT_AVATAR } });
    const totalVideosCount = await courseLessonCount(course.id);
    const previousAssignment = await prisma.menteeAssignment.findUnique({
      where: { menteeId_courseId: { menteeId: mentee.id, courseId: course.id } },
    });
    if (previousAssignment && req.user!.role === 'MENTOR' && previousAssignment.mentorId !== req.user!.id) {
      return res.status(403).json({ error: 'La asignación pertenece a otro mentor.' });
    }
    const reactivated = (await prisma.menteeAssignment.updateMany({
      where: {
        menteeId: mentee.id, courseId: course.id, status: 'REVOKED',
        ...(req.user!.role === 'MENTOR' ? { mentorId: req.user!.id } : {}),
      },
      data: { status: 'ACTIVE' },
    })).count > 0;
    const assignment = await prisma.menteeAssignment.upsert({
      where: { menteeId_courseId: { menteeId: mentee.id, courseId: course.id } },
      update: req.user!.role === 'ADMIN' ? { mentorId: mentor.id } : {},
      create: { menteeId: mentee.id, mentorId: mentor.id, courseId: course.id, totalVideosCount },
    });
    res.json({
      success: true,
      // El panel escribe el aviso con esto: si la cuenta ya existia, el nombre
      // que se tecleo en el formulario no se aplico, y decir "Fulano queda
      // asignado" usando ese texto seria inventarse un nombre que no se guardo.
      existed: Boolean(existingMentee),
      reactivated,
      mentee: {
        ...toRuntimeUser(mentee),
        assignedMentorId: assignment.mentorId,
        courseProgress: assignment.courseProgress,
        completedVideosCount: assignment.completedVideosCount,
        totalVideosCount: assignment.totalVideosCount,
        lastActiveDate: assignment.lastActiveDate,
        status: assignment.status,
      },
    });
  }),
);

/**
 * Bandeja de consultas del mentor.
 *
 * Devuelve los hilos de todo el catalogo, no los de un video suelto: el mentor
 * entra aqui para saber que hay pendiente, y una pregunta sin la clase de la
 * que salio no se puede responder. Las pendientes van primero porque son las
 * unicas que piden accion.
 */
app.get(
  '/api/mentor/qna',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (_req, res) => {
    const comments = await prisma.mentorshipComment.findMany({
      where: { parentId: null },
      include: {
        user: true,
        replies: { include: { user: true }, orderBy: { createdAt: 'asc' } },
        video: { include: { module: { include: { course: { select: { id: true, title: true } } } } } },
      },
      orderBy: [{ isResolved: 'asc' }, { createdAt: 'desc' }],
    });
    res.json({
      success: true,
      comments: comments.map((comment) => ({
        ...toApiComment(comment),
        videoTitle: comment.video?.title || null,
        moduleTitle: comment.video?.module?.title || null,
        courseId: comment.video?.module?.course?.id || null,
        courseTitle: comment.video?.module?.course?.title || null,
      })),
    });
  }),
);

app.get(
  '/api/admin/users',
  requireRole(['ADMIN']),
  asyncRoute(async (_req, res) => {
    const users = await prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
    res.json({ users: users.map(toRuntimeUser) });
  }),
);

app.get(
  '/api/admin/audit-logs',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const requestedLimit = Number(req.query.limit || 50);
    const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 100) : 50;
    const action = typeof req.query.action === 'string' ? req.query.action.trim() : '';
    const logs = await prisma.auditLog.findMany({
      where: action ? { action } : undefined,
      include: { actor: { select: { id: true, name: true, email: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    res.json({
      logs: logs.map((log) => ({
        id: log.id,
        action: log.action,
        targetType: log.targetType,
        targetId: log.targetId,
        metadata: JSON.parse(log.metadataJson || '{}'),
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        actor: log.actor,
        createdAt: log.createdAt.toISOString(),
      })),
    });
  }),
);

app.put(
  '/api/admin/users/:userId/role',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const role = req.body.role as UserRole;
    if (!VALID_ROLES.includes(role)) return res.status(400).json({ error: 'Rol no válido' });
    const target = await prisma.user.findUnique({ where: { id: req.params.userId } });
    if (!target) return res.status(404).json({ error: 'Usuario no encontrado' });
    // Regla (17 sep 2026): puede haber varios administradores, pero nunca
    // cero. Antes solo cabia uno, asi que el boton «Admin» fallaba en cuanto
    // existia otro y el rol no se podia retirar nunca. Lo unico que se protege
    // ahora es quedarse sin nadie que pueda entrar al panel.
    if (target.role === 'ADMIN' && role !== 'ADMIN') {
      // Quitarse el rol a uno mismo cierra la sesion en el acto y deja el panel
      // inalcanzable si nadie mas esta a mano. Se retira siempre desde otra
      // cuenta administradora.
      if (target.id === req.user!.id) {
        return res.status(400).json({
          error: 'No puedes retirarte a ti mismo el rol de administrador. Pídeselo a otro administrador.',
        });
      }
      if ((await countOtherActiveAdmins(target.id)) === 0) {
        return res.status(400).json({
          error: 'No se puede retirar el rol al último administrador activo. Nombra antes a otro.',
        });
      }
    }
    const user = await prisma.user.update({ where: { id: target.id }, data: { role } });
    await recordAuditEvent(req, {
      action: 'user.role_changed',
      targetType: 'User',
      targetId: user.id,
      metadata: { previousRole: target.role, role: user.role },
    });
    res.json({ success: true, user: toRuntimeUser(user) });
  }),
);

/**
 * Cursos asignados a un mentor específico (para panel de administración).
 */
app.get(
  '/api/admin/mentors/:mentorId/courses',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const mentor = await prisma.user.findUnique({
      where: { id: req.params.mentorId },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!mentor) {
      return res.status(404).json({ error: 'Mentor no encontrado' });
    }
    const assignments = await prisma.courseMentor.findMany({
      where: { mentorId: mentor.id },
      select: { courseId: true },
    });
    res.json({
      success: true,
      mentor,
      courseIds: assignments.map((a) => a.courseId),
    });
  }),
);

/**
 * Actualiza la lista de cursos asignados a un mentor.
 */
app.put(
  '/api/admin/mentors/:mentorId/courses',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const mentor = await prisma.user.findUnique({
      where: { id: req.params.mentorId },
    });
    if (!mentor) {
      return res.status(404).json({ error: 'Mentor no encontrado' });
    }
    const requestedCourseIds: string[] = Array.isArray(req.body.courseIds)
      ? Array.from(new Set(req.body.courseIds.map((id: any) => String(id))))
      : [];

    const existingCourses = await prisma.course.findMany({
      where: { id: { in: requestedCourseIds } },
      select: { id: true },
    });
    const validCourseIds = existingCourses.map((c) => c.id);

    await prisma.$transaction(async (tx) => {
      await tx.courseMentor.deleteMany({
        where: { mentorId: mentor.id },
      });
      if (validCourseIds.length > 0) {
        await tx.courseMentor.createMany({
          data: validCourseIds.map((courseId) => ({
            mentorId: mentor.id,
            courseId,
          })),
          skipDuplicates: true,
        });
      }
    });

    await recordAuditEvent(req, {
      action: 'mentor.courses_updated',
      targetType: 'User',
      targetId: mentor.id,
      metadata: { mentorEmail: mentor.email, courseIds: validCourseIds },
    });

    res.json({
      success: true,
      courseIds: validCourseIds,
    });
  }),
);

/**
 * Mentores asignados a un curso específico.
 */
app.get(
  '/api/admin/courses/:courseId/mentors',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const course = await prisma.course.findUnique({
      where: { id: req.params.courseId },
      select: { id: true, title: true },
    });
    if (!course) {
      return res.status(404).json({ error: 'Curso no encontrado' });
    }
    const assignments = await prisma.courseMentor.findMany({
      where: { courseId: course.id },
      include: {
        mentor: { select: { id: true, name: true, email: true, avatarUrl: true, role: true } },
      },
    });
    res.json({
      success: true,
      course,
      mentorIds: assignments.map((a) => a.mentorId),
      mentors: assignments.map((a) => a.mentor),
    });
  }),
);

/**
 * Actualiza los mentores asignados a un curso.
 */
app.put(
  '/api/admin/courses/:courseId/mentors',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const course = await prisma.course.findUnique({
      where: { id: req.params.courseId },
    });
    if (!course) {
      return res.status(404).json({ error: 'Curso no encontrado' });
    }
    const requestedMentorIds: string[] = Array.isArray(req.body.mentorIds)
      ? Array.from(new Set(req.body.mentorIds.map((id: any) => String(id))))
      : [];

    const validMentors = await prisma.user.findMany({
      where: { id: { in: requestedMentorIds }, role: { in: ['MENTOR', 'ADMIN'] } },
      select: { id: true },
    });
    const validMentorIds = validMentors.map((m) => m.id);

    await prisma.$transaction(async (tx) => {
      await tx.courseMentor.deleteMany({
        where: { courseId: course.id },
      });
      if (validMentorIds.length > 0) {
        await tx.courseMentor.createMany({
          data: validMentorIds.map((mentorId) => ({
            courseId: course.id,
            mentorId,
          })),
          skipDuplicates: true,
        });
      }
    });

    await recordAuditEvent(req, {
      action: 'course.mentors_updated',
      targetType: 'Course',
      targetId: course.id,
      metadata: { courseTitle: course.title, mentorIds: validMentorIds },
    });

    res.json({
      success: true,
      mentorIds: validMentorIds,
    });
  }),
);

// Landing page CMS
app.get(
  '/api/public/brand',
  asyncRoute(async (_req, res) => {
    const plugins = await prisma.plugin.findMany({
      where: { id: { in: ['docentos-customizer', 'seasonal-festivities'] } },
    });
    const customizerPlugin = plugins.find((p) => p.id === 'docentos-customizer');
    const seasonalPlugin = plugins.find((p) => p.id === 'seasonal-festivities');

    const cfg = customizerPlugin ? (parsePlugin(customizerPlugin, false).config as Record<string, any>) : {};
    const seasonalCfg = seasonalPlugin ? (parsePlugin(seasonalPlugin, false).config as Record<string, any>) : {};

    res.json({
      success: true,
      brandName: cfg.customBrandName || 'DocentOS',
      campusName: cfg.customCampusName || 'DocentOS Command Center',
      logoUrl: cfg.customLogoUrl || '',
      festivities: {
        enabled: seasonalPlugin ? seasonalPlugin.enabled : true,
        mode: typeof seasonalCfg.mode === 'string' ? seasonalCfg.mode : 'auto',
        showBanner: seasonalCfg.showBanner !== false,
        showParticles: seasonalCfg.showParticles !== false,
        showFestiveHats: seasonalCfg.showFestiveHats !== false,
      },
    });
  }),
);

app.get(
  '/api/public/landing-config',
  asyncRoute(async (_req, res) => {
    res.json({ success: true, config: toLandingConfig(await getLandingRecord()) });
  }),
);

app.put(
  '/api/admin/landing-config',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    if (!req.body || typeof req.body !== 'object') return res.status(400).json({ error: 'Configuración no válida' });
    const current = toLandingConfig(await getLandingRecord());
    const merged = { ...current, ...req.body };
    const urlFields = ['heroMediaUrl', 'githubUrl', 'discordUrl', 'twitterUrl', 'linkedinUrl'];
    const linkFields = ['heroCtaLink', 'heroSecondaryCtaLink', 'bannerLinkUrl'];
    const allowHttp = config.DOCENTOS_ENV === 'development';
    if (urlFields.some((field) => merged[field] && !safeExternalUrl(merged[field], allowHttp)) ||
      linkFields.some((field) => merged[field] && !safeLandingLink(merged[field], allowHttp)) ||
      (Array.isArray(merged.testimonials) && merged.testimonials.some((item: any) => item.avatarUrl && !safeExternalUrl(item.avatarUrl, allowHttp)))) {
      return res.status(400).json({ error: 'La portada contiene una URL no permitida.' });
    }
    const savedConfig = await prisma.landingConfig.update({
      where: { id: 'singleton' },
      data: {
        heroTitle: String(merged.heroTitle),
        heroSubtitle: String(merged.heroSubtitle),
        heroMediaUrl: String(merged.heroMediaUrl),
        heroCtaText: String(merged.heroCtaText),
        heroCtaLink: String(merged.heroCtaLink),
        heroSecondaryCtaText: String(merged.heroSecondaryCtaText),
        heroSecondaryCtaLink: String(merged.heroSecondaryCtaLink),
        featuredCourseIds: JSON.stringify(merged.featuredCourseIds || []),
        bannerEnabled: Boolean(merged.bannerEnabled),
        bannerText: String(merged.bannerText),
        bannerLinkText: String(merged.bannerLinkText),
        bannerLinkUrl: String(merged.bannerLinkUrl),
        trustRating: String(merged.trustRating || ''),
        trustAudience: String(merged.trustAudience || ''),
        benefitsJson: JSON.stringify(merged.benefits || []),
        testimonialsJson: JSON.stringify(merged.testimonials || []),
        footerText: String(merged.footerText),
        githubUrl: String(merged.githubUrl),
        discordUrl: String(merged.discordUrl || ''),
        twitterUrl: String(merged.twitterUrl || ''),
        linkedinUrl: String(merged.linkedinUrl || ''),
      },
    });
    res.json({
      success: true,
      config: toLandingConfig(savedConfig),
      message: '¡Configuración de la portada actualizada exitosamente!',
    });
  }),
);

/**
 * Decide el origen de reproduccion de un video a partir de lo que escribio el
 * administrador. Acepta un enlace de Drive completo, un ID suelto o una URL de
 * reproduccion propia, y rechaza con un mensaje util lo que no sirve, en lugar
 * de guardar un enlace roto que solo se descubre al abrir el reproductor.
 */
function resolveVideoSource(
  rawDriveInput: unknown,
  rawEmbedUrl: unknown,
): { driveFileId: string; embedUrl: string; source: 'YOUTUBE' | 'GOOGLE_DRIVE' | 'EXTERNAL_URL'; mimeType: string } | { error: string } {
  const driveInput = String(rawDriveInput ?? '').trim();
  const embedInput = String(rawEmbedUrl ?? '').trim();
  const allowHttp = config.DOCENTOS_ENV === 'development';

  if (embedInput && !safeExternalUrl(embedInput, allowHttp)) {
    return { error: 'La URL de reproducción debe usar HTTPS.' };
  }

  const primary = driveInput || embedInput;
  if (!primary) {
    // Sin origen: se crea un marcador de posicion que el administrador completara.
    const placeholderId = `pending-${Date.now()}`;
    return { driveFileId: placeholderId, embedUrl: '', source: 'EXTERNAL_URL', mimeType: 'video/mp4' };
  }

  // 1. Enlace o ID de YouTube (watch, youtu.be, shorts, embed o ID de 11 caracteres)
  const ytParsed = parseVideoSource(primary);
  if (ytParsed.provider === 'youtube' && ytParsed.videoId) {
    return {
      driveFileId: ytParsed.videoId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytParsed.videoId}?autoplay=0&rel=0`,
      source: 'YOUTUBE',
      mimeType: 'video/youtube',
    };
  }
  if (!/^https?:\/\//i.test(primary) && /^[A-Za-z0-9_-]{11}$/.test(primary)) {
    return {
      driveFileId: primary,
      embedUrl: `https://www.youtube-nocookie.com/embed/${primary}?autoplay=0&rel=0`,
      source: 'YOUTUBE',
      mimeType: 'video/youtube',
    };
  }

  // 2. Enlace o ID de Google Drive
  if (driveInput) {
    const fileId = extractDriveFileId(driveInput);
    if (fileId) {
      return {
        driveFileId: fileId,
        embedUrl: embedInput || buildDriveEmbedUrl(fileId),
        source: 'GOOGLE_DRIVE',
        mimeType: 'video/mp4',
      };
    }
    if (!/^https?:\/\//i.test(driveInput)) {
      return {
        error:
          'No se reconoce el enlace o identificador de video. Pega un enlace completo de YouTube, Google Drive o una URL HTTPS válida.',
      };
    }
    if (!safeExternalUrl(driveInput, allowHttp)) {
      return { error: 'La URL de reproducción debe usar HTTPS.' };
    }
    return {
      driveFileId: `external-${Date.now()}`,
      embedUrl: ytParsed.embedUrl || driveInput,
      source: 'EXTERNAL_URL',
      mimeType: 'video/mp4',
    };
  }

  // 3. URL externa (Vimeo, Loom u otro enlace HTTPS)
  return {
    driveFileId: `external-${Date.now()}`,
    embedUrl: ytParsed.embedUrl || embedInput,
    source: 'EXTERNAL_URL',
    mimeType: 'video/mp4',
  };
}

app.post(
  '/api/admin/modules/:moduleId/videos',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const targetModule = await prisma.module.findUnique({
      where: { id: req.params.moduleId },
      include: { videos: true },
    });
    if (!targetModule) return res.status(404).json({ error: 'Módulo no encontrado' });

    const resolved = resolveVideoSource(req.body.sourceUrl ?? req.body.driveFileId, req.body.embedUrl);
    if ('error' in resolved) return res.status(400).json({ error: resolved.error });

    const video = await prisma.videoDriveLink.create({
      data: {
        moduleId: targetModule.id,
        driveFileId: resolved.driveFileId,
        title: req.body.title || 'Nuevo Video de Mentoría',
        duration: req.body.duration || '20:00',
        description: req.body.description || 'Video importado desde Google Drive.',
        mimeType: resolved.mimeType,
        embedUrl: resolved.embedUrl,
        source: resolved.source,
        // Se usa el maximo y no la cantidad: tras borrar un video intermedio, la
        // cantidad reutilizaria un `order` ya ocupado y romperia el reordenado.
        order: targetModule.videos.reduce((max, v) => Math.max(max, v.order), 0) + 1,
      },
    });
    const moduleWithVideos = await prisma.module.findUnique({
      where: { id: targetModule.id },
      include: { videos: { orderBy: { order: 'asc' } } },
    });
    res.json({ success: true, video, module: moduleWithVideos });
  }),
);

// --- LMS Course Admin Management ---
app.post(
  '/api/admin/courses/generate-cover',
  requireRole(['ADMIN', 'MENTOR']),
  securityLimits.expensive,
  asyncRoute(async (req, res) => {
    const title = String(req.body?.title || '').trim();
    if (!title) {
      return res.status(400).json({ error: 'El título del curso es necesario para generar la portada con IA.' });
    }
    const category = String(req.body?.category || 'Mentoría Elite').trim();
    const description = String(req.body?.description || '').trim();
    const coverImage = await generateCourseCoverWithAi({
      title,
      category,
      description,
    });
    res.json({
      success: true,
      coverImage,
    });
  }),
);

app.post(
  '/api/admin/courses',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const title = String(req.body.title || '').trim();
    if (!title) return res.status(400).json({ error: 'El título del curso es obligatorio.' });

    const description = String(req.body.description || '').trim();
    const category = String(req.body.category || 'Mentoría Elite').trim();
    let coverImage = String(req.body.coverImage || '').trim();
    if (isGenericCoverImage(coverImage)) {
      coverImage = await generateCourseCoverWithAi({
        title,
        category,
        description,
      });
    }

    const course = await prisma.course.create({
      data: {
        title,
        description,
        price: Math.max(0, Number(req.body.price) || 0),
        currency: String(req.body.currency || 'USD').toUpperCase(),
        published: Boolean(req.body.published),
        publishedAt: req.body.published ? new Date() : null,
        coverImage,
        category,
        isDemo: Boolean(req.body.isDemo),
        sequentialUnlock: Boolean(req.body.sequentialUnlock),
        openToAllRegistered: Boolean(req.body.openToAllRegistered),
      },
    });

    await recordAuditEvent(req, {
      action: 'course.create',
      targetType: 'Course',
      targetId: course.id,
      metadata: { title: course.title, price: course.price },
    });

    res.json({ success: true, course });
  }),
);

app.put(
  '/api/admin/courses/:courseId',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const existing = await prisma.course.findUnique({ where: { id: req.params.courseId } });
    if (!existing) return res.status(404).json({ error: 'Curso no encontrado.' });

    const published = req.body.published !== undefined ? Boolean(req.body.published) : existing.published;
    const publishedAt = published && !existing.published ? new Date() : existing.publishedAt;

    const updated = await prisma.course.update({
      where: { id: existing.id },
      data: {
        ...(req.body.title !== undefined ? { title: String(req.body.title).trim() } : {}),
        ...(req.body.description !== undefined ? { description: String(req.body.description).trim() } : {}),
        ...(req.body.price !== undefined ? { price: Math.max(0, Number(req.body.price) || 0) } : {}),
        ...(req.body.currency !== undefined ? { currency: String(req.body.currency).toUpperCase() } : {}),
        ...(req.body.coverImage !== undefined ? { coverImage: String(req.body.coverImage).trim() } : {}),
        ...(req.body.category !== undefined ? { category: String(req.body.category).trim() } : {}),
        ...(req.body.sequentialUnlock !== undefined
          ? { sequentialUnlock: Boolean(req.body.sequentialUnlock) }
          : {}),
        // "Acceso para miembros" abre el curso a mentees y personal autorizado
        // sin matrícula nominal. Solo ADMIN llega hasta aqui (requireRole).
        ...(req.body.openToAllRegistered !== undefined
          ? { openToAllRegistered: Boolean(req.body.openToAllRegistered) }
          : {}),
        published,
        publishedAt,
      },
    });

    await recordAuditEvent(req, {
      action: 'course.update',
      targetType: 'Course',
      targetId: updated.id,
      metadata: req.body,
    });

    res.json({ success: true, course: updated });
  }),
);

app.delete(
  '/api/admin/courses/:courseId',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const existing = await prisma.course.findUnique({
      where: { id: req.params.courseId },
      include: { _count: { select: { payments: true, enrollments: true, certificates: true } } },
    });
    if (!existing) return res.status(404).json({ error: 'Curso no encontrado.' });

    const force = req.query.force === 'true' || req.body?.force === true;

    if (!force) {
      if (existing._count.payments || existing._count.enrollments || existing._count.certificates) {
        return res.status(409).json({
          error: 'El curso tiene pagos, matrículas o certificados: despublícalo.',
          canForce: true,
        });
      }

      try {
        await prisma.course.delete({ where: { id: existing.id } });
      } catch (error) {
        if ((error as { code?: string }).code === 'P2003') {
          return res.status(409).json({
            error: 'El curso tiene pagos, matrículas, certificados o historial de alumnos: despublícalo.',
            canForce: true,
          });
        }
        throw error;
      }
    } else {
      // Forzar eliminación atómica purgando en cascada el progreso, notas, comentarios y relaciones
      await prisma.$transaction(async (tx) => {
        const modules = await tx.module.findMany({
          where: { courseId: existing.id },
          select: { id: true },
        });
        const moduleIds = modules.map((m) => m.id);

        const videos = await tx.videoDriveLink.findMany({
          where: { moduleId: { in: moduleIds } },
          select: { id: true },
        });
        const videoIds = videos.map((v) => v.id);

        if (videoIds.length > 0) {
          await tx.userProgress.deleteMany({ where: { videoId: { in: videoIds } } });
          await tx.videoNote.deleteMany({ where: { videoId: { in: videoIds } } });
          await tx.mentorshipComment.deleteMany({ where: { videoId: { in: videoIds } } });
          await tx.tTSGuide.deleteMany({ where: { videoId: { in: videoIds } } });
          await tx.videoDriveLink.deleteMany({ where: { id: { in: videoIds } } });
        }

        if (moduleIds.length > 0) {
          await tx.quizAttempt.deleteMany({ where: { moduleId: { in: moduleIds } } });
          await tx.moduleQuiz.deleteMany({ where: { moduleId: { in: moduleIds } } });
          await tx.meeting.deleteMany({ where: { moduleId: { in: moduleIds } } });
          await tx.tTSGuide.deleteMany({ where: { moduleId: { in: moduleIds } } });
          await tx.courseResource.deleteMany({ where: { moduleId: { in: moduleIds } } });
          await tx.module.deleteMany({ where: { id: { in: moduleIds } } });
        }

        await tx.tTSGuide.deleteMany({ where: { courseId: existing.id } });
        await tx.courseResource.deleteMany({ where: { courseId: existing.id } });
        await tx.menteeAssignment.deleteMany({ where: { courseId: existing.id } });
        await tx.meeting.deleteMany({ where: { courseId: existing.id } });
        await tx.certificate.deleteMany({ where: { courseId: existing.id } });
        await tx.courseEnrollment.deleteMany({ where: { courseId: existing.id } });
        await tx.payment.deleteMany({ where: { courseId: existing.id } });
        await tx.aIJob.updateMany({ where: { courseId: existing.id }, data: { courseId: null } });
        await tx.listeningEntry.updateMany({ where: { courseId: existing.id }, data: { courseId: null } });
        await tx.course.delete({ where: { id: existing.id } });
      });
    }

    await recordAuditEvent(req, {
      action: 'course.delete',
      targetType: 'Course',
      targetId: existing.id,
      metadata: { title: existing.title, forced: force },
    });

    res.json({ success: true, message: 'Curso eliminado exitosamente.' });
  }),
);

// --- Modules Management ---
app.post(
  '/api/admin/courses/:courseId/modules',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const title = String(req.body.title || '').trim();
    if (!title) return res.status(400).json({ error: 'El título del módulo es obligatorio.' });

    const maxOrder = await prisma.module.aggregate({
      where: { courseId: req.params.courseId },
      _max: { order: true },
    });
    const order = req.body.order !== undefined ? Number(req.body.order) : (maxOrder._max.order || 0) + 1;

    const moduleRecord = await prisma.module.create({
      data: {
        courseId: req.params.courseId,
        title,
        description: req.body.description ? String(req.body.description).trim() : null,
        order,
      },
    });

    res.json({ success: true, module: moduleRecord });
  }),
);

app.put(
  '/api/admin/modules/:moduleId',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const existing = await prisma.module.findUnique({ where: { id: req.params.moduleId } });
    if (!existing) return res.status(404).json({ error: 'Módulo no encontrado.' });

    const updated = await prisma.module.update({
      where: { id: existing.id },
      data: {
        ...(req.body.title !== undefined ? { title: String(req.body.title).trim() } : {}),
        ...(req.body.description !== undefined ? { description: String(req.body.description).trim() } : {}),
        ...(req.body.order !== undefined ? { order: Number(req.body.order) } : {}),
      },
    });

    res.json({ success: true, module: updated });
  }),
);

app.delete(
  '/api/admin/modules/:moduleId',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const existing = await prisma.module.findUnique({ where: { id: req.params.moduleId } });
    if (!existing) return res.status(404).json({ error: 'Módulo no encontrado.' });

    const force = req.query.force === 'true' || req.body?.force === true;

    if (!force) {
      try {
        await prisma.module.delete({ where: { id: existing.id } });
      } catch (error) {
        if ((error as { code?: string }).code === 'P2003') {
          return res.status(409).json({ error: 'El módulo tiene progreso de alumnos.', canForce: true });
        }
        throw error;
      }
    } else {
      // Forzar eliminación atómica del módulo y sus videos/progreso asociados
      await prisma.$transaction(async (tx) => {
        const videos = await tx.videoDriveLink.findMany({
          where: { moduleId: existing.id },
          select: { id: true },
        });
        const videoIds = videos.map((v) => v.id);

        if (videoIds.length > 0) {
          await tx.userProgress.deleteMany({ where: { videoId: { in: videoIds } } });
          await tx.videoNote.deleteMany({ where: { videoId: { in: videoIds } } });
          await tx.mentorshipComment.deleteMany({ where: { videoId: { in: videoIds } } });
          await tx.tTSGuide.deleteMany({ where: { videoId: { in: videoIds } } });
          await tx.videoDriveLink.deleteMany({ where: { id: { in: videoIds } } });
        }

        await tx.quizAttempt.deleteMany({ where: { moduleId: existing.id } });
        await tx.moduleQuiz.deleteMany({ where: { moduleId: existing.id } });
        await tx.meeting.deleteMany({ where: { moduleId: existing.id } });
        await tx.tTSGuide.deleteMany({ where: { moduleId: existing.id } });
        await tx.courseResource.deleteMany({ where: { moduleId: existing.id } });
        await tx.module.delete({ where: { id: existing.id } });
      });
    }

    await recordAuditEvent(req, {
      action: 'module.delete',
      targetType: 'Module',
      targetId: existing.id,
      metadata: { title: existing.title, forced: force },
    });

    res.json({ success: true, message: 'Módulo eliminado exitosamente.' });
  }),
);

// --- Quizzes & Module Assessments (Plugin interactive-quizzes) ---
// El listado completo solo lo consumen el panel del mentor y el gestor de
// cursos. Sin guardia devolvia todos los examenes del sistema —con la
// respuesta correcta de cada pregunta— a cualquiera que supiera la ruta.
app.get(
  '/api/quizzes/all',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (_req, res) => {
    const quizzes = await getAllStoredQuizzes();
    res.json({ success: true, quizzes });
  }),
);

app.post(
  '/api/quizzes/audit-repair',
  requireRole(['ADMIN']),
  securityLimits.expensive,
  asyncRoute(async (req, res) => {
    const dryRun = req.body.dryRun !== false;
    const summary = await auditAndRepairAllQuizzes({ dryRun });
    if (!dryRun && req.user) {
      await recordAuditEvent(req, {
        action: 'quizzes.repaired',
        targetType: 'System',
        targetId: 'all',
        metadata: {
          repairedQuestionsCount: summary.inconsistentQuestionsCount,
          repairedModulesCount: summary.repairedModulesCount,
        },
      });
    }
    res.json({ success: true, summary });
  }),
);

// Solo el recuento de preguntas por modulo. Es lo que necesita el temario
// para anunciar el examen y el candado para saber que modulos evaluan, sin
// que las respuestas correctas bajen al navegador antes de tiempo.
app.get(
  '/api/courses/:courseId/quiz-summary',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    if (!(await userHasCourseAccess(req.user, req.params.courseId))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }
    const counts = await getQuizCountsByCourse(req.params.courseId);
    res.json({ success: true, counts });
  }),
);

app.get(
  '/api/courses/:courseId/quiz-attempts',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    if (!(await userHasCourseAccess(req.user, req.params.courseId))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }
    const attempts = await prisma.quizAttempt.findMany({
      where: { userId: req.user!.id, module: { courseId: req.params.courseId } },
      select: { moduleId: true, scorePercentage: true, passed: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, attempts });
  }),
);

app.get(
  '/api/modules/:moduleId/quiz',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    // El modulo hereda los permisos de su curso, igual que los videos y los
    // recursos. Administracion y mentoria entran siempre, porque son quienes
    // editan el examen desde el gestor.
    const esPersonal = req.user?.role === 'ADMIN' || req.user?.role === 'MENTOR';
    if (!esPersonal && !(await userHasModuleAccess(req.user, req.params.moduleId))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }
    const questions = await getQuizByModuleId(req.params.moduleId);
    if (esPersonal) {
      return res.json({
        success: true,
        questions,
        bankSize: questions.length,
        attemptCycle: 1,
      });
    }
    const attemptsCount = await prisma.quizAttempt.count({
      where: { userId: req.user!.id, moduleId: req.params.moduleId },
    });
    const selected = selectRotatingQuizQuestions(
      questions,
      attemptsCount,
      `${req.user!.id}:${req.params.moduleId}`,
      DEFAULT_ROTATING_QUIZ_SIZE,
    );
    res.set('Cache-Control', 'no-store').json({
      success: true,
      questions: selected.map(({ correctIndex, explanation, ...question }) => question),
      bankSize: questions.length,
      attemptCycle: attemptsCount + 1,
    });
  }),
);

async function computeModuleReinforcement(
  moduleId: string,
  answers: Record<string, number> | Record<number, number>,
  scorePercentage: number,
  passingScore: number,
  questionIds?: string[] | null,
): Promise<QuizReinforcementPlan | null> {
  const bank = await getQuizByModuleId(moduleId);
  if (bank.length === 0) return null;
  let questions = bank;
  if (Array.isArray(questionIds) && questionIds.length > 0) {
    const byId = new Map(bank.map((q) => [q.id, q]));
    const resolved = questionIds.map((id) => byId.get(id)).filter((q): q is (typeof bank)[number] => Boolean(q));
    if (resolved.length > 0) questions = resolved;
  }
  const lessons = await prisma.videoDriveLink.findMany({
    where: { moduleId },
    select: { id: true, order: true, title: true },
    orderBy: { order: 'asc' },
  });
  return buildQuizReinforcementPlan({
    questions,
    answers,
    lessons,
    scorePercentage,
    passingScore,
  });
}

app.get(
  '/api/modules/:moduleId/quiz/attempt-status',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const moduleId = req.params.moduleId;
    if (!(await userHasModuleAccess(req.user, moduleId))) return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    const settings = await loadQuizSettings();
    const passingScore = typeof settings.passingScore === 'number' && settings.passingScore > 0 && settings.passingScore <= 100
      ? settings.passingScore : 80;
    const userId = req.user!.id;
    const status = await prisma.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}), hashtext(${moduleId}))`;
      return getQuizAttemptStatus(tx, userId, moduleId, settings);
    });
    let reinforcement: QuizReinforcementPlan | null = null;
    if (!status.passed && status.attemptsUsed > 0) {
      const lastAttempt = await prisma.quizAttempt.findFirst({
        where: { userId, moduleId },
        orderBy: { createdAt: 'desc' },
        select: { answersJson: true, scorePercentage: true },
      });
      if (lastAttempt) {
        const payload = parseStoredAttemptPayload(lastAttempt.answersJson || '{}');
        reinforcement = await computeModuleReinforcement(
          moduleId,
          payload.answers,
          lastAttempt.scorePercentage,
          passingScore,
          payload.questionIds,
        );
      }
    }
    res.set('Cache-Control', 'no-store').json({ ...status, reinforcement });
  }),
);

app.post(
  '/api/modules/:moduleId/quiz/attempts',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const moduleId = req.params.moduleId;
    if (!(await userHasModuleAccess(req.user, moduleId))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }
    const bank = await getQuizByModuleId(moduleId);
    if (bank.length === 0) return res.status(404).json({ error: 'El módulo no tiene examen.' });
    let questions = bank;
    let submittedQuestionIds: string[] | null = null;
    if (req.body?.questionIds !== undefined) {
      const rawIds = req.body.questionIds;
      const minExpected = Math.min(DEFAULT_ROTATING_QUIZ_SIZE, bank.length);
      if (!Array.isArray(rawIds) || rawIds.length < minExpected || rawIds.length > bank.length) {
        return res.status(400).json({ error: 'Selección de preguntas inválida.' });
      }
      const byId = new Map(bank.map((q) => [q.id, q]));
      const seen = new Set<string>();
      const resolved: typeof bank = [];
      for (const id of rawIds) {
        if (typeof id !== 'string' || seen.has(id) || !byId.has(id)) {
          return res.status(400).json({ error: 'Selección de preguntas inválida.' });
        }
        seen.add(id);
        resolved.push(byId.get(id)!);
      }
      questions = resolved;
      submittedQuestionIds = rawIds;
    }
    const answers = req.body?.answers;
    if (!answers || typeof answers !== 'object' || Array.isArray(answers) ||
      Object.entries(answers).some(([key, value]) =>
        !/^(0|[1-9]\d*)$/.test(key) || Number(key) >= questions.length ||
        !Number.isInteger(value) || (value as number) < 0 || (value as number) >= questions[Number(key)].options.length)) {
      return res.status(400).json({ error: 'Respuestas inválidas.' });
    }
    const settings = await loadQuizSettings();
    const passingScore = typeof settings.passingScore === 'number' && settings.passingScore > 0 && settings.passingScore <= 100
      ? settings.passingScore : 80;
    const userId = req.user!.id;
    const result = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}), hashtext(${moduleId}))`;
      const now = new Date();
      const before = await getQuizAttemptStatus(tx, userId, moduleId, settings, now);
      if (before.passed) return { alreadyPassed: true, passed: true, attemptStatus: before };
      if (before.retryAfterSeconds > 0) return { blocked: true, attemptStatus: before };
      const correctCount = questions.reduce((count, question, index) => count + (answers[index] === question.correctIndex ? 1 : 0), 0);
      const scorePercentage = Math.round(correctCount / questions.length * 100);
      const passed = scorePercentage >= passingScore;
      const used = before.attemptsUsed + 1;
      const cooldownUntil = !passed && used >= settings.maxAttempts
        ? cooldownDeadline(now, settings.cooldownMinMinutes, settings.cooldownMaxMinutes) : null;
      await tx.quizAttempt.create({
        data: {
          userId,
          moduleId,
          scorePercentage,
          passed,
          answersJson: serializeAttemptPayload(answers, submittedQuestionIds),
          cooldownUntil,
          createdAt: now,
        },
      });
      const attemptStatus = await getQuizAttemptStatus(tx, userId, moduleId, settings, now);
      return {
        scorePercentage, passed, attemptsLeft: attemptStatus.initialAttemptsRemaining, attemptStatus,
        // Failed retries do not disclose the answer key: there is no final failed attempt anymore.
        ...(passed ? {
          correctIndexes: Object.fromEntries(questions.map((question, index) => [index, question.correctIndex])),
          explanations: Object.fromEntries(questions.map((question, index) => [index, question.explanation])),
        } : {}),
      };
    });
    if ('blocked' in result) {
      return res.set('Retry-After', String(result.attemptStatus.retryAfterSeconds)).status(429).json({
        error: 'Debes esperar antes del próximo intento.', ...result.attemptStatus, attemptStatus: result.attemptStatus,
      });
    }
    if ('alreadyPassed' in result) return res.status(409).json({ error: 'Este examen ya está aprobado.', attemptStatus: result.attemptStatus });
    let reinforcement: QuizReinforcementPlan | null = null;
    if (result.passed) {
      const modulo = await prisma.module.findUnique({ where: { id: moduleId }, select: { courseId: true } });
      if (modulo) await calculateCourseProgress(userId, modulo.courseId);
    } else {
      reinforcement = await computeModuleReinforcement(
        moduleId,
        answers,
        result.scorePercentage,
        passingScore,
        submittedQuestionIds,
      );
    }
    res.json({
      ...result,
      reinforcement,
      attemptStatus: { ...result.attemptStatus, reinforcement },
    });
  }),
);

app.put(
  '/api/modules/:moduleId/quiz',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const { questions } = req.body;
    if (!Array.isArray(questions)) {
      return res.status(400).json({ error: 'Formato de preguntas inválido. Se espera un arreglo.' });
    }
    const saved = await saveQuizForModule(req.params.moduleId, questions);
    if (req.user!.role === 'MENTOR') await recordAuditEvent(req, {
      action: 'quiz.updated', targetType: 'Module', targetId: req.params.moduleId,
    });
    res.json({ success: true, questions: saved, message: 'Evaluación guardada exitosamente.' });
  }),
);

app.post(
  '/api/modules/:moduleId/quiz/generate',
  requireRole(['ADMIN', 'MENTOR']),
  securityLimits.expensive,
  asyncRoute(async (req, res) => {
    const count = typeof req.body.count === 'number' ? req.body.count : 4;
    try {
      const generated = await generateModuleQuizWithAi(req.params.moduleId, count);
      res.json({ success: true, questions: generated, message: 'Examen generado con IA exitosamente.' });
    } catch (err: any) {
      logger.error('Error al generar examen con IA', { error: String(err) });
      res.status(500).json({ error: err.message || 'Error al generar examen con IA' });
    }
  }),
);

app.delete(
  '/api/modules/:moduleId/quiz',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    await deleteQuizForModule(req.params.moduleId);
    if (req.user!.role === 'MENTOR') await recordAuditEvent(req, {
      action: 'quiz.deleted', targetType: 'Module', targetId: req.params.moduleId,
    });
    res.json({ success: true, message: 'Evaluación eliminada del módulo.' });
  }),
);

// --- Videos Management ---
app.put(
  '/api/admin/videos/:videoId',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const existing = await prisma.videoDriveLink.findUnique({ where: { id: req.params.videoId } });
    if (!existing) return res.status(404).json({ error: 'Video no encontrado.' });

    // El origen se renormaliza igual que al crear, para que corregir un enlace
    // roto desde la ficha del video baste para dejarlo reproducible.
    let sourceUpdate: { driveFileId: string; embedUrl: string; source: 'YOUTUBE' | 'GOOGLE_DRIVE' | 'EXTERNAL_URL'; mimeType: string } | null = null;
    if (req.body.sourceUrl !== undefined || req.body.driveFileId !== undefined || req.body.embedUrl !== undefined) {
      const resolved = resolveVideoSource(
        req.body.sourceUrl !== undefined
          ? req.body.sourceUrl
          : req.body.driveFileId !== undefined
            ? req.body.driveFileId
            : '',
        req.body.embedUrl !== undefined ? req.body.embedUrl : '',
      );
      if ('error' in resolved) return res.status(400).json({ error: resolved.error });
      sourceUpdate = resolved;
    }

    const sourceChanged = Boolean(
      sourceUpdate &&
        (sourceUpdate.driveFileId !== existing.driveFileId || sourceUpdate.embedUrl !== existing.embedUrl),
    );

    const updated = await prisma.videoDriveLink.update({
      where: { id: existing.id },
      data: {
        ...(req.body.title !== undefined ? { title: String(req.body.title).trim() } : {}),
        ...(req.body.description !== undefined ? { description: String(req.body.description).trim() } : {}),
        ...(req.body.duration !== undefined ? { duration: String(req.body.duration).trim() } : {}),
        ...(sourceUpdate
          ? {
              driveFileId: sourceUpdate.driveFileId,
              embedUrl: sourceUpdate.embedUrl,
              mimeType: sourceUpdate.mimeType,
              source: req.body.source !== undefined ? req.body.source : sourceUpdate.source,
            }
          : req.body.source !== undefined
            ? { source: req.body.source }
            : {}),
        ...(sourceChanged ? { mediaDurationSeconds: null, mediaDurationSource: null } : {}),
        ...(req.body.order !== undefined ? { order: Number(req.body.order) } : {}),
      },
    });

    if (req.user!.role === 'MENTOR') await recordAuditEvent(req, {
      action: 'video.updated', targetType: 'VideoDriveLink', targetId: updated.id,
    });

    res.json({ success: true, video: updated });
  }),
);

app.delete(
  '/api/admin/videos/:videoId',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const existing = await prisma.videoDriveLink.findUnique({ where: { id: req.params.videoId } });
    if (!existing) return res.status(404).json({ error: 'Video no encontrado.' });

    const force = req.query.force === 'true' || req.body?.force === true;

    if (!force) {
      try {
        await prisma.videoDriveLink.delete({ where: { id: existing.id } });
      } catch (error) {
        if ((error as { code?: string }).code === 'P2003') {
          return res.status(409).json({ error: 'El video tiene progreso de alumnos.', canForce: true });
        }
        throw error;
      }
    } else {
      // Forzar eliminación atómica purgando progreso, notas y comentarios
      await prisma.$transaction(async (tx) => {
        await tx.userProgress.deleteMany({ where: { videoId: existing.id } });
        await tx.videoNote.deleteMany({ where: { videoId: existing.id } });
        await tx.mentorshipComment.deleteMany({ where: { videoId: existing.id } });
        await tx.tTSGuide.deleteMany({ where: { videoId: existing.id } });
        await tx.videoDriveLink.delete({ where: { id: existing.id } });
      });
    }

    await recordAuditEvent(req, {
      action: 'video.delete',
      targetType: 'VideoDriveLink',
      targetId: existing.id,
      metadata: { title: existing.title, forced: force },
    });

    res.json({ success: true, message: 'Video eliminado exitosamente.' });
  }),
);

// --- Course Resources Management ---
app.post(
  '/api/admin/courses/:courseId/resources',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const title = String(req.body.title || '').trim();
    const privateUrl = String(req.body.privateUrl || '').trim();
    if (!title || !safeExternalUrl(privateUrl, config.DOCENTOS_ENV === 'development')) {
      return res.status(400).json({ error: 'El título y la URL privada del recurso son obligatorios.' });
    }

    // Una lección pertenece a un módulo del curso: de ella se deduce el módulo.
    const lessonId = req.body.videoId ? String(req.body.videoId) : null;
    let moduleId: string | null = req.body.moduleId || null;
    if (lessonId) {
      const lesson = await prisma.videoDriveLink.findFirst({
        where: { id: lessonId, module: { courseId: req.params.courseId } },
        select: { moduleId: true },
      });
      if (!lesson) return res.status(400).json({ error: 'La lección no pertenece a este curso.' });
      moduleId = lesson.moduleId;
    }

    const resource = await prisma.courseResource.create({
      data: {
        courseId: req.params.courseId,
        moduleId,
        videoId: lessonId,
        title,
        description: req.body.description ? String(req.body.description).trim() : null,
        kind: req.body.kind || 'FILE',
        source: req.body.source || 'EXTERNAL_URL',
        privateUrl,
        mimeType: req.body.mimeType || 'application/octet-stream',
        sizeBytes: req.body.sizeBytes ? BigInt(req.body.sizeBytes) : null,
        order: Number(req.body.order) || 1,
      },
    });

    res.json({
      success: true,
      resource: {
        ...resource,
        sizeBytes: resource.sizeBytes ? String(resource.sizeBytes) : null,
      },
    });
  }),
);

app.put(
  '/api/admin/courses/:courseId/resources/:resourceId',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const existing = await prisma.courseResource.findFirst({ where: { id: req.params.resourceId, courseId: req.params.courseId } });
    if (!existing) return res.status(404).json({ error: 'Recurso no encontrado.' });
    const privateUrl = req.body.privateUrl === undefined ? existing.privateUrl : String(req.body.privateUrl).trim();
    if (!safeExternalUrl(privateUrl, config.DOCENTOS_ENV === 'development')) {
      return res.status(400).json({ error: 'URL privada del recurso no permitida.' });
    }
    // `videoId: null` quita la asignación a lección (queda en su módulo).
    let placement: { videoId: string | null; moduleId?: string | null } | null = null;
    if (req.body.videoId !== undefined) {
      if (req.body.videoId === null || req.body.videoId === '') {
        placement = { videoId: null };
      } else {
        const lesson = await prisma.videoDriveLink.findFirst({
          where: { id: String(req.body.videoId), module: { courseId: req.params.courseId } },
          select: { id: true, moduleId: true },
        });
        if (!lesson) return res.status(400).json({ error: 'La lección no pertenece a este curso.' });
        placement = { videoId: lesson.id, moduleId: lesson.moduleId };
      }
    }
    const resource = await prisma.courseResource.update({
      where: { id: existing.id },
      data: {
        ...(placement ?? {}),
        ...(req.body.title !== undefined ? { title: String(req.body.title).trim() } : {}),
        ...(req.body.description !== undefined ? { description: String(req.body.description).trim() } : {}),
        privateUrl,
      },
    });
    res.json({ success: true, resource: { ...resource, sizeBytes: resource.sizeBytes ? String(resource.sizeBytes) : null } });
  }),
);

app.delete(
  '/api/admin/resources/:resourceId',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const existing = await prisma.courseResource.findUnique({ where: { id: req.params.resourceId } });
    if (!existing) return res.status(404).json({ error: 'Recurso no encontrado.' });

    await prisma.courseResource.delete({ where: { id: existing.id } });
    res.json({ success: true, message: 'Recurso eliminado exitosamente.' });
  }),
);

// --- Enrollments Admin Management ---
app.get(
  '/api/admin/enrollments',
  requireRole(['ADMIN']),
  asyncRoute(async (_req, res) => {
    const enrollments = await prisma.courseEnrollment.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        course: { select: { id: true, title: true, price: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      enrollments: enrollments.map((e) => ({
        id: e.id,
        userId: e.userId,
        userName: e.user.name,
        userEmail: e.user.email,
        courseId: e.courseId,
        courseTitle: e.course.title,
        status: e.status,
        source: e.source,
        accessExpiresAt: e.accessExpiresAt?.toISOString() || null,
        completedAt: e.completedAt?.toISOString() || null,
        createdAt: e.createdAt.toISOString(),
      })),
    });
  }),
);

app.post(
  '/api/admin/enrollments',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const { userId, courseId, status = 'ACTIVE', source = 'ADMIN', accessExpiresAt } = req.body;
    if (!userId || !courseId) {
      return res.status(400).json({ error: 'userId y courseId son obligatorios.' });
    }

    const enrollment = await prisma.courseEnrollment.upsert({
      where: { userId_courseId: { userId, courseId } },
      create: {
        userId,
        courseId,
        status,
        source,
        accessExpiresAt: accessExpiresAt ? new Date(accessExpiresAt) : null,
      },
      update: {
        status,
        source,
        accessExpiresAt: accessExpiresAt ? new Date(accessExpiresAt) : null,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, title: true } },
      },
    });

    await recordAuditEvent(req, {
      action: 'enrollment.create_or_update',
      targetType: 'CourseEnrollment',
      targetId: enrollment.id,
      metadata: { userId, courseId, status, source },
    });

    res.json({ success: true, enrollment });
  }),
);

app.put(
  '/api/admin/enrollments/:id/status',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const status = req.body.status;
    if (!['ACTIVE', 'COMPLETED', 'REVOKED', 'EXPIRED'].includes(status)) {
      return res.status(400).json({ error: 'Estado de matrícula no válido.' });
    }

    const enrollment = await prisma.courseEnrollment.update({
      where: { id: req.params.id },
      data: { status },
      include: {
        user: { select: { id: true, name: true } },
        course: { select: { id: true, title: true } },
      },
    });

    await recordAuditEvent(req, {
      action: 'enrollment.status_change',
      targetType: 'CourseEnrollment',
      targetId: enrollment.id,
      metadata: { newStatus: status },
    });

    res.json({ success: true, enrollment });
  }),
);


// AI YouTube Course Builder Endpoints
// ─────────────────────────────────────────────────────────────────────────────

// Iniciar flujo OAuth 2.0 con YouTube
app.get(
  '/api/youtube/auth',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    try {
      const state = randomBytes(32).toString('base64url');

      const redirectUri =
        typeof req.query.redirectUri === 'string' && req.query.redirectUri.trim()
          ? req.query.redirectUri.trim()
          : undefined;

      const authUrl = generateAuthUrl(state, redirectUri);
      await prisma.oAuthState.create({
        data: { userId: req.user!.id, stateHash: hashSessionToken(state), expiresAt: new Date(Date.now() + 10 * 60_000), redirectUri },
      });

      if (req.query.format === 'json' || req.xhr || req.headers.accept?.includes('application/json')) {
        return res.json({ authUrl, url: authUrl });
      }

      res.redirect(authUrl);
    } catch (err: any) {
      logger.error('youtube.auth.error', { error: err.message });
      res.status(err instanceof YouTubeError ? err.statusCode : 500).json({
        error: err.message || 'Error al iniciar autenticación con YouTube.',
        code: err.code || 'UNKNOWN',
      });
    }
  }),
);

// Callback de OAuth 2.0 desde Google
app.get(
  '/api/youtube/callback',
  asyncRoute(async (req, res) => {
    const code = String(req.query.code || '').trim();
    const state = String(req.query.state || '').trim();
    const errorParam = req.query.error;

    const oauthState = state ? await prisma.oAuthState.findUnique({ where: { stateHash: hashSessionToken(state) } }) : null;
    if (!oauthState || oauthState.usedAt || oauthState.expiresAt <= new Date()) {
      return res.status(401).json({ error: 'Estado OAuth inválido o caducado.' });
    }
    if (req.user && req.user.id !== oauthState.userId) {
      return res.status(403).json({ error: 'La sesión no coincide con la autorización de YouTube.' });
    }
    const claimed = await prisma.oAuthState.updateMany({
      where: { id: oauthState.id, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (claimed.count !== 1) return res.status(401).json({ error: 'Estado OAuth ya utilizado.' });

    if (errorParam) {
      logger.warn('youtube.oauth.cancelled', { error: String(errorParam) });
      return res.redirect('/mentor/dashboard?tab=youtube-builder&youtube=cancelled');
    }
    if (!code) return res.status(400).json({ error: 'Falta el código de autorización de Google.' });

    try {
      await handleOAuthCallback(code, oauthState.userId, oauthState.redirectUri ?? undefined);
      res.redirect('/mentor/dashboard?tab=youtube-builder&youtube=connected');
    } catch (err: any) {
      logger.error('youtube.oauth.callback_error', { error: err.message });
      res.redirect(`/mentor/dashboard?tab=youtube-builder&youtube_error=${encodeURIComponent(err.message)}`);
    }
  }),
);

// Estado de conexión del mentor con YouTube
app.get(
  '/api/youtube/status',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const status = await getConnectionStatus(req.user!.id);
    res.json(status);
  }),
);

// Desconectar cuenta de YouTube
app.delete(
  '/api/youtube/connection',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const disconnected = await disconnectConnection(req.user!.id);
    res.json({ success: disconnected });
  }),
);

// Importar una playlist desde YouTube (URL o ID)
app.post(
  '/api/youtube/playlists/import',
  requireRole(['ADMIN', 'MENTOR']),
  securityLimits.expensive,
  asyncRoute(async (req, res) => {
    const playlistUrl = String(req.body.playlistUrl || req.body.url || '').trim();
    if (!playlistUrl) {
      return res.status(400).json({ error: 'Debes proporcionar la URL o ID de la playlist de YouTube.' });
    }

    try {
      const playlist = await importPlaylist(req.user!.id, playlistUrl);
      res.json({ success: true, playlist });
    } catch (err: any) {
      logger.warn('youtube.import.failed', { userId: req.user!.id, error: err.message });
      const statusCode = err instanceof YouTubeError ? err.statusCode : 400;
      res.status(statusCode).json({
        error: err.message || 'Error al importar la playlist de YouTube.',
        code: err.code || 'UNKNOWN',
      });
    }
  }),
);

// Buscar videos en YouTube por término o título + palabras clave
app.post(
  '/api/youtube/search/videos',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const rawQuery = String(req.body.query || '').trim();
    const title = String(req.body.title || '').trim();
    const keywords = String(req.body.keywords || '').trim();
    const query = rawQuery || [title, keywords].filter(Boolean).join(' ');

    if (!query) {
      return res.status(400).json({ error: 'Debes proporcionar un título o palabras clave para buscar videos.' });
    }

    const maxResults = typeof req.body.maxResults === 'number' ? req.body.maxResults : 15;

    try {
      const videos = await searchYouTubeVideos(req.user!.id, query, maxResults);
      res.json({ success: true, videos, count: videos.length });
    } catch (err: any) {
      logger.warn('youtube.search.videos.failed', { userId: req.user!.id, error: err.message });
      const statusCode = err instanceof YouTubeError ? err.statusCode : 400;
      res.status(statusCode).json({
        error: err.message || 'Error al buscar videos en YouTube.',
        code: err.code || 'UNKNOWN',
      });
    }
  }),
);

// Buscar playlists en YouTube por término de búsqueda
app.post(
  '/api/youtube/search/playlists',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const query = String(req.body.query || req.body.title || '').trim();
    if (!query) {
      return res.status(400).json({ error: 'Debes proporcionar un término para buscar playlists.' });
    }

    const maxResults = typeof req.body.maxResults === 'number' ? req.body.maxResults : 10;

    try {
      const playlists = await searchYouTubePlaylists(req.user!.id, query, maxResults);
      res.json({ success: true, playlists, count: playlists.length });
    } catch (err: any) {
      logger.warn('youtube.search.playlists.failed', { userId: req.user!.id, error: err.message });
      const statusCode = err instanceof YouTubeError ? err.statusCode : 400;
      res.status(statusCode).json({
        error: err.message || 'Error al buscar playlists en YouTube.',
        code: err.code || 'UNKNOWN',
      });
    }
  }),
);

// Listar playlists importadas por el usuario actual
app.get(
  '/api/youtube/playlists',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const playlists = await listUserPlaylists(req.user!.id);
    res.json({ playlists });
  }),
);

// Obtener detalle de playlist con sus videos
app.get(
  '/api/youtube/playlists/:id',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    try {
      const playlist = await getPlaylistWithVideos(req.params.id, req.user!.id);
      res.json({ playlist });
    } catch (err: any) {
      const statusCode = err instanceof YouTubeError ? err.statusCode : 404;
      res.status(statusCode).json({ error: err.message });
    }
  }),
);

// Actualizar selección y orden de videos de una playlist
app.patch(
  '/api/youtube/playlists/:id/videos',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const updates = Array.isArray(req.body.updates) ? req.body.updates : [];
    try {
      const playlist = await updateVideosSelection(req.params.id, req.user!.id, updates);
      res.json({ success: true, playlist });
    } catch (err: any) {
      const statusCode = err instanceof YouTubeError ? err.statusCode : 400;
      res.status(statusCode).json({ error: err.message });
    }
  }),
);

// Iniciar generación de curso con IA a partir de videos
app.post(
  '/api/youtube/ai-generate',
  requireRole(['ADMIN', 'MENTOR']),
  securityLimits.expensive,
  asyncRoute(async (req, res) => {
    const { playlistId, courseRequest, videos, courseTitle } = req.body;
    if (!videos || !Array.isArray(videos) || videos.length === 0) {
      return res.status(400).json({ error: 'Debes seleccionar al menos un video para generar el curso.' });
    }

    try {
      const job = await createAiJob(
        req.user!.id,
        playlistId || null,
        String(courseRequest || '').trim(),
        videos,
        typeof courseTitle === 'string' ? courseTitle.trim() : undefined,
      );
      res.json({ success: true, job });
    } catch (err: any) {
      logger.error('youtube.ai-generate.failed', { error: err.message });
      res.status(err instanceof AiJobError ? 400 : 500).json({ error: err.message });
    }
  }),
);

// Consultar progreso/resultado de un trabajo de IA
app.get(
  '/api/youtube/ai-jobs/:id',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    try {
      const job = await getAiJobStatus(req.params.id, req.user!.id);
      res.json({ job });
    } catch (err: any) {
      res.status(err instanceof AiJobError ? 404 : 500).json({ error: err.message });
    }
  }),
);

// Aplicar el resultado generado/editado como un Curso BORRADOR o PUBLICADO en DocentOS
app.post(
  '/api/youtube/ai-apply/:id',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    try {
      const result = await applyJobToDraftCourse(
        req.params.id,
        req.user!.id,
        req.body.customCourseData,
        Boolean(req.body.publishImmediately),
      );
      res.json(result);
    } catch (err: any) {
      logger.error('youtube.ai-apply.failed', { error: err.message });
      res.status(err instanceof AiJobError ? 400 : 500).json({ error: err.message });
    }
  }),
);

// Publicar o alternar estado de un curso generado por el mentor
app.post(
  '/api/youtube/courses/:id/publish',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const course = await prisma.course.findUnique({
      where: { id: req.params.id },
    });

    if (!course) {
      return res.status(404).json({ error: 'Curso no encontrado.' });
    }
    const targetPublished = req.body?.published !== undefined ? Boolean(req.body.published) : true;
    if (req.user!.role === 'MENTOR') {
      const ownDraft = await prisma.aIJob.findFirst({
        where: { courseId: course.id, userId: req.user!.id }, select: { id: true },
      });
      if (!ownDraft) return res.status(403).json({ error: 'Solo puedes publicar o modificar un borrador generado por ti.' });
    }

    const updated = await prisma.course.update({
      where: { id: req.params.id },
      data: {
        published: targetPublished,
        publishedAt: targetPublished ? (course.publishedAt || new Date()) : course.publishedAt,
      },
    });

    logger.info('youtube.course_published', { courseId: updated.id, userId: req.user!.id, published: updated.published });
    res.json({ success: true, courseId: updated.id, published: updated.published });
  }),
);

// TTS guides and feedback
app.get(
  '/api/tts-guides',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    if (req.query.videoId && !(await userHasVideoAccess(req.user, String(req.query.videoId)))) {
      return res.status(403).json({ error: 'No tienes acceso a este contenido.' });
    }
    if (req.query.courseId && !(await userHasCourseAccess(req.user, String(req.query.courseId)))) {
      return res.status(403).json({ error: 'No tienes acceso a este curso.' });
    }
    if (!req.query.videoId && !req.query.courseId && !['ADMIN', 'MENTOR'].includes(req.user!.role)) {
      return res.status(403).json({ error: 'Debes indicar un curso o video autorizado.' });
    }
    const where = req.query.videoId
      ? { videoId: String(req.query.videoId) }
      : req.query.courseId
        ? { courseId: String(req.query.courseId) }
        : {};
    const guides = await prisma.tTSGuide.findMany({ where, orderBy: { createdAt: 'desc' } });
    res.json({ guides: guides.map((guide) => ({ ...guide, createdAt: guide.createdAt.toISOString() })) });
  }),
);

app.post(
  '/api/tts-guides',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const scriptText = String(req.body.scriptText || '').trim();
    if (!scriptText) return res.status(400).json({ error: 'El texto del guion de la guía es obligatorio' });
    const guide = await prisma.tTSGuide.create({
      data: {
        courseId: req.body.courseId || 'course-giantucchi-mastery',
        moduleId: req.body.moduleId || 'module-1',
        videoId: req.body.videoId || 'video-1a',
        title: req.body.title || 'Guía Gamificada de Mentoría',
        scriptText,
        voiceId: req.body.voiceId || 'es-ES-Carlos',
        voiceSpeed: Number(req.body.voiceSpeed) || 1,
        mentorName: req.user!.name || 'Giantucchi',
        avatarUrl: req.user!.avatarUrl || ADMIN_AVATAR,
        xpReward: Number(req.body.xpReward) || 50,
      },
    });
    res.json({
      success: true,
      guide: { ...guide, createdAt: guide.createdAt.toISOString() },
      message: '¡Guía de mentoría TTS generada y guardada con éxito!',
    });
  }),
);

app.delete(
  '/api/tts-guides/:id',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const existing = await prisma.tTSGuide.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Guía no encontrada' });
    await prisma.tTSGuide.delete({ where: { id: existing.id } });
    res.json({ success: true, message: 'Guía eliminada correctamente' });
  }),
);

/**
 * La opinion que se pide al terminar el recorrido de bienvenida. Comparte tabla
 * con los testimonios de la portada, asi que respeta la misma regla: una por
 * persona. Antes creaba una fila cada vez y quien repetia el recorrido dejaba
 * duplicados que luego habia que moderar dos veces.
 */
app.post(
  '/api/feedback',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const datos = {
      rating: Math.min(5, Math.max(1, Number(req.body.rating) || 5)),
      comment: String(req.body.comment || '').slice(0, TESTIMONIAL_MAX_CHARS),
    };
    const previo = await prisma.feedback.findFirst({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
    });
    const feedback = previo
      ? await prisma.feedback.update({
        where: { id: previo.id },
        data: { ...datos, status: 'PENDING', moderatedAt: null },
        include: { user: true },
      })
      : await prisma.feedback.create({
        data: { userId: req.user!.id, ...datos },
        include: { user: true },
      });
    res.json({
      success: true,
      feedback: {
        id: feedback.id,
        userId: feedback.userId,
        userName: feedback.user.name,
        rating: feedback.rating,
        comment: feedback.comment,
        createdAt: feedback.createdAt.toISOString(),
      },
      message: '¡Gracias por tu opinión!',
    });
  }),
);

app.get(
  '/api/feedback',
  requireRole(['ADMIN']),
  asyncRoute(async (_req, res) => {
    const feedback = await prisma.feedback.findMany({ include: { user: true }, orderBy: { createdAt: 'desc' } });
    res.json({
      feedback: feedback.map((item) => ({
        id: item.id,
        userId: item.userId,
        userName: item.user.name,
        rating: item.rating,
        comment: item.comment,
        status: item.status,
        createdAt: item.createdAt.toISOString(),
      })),
    });
  }),
);

// --- Testimonios de la portada --------------------------------------------
//
// Antes eran un JSON que se escribia a mano en el editor de portada. Ahora los
// escriben las personas que usan la plataforma y alguien de administracion los
// aprueba antes de que se vean.

/**
 * Lo que pinta la portada. Es publico y sin sesion: solo lo aprobado, y solo
 * los campos que se enseñan.
 */
app.get(
  '/api/testimonials',
  asyncRoute(async (_req, res) => {
    const items = await prisma.feedback.findMany({
      where: { status: 'APPROVED', comment: { not: '' } },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
      take: TESTIMONIAL_PUBLIC_LIMIT,
    });
    res.json({ testimonials: items.map(toPublicTestimonial) });
  }),
);

/**
 * El testimonio de quien pregunta, en cualquier estado. Lo usa el formulario
 * de la portada para saber si ya escribio y si esta esperando aprobacion.
 */
app.get(
  '/api/testimonials/mine',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const mine = await prisma.feedback.findFirst({
      where: { userId: req.user!.id },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ testimonial: mine ? toModerationTestimonial(mine) : null });
  }),
);

/**
 * Dejar o corregir la propia opinion. Una por persona: si ya habia una se
 * reescribe, para que nadie llene la portada a base de repetirse.
 *
 * Reescribir devuelve el testimonio a PENDING aunque ya estuviera aprobado; si
 * no, se podria colar cualquier texto editando uno ya publicado.
 */
app.post(
  '/api/testimonials',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const comment = String(req.body.comment || '').trim();
    if (!comment) {
      res.status(400).json({ error: 'Escribe tu opinión antes de enviarla' });
      return;
    }
    if (comment.length > TESTIMONIAL_MAX_CHARS) {
      res.status(400).json({ error: `La opinión no puede pasar de ${TESTIMONIAL_MAX_CHARS} caracteres` });
      return;
    }
    const rating = Math.min(5, Math.max(1, Math.round(Number(req.body.rating) || 5)));

    const previo = await prisma.feedback.findFirst({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
    });

    const guardado = previo
      ? await prisma.feedback.update({
        where: { id: previo.id },
        data: { comment, rating, status: 'PENDING', moderatedAt: null },
        include: { user: true },
      })
      : await prisma.feedback.create({
        data: { userId: req.user!.id, comment, rating, status: 'PENDING' },
        include: { user: true },
      });

    res.json({
      success: true,
      testimonial: toModerationTestimonial(guardado),
      message: 'Gracias. Tu opinión se publicará en cuanto la revisemos.',
    });
  }),
);

/** La cola de moderacion. Sin filtro salen todas, la mas nueva primero. */
app.get(
  '/api/testimonials/pending',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const estado = String(req.query.status || '').toUpperCase();
    const valido = ['PENDING', 'APPROVED', 'REJECTED'].includes(estado);
    const items = await prisma.feedback.findMany({
      where: valido ? { status: estado as any } : {},
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ testimonials: items.map(toModerationTestimonial) });
  }),
);

/** Aprobar o rechazar. Es lo unico que administracion puede tocar: el texto */
/** que se publica es el que escribio la persona, palabra por palabra. */
app.patch(
  '/api/testimonials/:id',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const estado = String(req.body.status || '').toUpperCase();
    if (!['PENDING', 'APPROVED', 'REJECTED'].includes(estado)) {
      res.status(400).json({ error: 'Estado no válido' });
      return;
    }
    const existe = await prisma.feedback.findUnique({ where: { id: req.params.id } });
    if (!existe) {
      res.status(404).json({ error: 'Testimonio no encontrado' });
      return;
    }
    const actualizado = await prisma.feedback.update({
      where: { id: req.params.id },
      data: {
        status: estado as any,
        moderatedAt: estado === 'PENDING' ? null : new Date(),
      },
      include: { user: true },
    });
    res.json({ success: true, testimonial: toModerationTestimonial(actualizado) });
  }),
);

app.delete(
  '/api/testimonials/:id',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const existe = await prisma.feedback.findUnique({ where: { id: req.params.id } });
    if (!existe) {
      res.status(404).json({ error: 'Testimonio no encontrado' });
      return;
    }
    await prisma.feedback.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Testimonio eliminado' });
  }),
);

// --- Buzon de Escucha ------------------------------------------------------
//
// Cualquier persona con sesion deja una recomendacion, queja, felicitacion o
// duda, con una carita (1-5) y, si quiere, un NPS (0-10). Administracion lo lee
// con cifras (resumen, CSV) y responde; la respuesta vuelve a la persona.

const LISTENING_INCLUDE = {
  user: { select: { name: true, email: true } },
  course: { select: { title: true } },
  repliedBy: { select: { name: true } },
} as const;

function validationError(res: Response, error: z.ZodError) {
  return res.status(400).json({
    error: error.issues[0]?.message || 'Error de validación de entrada',
    details: error.issues.map((issue) => issue.message),
  });
}

/** Filtros del panel. `days=0` significa todo el historial. */
function listeningWhere(filter: ListeningFilter, options: { forSummary: boolean }) {
  return {
    ...(filter.days > 0 ? { createdAt: { gte: new Date(Date.now() - filter.days * 86_400_000) } } : {}),
    ...(filter.courseId ? { courseId: filter.courseId } : {}),
    // El resumen ignora estos filtros de lista: si no, filtrar por "pendientes" o un alumno
    // vaciaria los indicadores de arriba o la lista completa de autores del periodo.
    ...(!options.forSummary && filter.status ? { status: filter.status } : {}),
    ...(!options.forSummary && filter.type ? { type: filter.type } : {}),
    ...(!options.forSummary && filter.topic ? { topic: filter.topic } : {}),
    ...(!options.forSummary && filter.userId ? { userId: filter.userId } : {}),
    ...(!options.forSummary && filter.mood ? { mood: filter.mood } : {}),
  };
}

app.post(
  '/api/listening',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const parsed = createListeningSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    const data = parsed.data;

    const recientes = await prisma.listeningEntry.count({
      where: { userId: req.user!.id, createdAt: { gte: new Date(Date.now() - 86_400_000) } },
    });
    if (recientes >= LISTENING_LIMITS.perDay) {
      return res.status(429).json({
        error: 'Ya nos dejaste varios mensajes hoy. Los estamos leyendo; escríbenos de nuevo mañana.',
      });
    }

    if (data.courseId) {
      const course = await prisma.course.findUnique({ where: { id: data.courseId }, select: { id: true } });
      if (!course) return res.status(400).json({ error: 'El curso indicado no existe' });
    }

    const entry = await prisma.listeningEntry.create({
      data: {
        userId: req.user!.id,
        courseId: data.courseId || null,
        type: data.type,
        topic: data.topic,
        mood: data.mood,
        npsScore: data.npsScore ?? null,
        subject: data.subject,
        message: data.message,
        // Los comentarios del Buzón incluyen NPS: siempre quedan identificados para seguimiento.
        anonymous: false,
      },
      include: LISTENING_INCLUDE,
    });

    fireAndForget('listening_message', () => notifyNewListeningEntry(entry));

    res.status(201).json({
      success: true,
      entry: toOwnEntry(entry),
      message: 'Recibimos tu mensaje. Una persona del equipo lo va a leer y te responderemos aquí.',
    });
  }),
);

app.get(
  '/api/listening/mine',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const entries = await prisma.listeningEntry.findMany({
      where: { userId: req.user!.id },
      include: LISTENING_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({
      entries: entries.map(toOwnEntry),
      unreadReplies: entries.filter((entry) => entry.reply && !entry.replySeenAt).length,
    });
  }),
);

/** La persona abrio la pestaña de respuestas: lo que habia sin leer pasa a leido, y el caso se cierra solo. */
app.post(
  '/api/listening/mine/seen',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    await prisma.listeningEntry.updateMany({
      where: { userId: req.user!.id, reply: { not: null }, replySeenAt: null },
      data: { replySeenAt: new Date(), status: 'CLOSED' },
    });
    res.json({ success: true });
  }),
);

app.get(
  '/api/admin/listening',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const parsed = listeningFilterSchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed.error);
    const filter = parsed.data;

    const [summaryRows, entries, courses] = await Promise.all([
      prisma.listeningEntry.findMany({
        where: listeningWhere(filter, { forSummary: true }),
        select: {
          userId: true,
          user: { select: { name: true, email: true } },
          type: true,
          topic: true,
          mood: true,
          npsScore: true,
          status: true,
          courseId: true,
          course: { select: { title: true } },
          createdAt: true,
          repliedAt: true,
        },
        take: 50_000,
      }),
      prisma.listeningEntry.findMany({
        where: listeningWhere(filter, { forSummary: false }),
        include: LISTENING_INCLUDE,
        orderBy: { createdAt: 'desc' },
        take: 300,
      }),
      prisma.course.findMany({ select: { id: true, title: true }, orderBy: { title: 'asc' } }),
    ]);

    const authorMap = new Map<string, { userId: string; name: string; email: string; count: number }>();
    for (const row of summaryRows) {
      const existingAuthor = authorMap.get(row.userId);
      if (existingAuthor) {
        existingAuthor.count += 1;
      } else {
        authorMap.set(row.userId, {
          userId: row.userId,
          name: row.user?.name || row.user?.email || 'Estudiante',
          email: row.user?.email || '',
          count: 1,
        });
      }
    }
    const authors = [...authorMap.values()].sort((a, b) => a.name.localeCompare(b.name));

    res.json({
      summary: summarizeListening(summaryRows.map((row) => ({ ...row, courseTitle: row.course?.title ?? null }))),
      entries: entries.map(toStaffEntry),
      courses,
      authors,
    });
  }),
);

/** CSV con los mismos filtros que la lista, para abrirlo en Excel, Sheets o un BI. */
app.get(
  '/api/admin/listening/export',
  requireRole(['ADMIN']),
  securityLimits.expensive,
  asyncRoute(async (req, res) => {
    const parsed = listeningFilterSchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed.error);

    const entries = await prisma.listeningEntry.findMany({
      where: listeningWhere(parsed.data, { forSummary: false }),
      include: LISTENING_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: 20_000,
    });
    await recordAuditEvent(req, {
      action: 'listening.export',
      targetType: 'ListeningEntry',
      metadata: { rows: entries.length, days: parsed.data.days },
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="buzon-escucha-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(listeningToCsv(entries.map(toStaffEntry)));
  }),
);

/**
 * Responder o cambiar el estado. Responder pasa el mensaje a ANSWERED salvo que
 * se indique otro estado, y deja la respuesta como «sin leer» para su autor.
 */
app.patch(
  '/api/admin/listening/:id',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const parsed = updateListeningSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);

    const existing = await prisma.listeningEntry.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Mensaje no encontrado' });

    const { status, reply } = parsed.data;
    const updated = await prisma.listeningEntry.update({
      where: { id: existing.id },
      data: {
        ...(reply !== undefined
          ? { reply, repliedAt: new Date(), repliedById: req.user!.id, replySeenAt: null }
          : {}),
        status: status ?? (reply !== undefined ? 'ANSWERED' : existing.status),
      },
      include: LISTENING_INCLUDE,
    });
    await recordAuditEvent(req, {
      action: reply !== undefined ? 'listening.reply' : 'listening.status',
      targetType: 'ListeningEntry',
      targetId: existing.id,
      metadata: { status: updated.status },
    });
    res.json({ success: true, entry: toStaffEntry(updated) });
  }),
);

// --- ENCUESTAS NPS DE CALIDAD POR CURSO (INICIO, MITAD Y FINAL) ---

const mapCourseNpsRow = (row: {
  id: string;
  userId: string;
  courseId: string;
  course: { title: string } | null;
  stage: 'START' | 'MID' | 'END';
  npsScore: number | null;
  comment: string | null;
  dismissed: boolean;
  user: { name: string; email: string } | null;
  createdAt: Date;
  updatedAt: Date;
}): CourseNpsRow => ({
  id: row.id,
  userId: row.userId,
  courseId: row.courseId,
  courseTitle: row.course?.title ?? null,
  stage: row.stage,
  npsScore: row.npsScore,
  comment: row.comment,
  dismissed: row.dismissed,
  authorName: row.user?.name ?? null,
  authorEmail: row.user?.email ?? null,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

app.get(
  '/api/courses/:courseId/nps/status',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const courseId = String(req.params.courseId);
    const course = await prisma.course.findUnique({ where: { id: courseId }, select: { id: true } });
    if (!course) return res.status(404).json({ error: 'Curso no encontrado' });

    const eligible = await userHasCourseAccess(req.user, courseId);
    if (!eligible) {
      return res.json({ eligible: false, resolvedStages: [], answered: [] });
    }

    const surveys = await prisma.courseNpsSurvey.findMany({
      where: { userId: req.user!.id, courseId },
      select: { stage: true, npsScore: true, dismissed: true, updatedAt: true },
      orderBy: { createdAt: 'asc' },
    });

    const resolvedStages = surveys
      .filter((s) => s.npsScore !== null || s.dismissed)
      .map((s) => s.stage);
    const answered = surveys
      .filter((s) => s.npsScore !== null)
      .map((s) => ({
        stage: s.stage,
        npsScore: s.npsScore as number,
        createdAt: s.updatedAt.toISOString(),
      }));

    res.json({ eligible: true, resolvedStages, answered });
  }),
);

app.post(
  '/api/courses/:courseId/nps',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const courseId = String(req.params.courseId);
    const course = await prisma.course.findUnique({ where: { id: courseId }, select: { id: true } });
    if (!course) return res.status(404).json({ error: 'Curso no encontrado' });

    if (!(await userHasCourseAccess(req.user, courseId))) {
      return res.status(403).json({ error: 'No tienes acceso a este curso.' });
    }

    const parsed = submitCourseNpsSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    const { stage, npsScore, comment, dismissed } = parsed.data;

    const existing = await prisma.courseNpsSurvey.findUnique({
      where: { userId_courseId_stage: { userId: req.user!.id, courseId, stage } },
      select: { id: true, npsScore: true },
    });

    if (dismissed && existing?.npsScore !== null && existing?.npsScore !== undefined) {
      const all = await prisma.courseNpsSurvey.findMany({
        where: { userId: req.user!.id, courseId },
        select: { stage: true, npsScore: true, dismissed: true },
      });
      return res.json({
        success: true,
        resolvedStages: all.filter((s) => s.npsScore !== null || s.dismissed).map((s) => s.stage),
      });
    }

    await prisma.courseNpsSurvey.upsert({
      where: { userId_courseId_stage: { userId: req.user!.id, courseId, stage } },
      update: dismissed
        ? { dismissed: true }
        : {
            npsScore: npsScore as number,
            comment: comment || null,
            dismissed: false,
          },
      create: {
        userId: req.user!.id,
        courseId,
        stage,
        npsScore: dismissed ? null : (npsScore as number),
        comment: dismissed ? null : comment || null,
        dismissed: Boolean(dismissed),
      },
    });

    const all = await prisma.courseNpsSurvey.findMany({
      where: { userId: req.user!.id, courseId },
      select: { stage: true, npsScore: true, dismissed: true },
    });

    res.status(existing ? 200 : 201).json({
      success: true,
      resolvedStages: all.filter((s) => s.npsScore !== null || s.dismissed).map((s) => s.stage),
    });
  }),
);

app.get(
  '/api/admin/course-nps',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    const parsed = courseNpsFilterSchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed.error);
    const filter = parsed.data;

    const scope = await getMentorAllowedCourseIds(req.user!.id, req.user!.role);
    if (filter.courseId && scope !== 'ALL' && !scope.includes(filter.courseId)) {
      return res.status(403).json({ error: 'No tienes acceso a las métricas de este curso.' });
    }

    const courseScopeFilter = filter.courseId
      ? { courseId: filter.courseId }
      : scope === 'ALL'
        ? {}
        : { courseId: { in: scope } };

    const [surveys, courses] = await Promise.all([
      prisma.courseNpsSurvey.findMany({
        where: {
          ...(filter.days > 0 ? { updatedAt: { gte: new Date(Date.now() - filter.days * 86_400_000) } } : {}),
          ...courseScopeFilter,
        },
        include: {
          user: { select: { name: true, email: true } },
          course: { select: { title: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 50_000,
      }),
      prisma.course.findMany({
        where: scope === 'ALL' ? {} : { id: { in: scope } },
        select: { id: true, title: true },
        orderBy: { title: 'asc' },
      }),
    ]);

    const mappedRows = surveys.map(mapCourseNpsRow);
    const students = extractCourseNpsStudents(mappedRows);
    const scopedRows = filter.userId
      ? mappedRows.filter((row) => row.userId === filter.userId)
      : mappedRows;

    res.json({
      summary: summarizeCourseNps(scopedRows),
      courses,
      students,
    });
  }),
);

app.get(
  '/api/admin/course-nps/export',
  requireRole(['ADMIN', 'MENTOR']),
  securityLimits.expensive,
  asyncRoute(async (req, res) => {
    const parsed = courseNpsFilterSchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed.error);
    const filter = parsed.data;

    const scope = await getMentorAllowedCourseIds(req.user!.id, req.user!.role);
    if (filter.courseId && scope !== 'ALL' && !scope.includes(filter.courseId)) {
      return res.status(403).json({ error: 'No tienes acceso a las métricas de este curso.' });
    }

    const courseScopeFilter = filter.courseId
      ? { courseId: filter.courseId }
      : scope === 'ALL'
        ? {}
        : { courseId: { in: scope } };

    const surveys = await prisma.courseNpsSurvey.findMany({
      where: {
        npsScore: { not: null },
        ...(filter.days > 0 ? { updatedAt: { gte: new Date(Date.now() - filter.days * 86_400_000) } } : {}),
        ...(filter.userId ? { userId: filter.userId } : {}),
        ...courseScopeFilter,
      },
      include: {
        user: { select: { name: true, email: true } },
        course: { select: { title: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 20_000,
    });

    await recordAuditEvent(req, {
      action: 'course_nps.export',
      targetType: 'CourseNpsSurvey',
      metadata: { rows: surveys.length, days: filter.days, courseId: filter.courseId ?? null },
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="nps-calidad-cursos-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(courseNpsToCsv(surveys.map(mapCourseNpsRow)));
  }),
);

// AI script generation
app.post(
  '/api/ai/generate-script',
  requireRole(['ADMIN']),
  securityLimits.expensive,
  asyncRoute(async (req, res) => {
    const targetLang = req.body.language || 'es';
    const topic = req.body.lessonTitle || 'Lección de Mentoría Técnica';
    let generatedScript = '';

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey && apiKey !== 'MY_GEMINI_API_KEY' && apiKey.length > 5) {
        const ai = new GoogleGenAI({ apiKey });
        const prompt = `Actúa como Mentor Senior. Redacta un guion introductorio motivador de máximo 90 palabras para "${topic}". Idioma: ${targetLang}. Instrucciones: ${req.body.customInstructions || 'Ninguna'}. Devuelve sólo texto apto para TTS.`;
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
          config: { abortSignal: AbortSignal.timeout(config.AI_REQUEST_TIMEOUT_MS) },
        });
        generatedScript = response.text?.trim() || '';
      }
    } catch (error) {
      console.warn('Gemini no disponible; se usará el guion local:', error);
    }

    if (!generatedScript) {
      if (String(targetLang).startsWith('en')) {
        generatedScript = `Welcome to the lesson "${topic}". Today we will explore the key strategies to master this topic step by step. Review the resources and share your questions in the mentorship forum. Let's begin!`;
      } else {
        generatedScript = `¡Hola! Bienvenido a la lección "${topic}". En esta clase exploraremos las estrategias clave para dominar este concepto paso a paso. Revisa los recursos y deja tus dudas en la zona de mentoría al finalizar. ¡Comencemos!`;
      }
    }
    res.json({ success: true, scriptText: generatedScript, message: 'Guion generado exitosamente con IA.' });
  }),
);

// --- CONTRATOS VIRTUALES Y ONBOARDING LEGAL ---
const CURRENT_CONTRACT_VERSION = 'v1.0.2026';
// Fecha de corte: usuarios registrados previamente a este instante quedan exentos del onboarding obligatorio
const CONTRACT_MANDATORY_FROM = new Date(process.env.DOCENTOS_CONTRACT_MANDATORY_FROM || '2026-10-26T21:30:00.000Z');
// El texto del contrato (original en español y traducciones) vive en server/contractTexts.ts.

app.get(
  '/api/contracts/public',
  asyncRoute(async (req, res) => {
    const language = resolveContractLanguage(req.query.lang);
    const texts = getContractTexts(language);
    res.json({
      version: CURRENT_CONTRACT_VERSION,
      title: texts.publicTitle,
      content: texts.content,
      // El sello es siempre el del texto original en español, que es el que se firma.
      contractHash: CANONICAL_CONTRACT_HASH,
      language,
      translated: language !== CANONICAL_CONTRACT_LANGUAGE,
      canonicalLanguage: CANONICAL_CONTRACT_LANGUAGE,
      retentionPeriodMonths: 24,
      accessPeriodMonths: 12,
    });
  }),
);

app.get(
  '/api/contracts/pending',
  asyncRoute(async (req, res) => {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'No autenticado.' });
    }

    const latestSignature = await prisma.userContractSignature.findFirst({
      where: {
        userId: user.id,
        contractVersion: CURRENT_CONTRACT_VERSION,
      },
      orderBy: { signedAt: 'desc' },
    });

    if (latestSignature) {
      return res.json({
        requiresSignature: false,
        signature: {
          id: latestSignature.id,
          signedAt: latestSignature.signedAt,
          startDate: latestSignature.startDate,
          endDate: latestSignature.endDate,
          dataRetentionUntil: latestSignature.dataRetentionUntil,
          contractVersion: latestSignature.contractVersion,
        },
      });
    }

    // Eximir a usuarios registrados antes de la entrada en vigor de la política obligatoria
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { createdAt: true },
    });

    if (dbUser && dbUser.createdAt < CONTRACT_MANDATORY_FROM) {
      return res.json({
        requiresSignature: false,
        exempt: true,
        reason: 'Usuario registrado previamente al requerimiento de onboarding',
      });
    }

    const now = new Date();
    const endDate = new Date(now);
    endDate.setFullYear(endDate.getFullYear() + 1);

    const retentionDate = new Date(now);
    retentionDate.setFullYear(retentionDate.getFullYear() + 2);

    const language = resolveContractLanguage(req.query.lang);
    const texts = getContractTexts(language);

    res.json({
      requiresSignature: true,
      contract: {
        version: CURRENT_CONTRACT_VERSION,
        title: texts.signTitle,
        content: texts.content,
        // El sello es siempre el del texto original en español, que es el que se firma.
        contractHash: CANONICAL_CONTRACT_HASH,
        language,
        translated: language !== CANONICAL_CONTRACT_LANGUAGE,
        canonicalLanguage: CANONICAL_CONTRACT_LANGUAGE,
        calculatedDates: {
          startDate: now.toISOString(),
          endDate: endDate.toISOString(),
          retentionPeriodMonths: 24,
          dataRetentionUntil: retentionDate.toISOString(),
        },
      },
    });
  }),
);

app.post(
  '/api/contracts/sign',
  asyncRoute(async (req, res) => {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'No autenticado.' });
    }

    const {
      contractVersion,
      contractHash,
      acceptedTerms,
      acceptedPrivacy,
      acceptedDataPolicy,
      acceptedCommercials = false,
      fullNameConfirmation,
    } = req.body || {};

    if (!acceptedTerms || !acceptedPrivacy || !acceptedDataPolicy) {
      return res.status(400).json({
        code: 'TERMS_NOT_ACCEPTED',
        error: 'Debes aceptar los Términos, la Política de Privacidad y el período de Retención de Datos para continuar.',
      });
    }

    if (contractVersion !== CURRENT_CONTRACT_VERSION) {
      return res.status(412).json({
        code: 'STALE_CONTRACT_VERSION',
        error: 'La versión del contrato ha sido actualizada. Por favor recarga e intenta de nuevo.',
      });
    }

    const existing = await prisma.userContractSignature.findFirst({
      where: {
        userId: user.id,
        contractVersion: CURRENT_CONTRACT_VERSION,
      },
    });

    if (existing) {
      return res.status(409).json({
        code: 'CONTRACT_ALREADY_SIGNED',
        error: 'El contrato ya ha sido firmado por este usuario.',
      });
    }

    const now = new Date();
    const endDate = new Date(now);
    endDate.setFullYear(endDate.getFullYear() + 1);

    const retentionDate = new Date(now);
    retentionDate.setFullYear(retentionDate.getFullYear() + 2);

    const ipAddress = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1').split(',')[0].trim();
    const userAgent = String(req.headers['user-agent'] || 'Desconocido');

    const signature = await prisma.userContractSignature.create({
      data: {
        userId: user.id,
        contractVersion,
        contractHash: String(contractHash || ''),
        ipAddress,
        userAgent,
        startDate: now,
        endDate,
        dataRetentionUntil: retentionDate,
        acceptedTerms: Boolean(acceptedTerms),
        acceptedPrivacy: Boolean(acceptedPrivacy),
        acceptedDataPolicy: Boolean(acceptedDataPolicy),
        acceptedCommercials: Boolean(acceptedCommercials),
      },
    });

    res.status(201).json({
      success: true,
      signatureId: signature.id,
      signedAt: signature.signedAt,
      contractSummary: {
        startDate: signature.startDate,
        endDate: signature.endDate,
        dataRetentionUntil: signature.dataRetentionUntil,
      },
    });
  }),
);

// --- AUDITORIA DE CONTRATOS PARA ADMINISTRACION ---
app.get(
  '/api/admin/contracts/signatures',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const signatures = await prisma.userContractSignature.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            role: true,
          },
        },
      },
      orderBy: { signedAt: 'desc' },
      take: 100,
    });

    const now = new Date();
    const formatted = signatures
      .filter((sig) => {
        if (!search) return true;
        return (
          sig.user.name.toLowerCase().includes(search) ||
          sig.user.email.toLowerCase().includes(search) ||
          sig.ipAddress.toLowerCase().includes(search)
        );
      })
      .map((sig) => {
        const isExpired = new Date(sig.endDate) < now;
        const daysRemaining = Math.ceil((new Date(sig.endDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        let status = 'VIGENTE';
        if (isExpired) status = 'EXPIRADO';
        else if (daysRemaining <= 30) status = 'POR_VENCER';

        return {
          id: sig.id,
          userId: sig.userId,
          userName: sig.user.name,
          userEmail: sig.user.email,
          userAvatarUrl: sig.user.avatarUrl,
          userRole: sig.user.role,
          contractVersion: sig.contractVersion,
          contractHash: sig.contractHash,
          ipAddress: sig.ipAddress,
          userAgent: sig.userAgent,
          signedAt: sig.signedAt,
          startDate: sig.startDate,
          endDate: sig.endDate,
          dataRetentionUntil: sig.dataRetentionUntil,
          acceptedTerms: sig.acceptedTerms,
          acceptedPrivacy: sig.acceptedPrivacy,
          acceptedDataPolicy: sig.acceptedDataPolicy,
          acceptedCommercials: sig.acceptedCommercials,
          daysRemaining,
          status,
        };
      });

    res.json({ success: true, signatures: formatted, total: formatted.length });
  }),
);

// =========================================================================
// Carreras / Rutas de aprendizaje + integración sb.giantucchi.com (nextgen)
// =========================================================================

app.get(
  '/api/careers',
  asyncRoute(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, private');
    res.vary('Cookie');
    const includeUnpublished = req.user?.role === 'ADMIN';
    let careers = await listCareerPaths({
      includeUnpublished,
      userId: req.user?.id,
    });
    if (req.user && isAversonAllowedEmail(req.user.email)) {
      const hasActiveAverson = careers.some(
        (c) => c.slug === AVERSON_CAREER_SLUG && c.enrollment?.status === 'ACTIVE',
      );
      const [staleLessons, quizRows, aversonCourse] = await Promise.all([
        prisma.videoDriveLink.count({
          where: {
            module: { courseId: AVERSON_COURSE_ID },
            OR: [
              { source: { not: 'YOUTUBE' } },
              {
                driveFileId: {
                  in: ['JUcl3Wah9Jo', '2tHAApKqumc', 'Q_AU0o_D4Ug', '8BvKQPoZs5M', 'TevQMMRbtZs', '-CZoMtVHa8w', 'Y0MKNAAAv9M'],
                },
              },
            ],
          },
        }),
        prisma.moduleQuiz.findMany({
          where: { module: { courseId: AVERSON_COURSE_ID } },
          select: { questionsJson: true },
        }),
        prisma.course.findUnique({
          where: { id: AVERSON_COURSE_ID },
          select: { sequentialUnlock: true },
        }),
      ]);
      const hasSmallQuiz =
        quizRows.length < 6 ||
        quizRows.some((row) => {
          try {
            const parsed = JSON.parse(row.questionsJson);
            return !Array.isArray(parsed) || parsed.length < 15;
          } catch {
            return true;
          }
        });
      if (!hasActiveAverson || staleLessons > 0 || hasSmallQuiz || !aversonCourse?.sequentialUnlock) {
        await provisionAversonVeterinariaCourse(req.user.id);
        careers = await listCareerPaths({
          includeUnpublished,
          userId: req.user.id,
        });
      }
    }
    res.json({ success: true, careers });
  }),
);

app.get(
  '/api/careers/:idOrSlug',
  asyncRoute(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, private');
    res.vary('Cookie');
    const includeUnpublished = req.user?.role === 'ADMIN';
    const career = await getCareerPathByIdOrSlug(req.params.idOrSlug, {
      includeUnpublished,
      userId: req.user?.id,
    });
    if (!career) {
      return res.status(404).json({ error: 'Carrera o ruta no encontrada.' });
    }
    res.json({ success: true, career });
  }),
);

async function loadCareerMockPools(careerId: string) {
  const stageCourses = await prisma.careerStageCourse.findMany({
    where: { stage: { careerPathId: careerId } },
    select: {
      course: {
        select: {
          modules: {
            orderBy: { order: 'asc' },
            select: {
              id: true,
              title: true,
              quiz: { select: { questionsJson: true } },
            },
          },
        },
      },
    },
  });
  const seenModuleIds = new Set<string>();
  const pools: Array<{ moduleId: string; moduleTitle: string; questions: any[] }> = [];
  for (const sc of stageCourses) {
    for (const mod of sc.course?.modules || []) {
      if (seenModuleIds.has(mod.id) || !mod.quiz?.questionsJson) continue;
      seenModuleIds.add(mod.id);
      try {
        const parsed = JSON.parse(mod.quiz.questionsJson);
        if (Array.isArray(parsed) && parsed.length > 0) {
          pools.push({ moduleId: mod.id, moduleTitle: mod.title, questions: parsed });
        }
      } catch {
        // ignore invalid quiz payload
      }
    }
  }
  return pools;
}

async function listMockExamHistory(userId: string, careerId: string) {
  const logs = await prisma.auditLog.findMany({
    where: {
      actorUserId: userId,
      action: 'career.mock_exam.attempt',
      targetType: 'CareerPath',
      targetId: careerId,
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
    select: { id: true, metadataJson: true, createdAt: true },
  });
  return logs.flatMap((row) => {
    try {
      const meta = JSON.parse(row.metadataJson || '{}');
      if (typeof meta?.scorePercentage !== 'number') return [];
      return [{
        id: row.id,
        createdAt: row.createdAt.toISOString(),
        scorePercentage: meta.scorePercentage,
        projectedScore2000: meta.projectedScore2000 ?? Math.round(meta.scorePercentage * 20),
        readinessLevel: String(meta.readinessLevel || 'BASE_INICIAL'),
        totalQuestions: Number(meta.totalQuestions || 0),
        correctCount: Number(meta.correctCount || 0),
        elapsedSeconds: Number(meta.elapsedSeconds || 0),
      }];
    } catch {
      return [];
    }
  });
}

app.get(
  '/api/careers/:idOrSlug/mock-exam',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, private');
    res.vary('Cookie');
    const includeUnpublished = req.user?.role === 'ADMIN';
    const career = await getCareerPathByIdOrSlug(req.params.idOrSlug, {
      includeUnpublished,
      userId: req.user!.id,
    });
    if (!career) return res.status(404).json({ error: 'Carrera o ruta no encontrada.' });

    const [pools, history] = await Promise.all([
      loadCareerMockPools(career.id),
      listMockExamHistory(req.user!.id, career.id),
    ]);
    const requestedMax = Math.max(10, Math.min(60, Number(req.query.size) || 30));
    const exam = buildCareerMockExam(pools, requestedMax, `${req.user!.id}:${career.id}:${history.length}`);
    res.json({
      success: true,
      careerId: career.id,
      careerTitle: career.title,
      ...exam,
      history,
    });
  }),
);

app.post(
  '/api/careers/:idOrSlug/mock-exam/submit',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const includeUnpublished = req.user?.role === 'ADMIN';
    const career = await getCareerPathByIdOrSlug(req.params.idOrSlug, {
      includeUnpublished,
      userId: req.user!.id,
    });
    if (!career) return res.status(404).json({ error: 'Carrera o ruta no encontrada.' });

    const questionIds = req.body?.questionIds;
    const answers = req.body?.answers;
    const elapsedSeconds = Number(req.body?.elapsedSeconds) || 0;
    if (!Array.isArray(questionIds) || questionIds.length === 0 || !answers || typeof answers !== 'object' || Array.isArray(answers)) {
      return res.status(400).json({ error: 'Datos de simulacro inválidos.' });
    }

    const pools = await loadCareerMockPools(career.id);
    const byId = new Map<string, { id: string; moduleId: string; moduleTitle: string; text: string; options: string[]; correctIndex: number }>();
    for (const pool of pools) {
      for (const q of pool.questions) {
        if (q?.id) {
          byId.set(q.id, {
            id: q.id,
            moduleId: pool.moduleId,
            moduleTitle: pool.moduleTitle,
            text: q.text,
            options: q.options,
            correctIndex: q.correctIndex,
          });
        }
      }
    }
    const selectedQuestions = questionIds
      .map((id) => (typeof id === 'string' ? byId.get(id) : undefined))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
    if (selectedQuestions.length === 0) {
      return res.status(400).json({ error: 'Las preguntas del simulacro no pertenecen a esta carrera.' });
    }

    const result = gradeCareerMockExam(selectedQuestions, answers, elapsedSeconds);
    await recordAuditEvent(req, {
      action: 'career.mock_exam.attempt',
      targetType: 'CareerPath',
      targetId: career.id,
      metadata: { ...result },
    });
    const history = await listMockExamHistory(req.user!.id, career.id);
    res.json({ success: true, result, history });
  }),
);

app.put(
  '/api/careers/:careerPathId/target-date',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const targetExamDate = String(req.body?.targetExamDate || '').trim();
    if (!isValidIsoDateOnly(targetExamDate)) {
      return res.status(400).json({ error: 'Fecha inválida. Usa el formato AAAA-MM-DD.' });
    }
    const includeUnpublished = req.user?.role === 'ADMIN' || req.user?.role === 'MENTOR';
    const career = await getCareerPathByIdOrSlug(req.params.careerPathId, {
      includeUnpublished,
      userId: req.user!.id,
    });
    if (!career) return res.status(404).json({ error: 'Carrera o ruta no encontrada.' });

    const isStaff = req.user!.role === 'ADMIN' || req.user!.role === 'MENTOR';
    const targetUserId = isStaff && typeof req.body?.userId === 'string' && req.body.userId.trim()
      ? req.body.userId.trim()
      : req.user!.id;
    if (!isStaff && !career.enrollment) {
      return res.status(403).json({ error: 'Debes estar inscrito en la ruta para fijar tu fecha meta.' });
    }

    await prisma.auditLog.create({
      data: {
        actorUserId: targetUserId,
        action: 'career.target_date.set',
        targetType: 'CareerPath',
        targetId: career.id,
        metadataJson: JSON.stringify({ targetExamDate, updatedBy: req.user!.id }),
      },
    });
    const updated = await getCareerPathByIdOrSlug(career.id, {
      includeUnpublished,
      userId: targetUserId,
    });
    res.json({ success: true, targetExamDate, pacing: updated?.pacing ?? null });
  }),
);

app.get(
  '/api/careers/:careerPathId/monitor',
  requireRole(['ADMIN', 'MENTOR']),
  asyncRoute(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, private');
    const monitor = await getCareerMonitorRows(req.params.careerPathId);
    if (!monitor) return res.status(404).json({ error: 'Carrera o ruta no encontrada.' });
    res.json({ success: true, ...monitor });
  }),
);

app.post(
  '/api/careers/:careerPathId/enroll',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const career = await prisma.careerPath.findFirst({
      where: {
        OR: [{ id: req.params.careerPathId }, { slug: req.params.careerPathId }],
        published: true,
      },
      select: { id: true, slug: true, title: true },
    });
    if (!career) {
      return res.status(404).json({ error: 'Carrera o ruta no encontrada.' });
    }
    const existingEnrollments = await prisma.userCareerEnrollment.findMany({
      where: { userId: req.user!.id },
      select: { careerPathId: true, status: true },
    });
    const rule = canSelfEnrollInCareer(existingEnrollments, career.id, req.user!.role);
    if (!rule.allowed) {
      return res.status(409).json({
        error: 'Ya tienes una ruta de aprendizaje activa. Solo un administrador puede asignarte otra ruta.',
        conflictingCareerId: rule.conflictingCareerId,
      });
    }
    const enrollment = await prisma.userCareerEnrollment.upsert({
      where: { userId_careerPathId: { userId: req.user!.id, careerPathId: career.id } },
      create: {
        userId: req.user!.id,
        careerPathId: career.id,
        status: 'ACTIVE',
        source: 'MANUAL',
        assignedBy: req.user!.id,
      },
      update: { status: 'ACTIVE' },
    });
    await recordAuditEvent(req, {
      action: 'career.enroll',
      targetType: 'CareerPath',
      targetId: career.id,
      metadata: { slug: career.slug },
    });
    res.json({ success: true, enrollment, career });
  }),
);

app.post(
  '/api/careers/activities/:activityId/progress',
  requireAuthenticated,
  asyncRoute(async (req, res) => {
    const parsed = updateActivityProgressSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación.',
        details: parsed.error.issues.map((i) => i.message),
      });
    }
    const activity = await prisma.careerActivity.findUnique({
      where: { id: req.params.activityId },
      select: { id: true, title: true },
    });
    if (!activity) {
      return res.status(404).json({ error: 'Actividad no encontrada.' });
    }
    const isStaff = req.user!.role === 'ADMIN' || req.user!.role === 'MENTOR';
    if (parsed.data.status === 'VERIFIED' && !isStaff) {
      return res.status(403).json({ error: 'Solo un mentor o administrador puede verificar una actividad.' });
    }
    const targetUserId = isStaff && typeof req.body?.userId === 'string' && req.body.userId.trim()
      ? req.body.userId.trim()
      : req.user!.id;

    const evidenceUrl = parsed.data.evidenceUrl === '' ? null : parsed.data.evidenceUrl ?? null;
    const isCompleted = parsed.data.status === 'SUBMITTED' || parsed.data.status === 'VERIFIED';

    const completion = await prisma.careerActivityCompletion.upsert({
      where: { userId_activityId: { userId: targetUserId, activityId: activity.id } },
      create: {
        userId: targetUserId,
        activityId: activity.id,
        status: parsed.data.status,
        evidenceUrl,
        notes: parsed.data.notes ?? null,
        verifiedBy: parsed.data.status === 'VERIFIED' ? req.user!.id : null,
        completedAt: isCompleted ? new Date() : null,
      },
      update: {
        status: parsed.data.status,
        evidenceUrl,
        notes: parsed.data.notes ?? null,
        ...(parsed.data.status === 'VERIFIED' ? { verifiedBy: req.user!.id } : {}),
        completedAt: isCompleted ? new Date() : null,
      },
    });
    res.json({ success: true, completion });
  }),
);

app.get(
  '/api/admin/careers/pipeline',
  requireRole(['ADMIN']),
  asyncRoute(async (_req, res) => {
    const pipeline = await getCombinedCareerPipeline();
    res.json({ success: true, pipeline });
  }),
);

app.post(
  '/api/admin/careers/sync-sb',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const summary = await syncCareerEnrollmentsFromSb(req.user!.id);
    await recordAuditEvent(req, {
      action: 'career.sync_sb',
      targetType: 'System',
      targetId: 'sb.giantucchi.com',
      metadata: summary,
    });
    res.json({ success: true, summary });
  }),
);

app.post(
  '/api/admin/careers',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const parsed = createCareerPathSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación.',
        details: parsed.error.issues.map((i) => i.message),
      });
    }
    const career = await prisma.careerPath.create({ data: parsed.data });
    await recordAuditEvent(req, {
      action: 'career.create',
      targetType: 'CareerPath',
      targetId: career.id,
      metadata: { slug: career.slug, area: career.area },
    });
    res.status(201).json({ success: true, career });
  }),
);

app.put(
  '/api/admin/careers/:id',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const parsed = updateCareerPathSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación.',
        details: parsed.error.issues.map((i) => i.message),
      });
    }
    const career = await prisma.careerPath.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    await recordAuditEvent(req, {
      action: 'career.update',
      targetType: 'CareerPath',
      targetId: career.id,
      metadata: { slug: career.slug },
    });
    res.json({ success: true, career });
  }),
);

app.post(
  '/api/admin/careers/:id/stages',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const parsed = createCareerStageSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación.',
        details: parsed.error.issues.map((i) => i.message),
      });
    }
    const maxOrder = await prisma.careerStage.aggregate({
      where: { careerPathId: req.params.id },
      _max: { order: true },
    });
    const order = parsed.data.order ?? (maxOrder._max.order ?? 0) + 1;
    const stage = await prisma.careerStage.create({
      data: {
        careerPathId: req.params.id,
        title: parsed.data.title,
        description: parsed.data.description,
        stageType: parsed.data.stageType,
        estimatedWeeks: parsed.data.estimatedWeeks,
        order,
      },
    });
    res.status(201).json({ success: true, stage });
  }),
);

app.post(
  '/api/admin/careers/stages/:stageId/courses',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const parsed = linkStageCourseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación.',
        details: parsed.error.issues.map((i) => i.message),
      });
    }
    const maxOrder = await prisma.careerStageCourse.aggregate({
      where: { stageId: req.params.stageId },
      _max: { order: true },
    });
    const order = parsed.data.order ?? (maxOrder._max.order ?? 0) + 1;
    const link = await prisma.careerStageCourse.upsert({
      where: { stageId_courseId: { stageId: req.params.stageId, courseId: parsed.data.courseId } },
      create: {
        stageId: req.params.stageId,
        courseId: parsed.data.courseId,
        order,
        required: parsed.data.required,
        note: parsed.data.note ?? null,
      },
      update: {
        order,
        required: parsed.data.required,
        note: parsed.data.note ?? null,
      },
    });
    res.status(201).json({ success: true, link });
  }),
);

app.post(
  '/api/admin/careers/stages/:stageId/activities',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const parsed = createCareerActivitySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación.',
        details: parsed.error.issues.map((i) => i.message),
      });
    }
    const maxOrder = await prisma.careerActivity.aggregate({
      where: { stageId: req.params.stageId },
      _max: { order: true },
    });
    const order = parsed.data.order ?? (maxOrder._max.order ?? 0) + 1;
    const activity = await prisma.careerActivity.create({
      data: {
        stageId: req.params.stageId,
        title: parsed.data.title,
        description: parsed.data.description,
        deliverable: parsed.data.deliverable ?? null,
        activityType: parsed.data.activityType,
        externalRef: parsed.data.externalRef ?? null,
        required: parsed.data.required,
        order,
      },
    });
    res.status(201).json({ success: true, activity });
  }),
);

app.delete(
  '/api/admin/careers/:id',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    await prisma.careerPath.delete({ where: { id: req.params.id } });
    await recordAuditEvent(req, {
      action: 'career.delete',
      targetType: 'CareerPath',
      targetId: req.params.id,
    });
    res.json({ success: true });
  }),
);

app.put(
  '/api/admin/careers/stages/:stageId',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const parsed = updateCareerStageSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación.',
        details: parsed.error.issues.map((i) => i.message),
      });
    }
    const stage = await prisma.careerStage.update({
      where: { id: req.params.stageId },
      data: parsed.data,
    });
    res.json({ success: true, stage });
  }),
);

app.delete(
  '/api/admin/careers/stages/:stageId',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    await prisma.careerStage.delete({ where: { id: req.params.stageId } });
    res.json({ success: true });
  }),
);

app.delete(
  '/api/admin/careers/stages/:stageId/courses/:courseId',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    await prisma.careerStageCourse.deleteMany({
      where: { stageId: req.params.stageId, courseId: req.params.courseId },
    });
    res.json({ success: true });
  }),
);

app.put(
  '/api/admin/careers/activities/:activityId',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const parsed = updateCareerActivitySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación.',
        details: parsed.error.issues.map((i) => i.message),
      });
    }
    const activity = await prisma.careerActivity.update({
      where: { id: req.params.activityId },
      data: parsed.data,
    });
    res.json({ success: true, activity });
  }),
);

app.delete(
  '/api/admin/careers/activities/:activityId',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    await prisma.careerActivity.delete({ where: { id: req.params.activityId } });
    res.json({ success: true });
  }),
);

app.get(
  '/api/admin/careers/:id/enrollments',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const career = await prisma.careerPath.findUnique({
      where: { id: req.params.id },
      select: { id: true, slug: true, title: true },
    });
    if (!career) return res.status(404).json({ error: 'Carrera o ruta no encontrada.' });
    const enrollments = await listCareerEnrollments(career.id);
    res.json({ success: true, career, enrollments });
  }),
);

app.post(
  '/api/admin/careers/:id/enrollments',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const parsed = assignCareerEnrollmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Error de validación.',
        details: parsed.error.issues.map((i) => i.message),
      });
    }
    const career = await prisma.careerPath.findUnique({
      where: { id: req.params.id },
      select: { id: true, slug: true, title: true },
    });
    if (!career) return res.status(404).json({ error: 'Carrera o ruta no encontrada.' });

    const assigned = await assignUserToCareer({
      careerPathId: career.id,
      userId: parsed.data.userId,
      email: parsed.data.email,
      status: parsed.data.status,
      enrollLinkedCourses: parsed.data.enrollLinkedCourses,
      assignedBy: req.user!.id,
    });
    if (!assigned) return res.status(404).json({ error: 'Usuario no encontrado.' });

    await recordAuditEvent(req, {
      action: 'career.admin_assign',
      targetType: 'CareerPath',
      targetId: career.id,
      metadata: {
        userId: assigned.user.id,
        email: assigned.user.email,
        status: parsed.data.status,
        enrolledCoursesCount: assigned.enrolledCoursesCount,
      },
    });
    res.json({
      success: true,
      enrollment: assigned.enrollment,
      enrolledCoursesCount: assigned.enrolledCoursesCount,
    });
  }),
);

app.delete(
  '/api/admin/careers/:id/enrollments/:userId',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const removed = await removeUserFromCareer(req.params.id, req.params.userId);
    if (!removed) return res.status(404).json({ error: 'Matrícula de carrera no encontrada.' });
    await recordAuditEvent(req, {
      action: 'career.admin_remove',
      targetType: 'CareerPath',
      targetId: req.params.id,
      metadata: { userId: req.params.userId },
    });
    res.json({ success: true });
  }),
);

app.post(
  '/api/admin/careers/seed-defaults',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const seeded = await seedDefaultCareers();
    await recordAuditEvent(req, {
      action: 'career.seed_defaults',
      targetType: 'System',
      targetId: 'giantucchi-careers',
      metadata: { count: seeded.length },
    });
    res.json({ success: true, seeded });
  }),
);

app.post(
  '/api/admin/careers/seed-averson-veterinaria',
  requireRole(['ADMIN']),
  asyncRoute(async (req, res) => {
    const result = await provisionAversonVeterinariaCourse(req.user!.id);
    await recordAuditEvent(req, {
      action: 'course.provision_private',
      targetType: 'Course',
      targetId: result.courseId,
      metadata: { userEmail: result.userEmail, phases: result.phases, lessons: result.lessons },
    });
    res.json({ success: true, result });
  }),
);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint de API no encontrado.' });
});

// SEO endpoints
app.get(
  '/courses/:courseId',
  asyncRoute(async (req, res, next) => {
    if (!isCrawlerUserAgent(String(req.headers['user-agent'] || ''))) return next();
    const course = await prisma.course.findFirst({
      where: { id: req.params.courseId, published: true },
      select: { id: true, title: true, description: true, price: true, currency: true, coverImage: true },
    });
    if (!course) return res.status(404).type('text').send('Este curso no está disponible.');
    res.set('Cache-Control', 'no-store').type('html').send(renderSeoCourseHtml(course, config.APP_URL));
  }),
);

app.get(
  '/sitemap.xml',
  asyncRoute(async (req, res) => {
    const host = req.get('host') || `localhost:${PORT}`;
    const baseUrl = `${req.protocol || 'http'}://${host}`;
    const currentDate = new Date().toISOString().split('T')[0];
    const courses = await prisma.course.findMany({ where: { published: true }, select: { id: true } });
    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
    xml += `  <url><loc>${baseUrl}/</loc><lastmod>${currentDate}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>\n`;
    xml += `  <url><loc>${baseUrl}/catalog</loc><lastmod>${currentDate}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>\n`;
    for (const course of courses) {
      xml += `  <url><loc>${escapeHtml(baseUrl)}/courses/${escapeHtml(encodeURIComponent(course.id))}</loc><lastmod>${currentDate}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n`;
    }
    xml += '</urlset>';
    res.header('Content-Type', 'application/xml').send(xml);
  }),
);

app.get('/robots.txt', (req, res) => {
  const host = req.get('host') || `localhost:${PORT}`;
  const baseUrl = `${req.protocol || 'http'}://${host}`;
  res.header('Content-Type', 'text/plain').send(`User-agent: *
Allow: /
Allow: /catalog
Allow: /courses
Disallow: /admin
Disallow: /mentor
Disallow: /api/

Sitemap: ${baseUrl}/sitemap.xml`);
});

// Agentic Browsing & Discovery (llms.txt y ARD ai-catalog.json)
app.get(
  '/llms.txt',
  asyncRoute(async (req, res) => {
    const host = req.get('host') || `localhost:${PORT}`;
    const baseUrl = `${req.protocol || 'https'}://${host}`;
    const courses = await prisma.course.findMany({
      where: { published: true },
      select: { id: true, title: true, description: true },
      orderBy: { createdAt: 'asc' },
    });

    const courseLines = courses
      .map(
        (c) =>
          `- [${c.title}](${baseUrl}/courses/${encodeURIComponent(c.id)}): ${(c.description || 'Curso interactivo en DocentOS.').replace(/\s+/g, ' ').trim()}`,
      )
      .join('\n');

    const markdown = `# DocentOS

> DocentOS Constellation es una plataforma educativa AI-Native de código abierto para aprendizaje técnico, mentoría en tiempo real, cursos interactivos en streaming y certificaciones verificables.

## Navegación Principal

- [Inicio y Exploración](${baseUrl}/): Portada principal con acceso al motor de aprendizaje interactivo DocentOS Constellation.
- [Catálogo de Cursos](${baseUrl}/courses): Programas académicos estructurados en módulos prácticos con video streaming y evaluaciones.
- [Mapa del Sitio XML](${baseUrl}/sitemap.xml): Índice estructurado de páginas y cursos publicados.

## Cursos Publicados

${courseLines || `- [Catálogo General](${baseUrl}/courses): Explora los cursos disponibles en la plataforma.`}

## Recursos de API Pública

- [Catálogo JSON de Cursos](${baseUrl}/api/courses): Listado público de programas educativos y módulos.
- [Versión del Motor](${baseUrl}/api/version): Metadatos de versión y edición de DocentOS.
`;

    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(markdown);
  }),
);

const serveAiCatalog = (req: Request, res: Response) => {
  const host = (req.get('host') || 'docentos.giantucchi.com').split(':')[0];
  const baseUrl = `${req.protocol || 'https'}://${req.get('host') || host}`;
  const manifest = {
    specVersion: '1.0',
    host: {
      displayName: 'DocentOS',
      identifier: `did:web:${host}`,
    },
    entries: [
      {
        identifier: `urn:air:${host}:api:courses`,
        displayName: 'Catálogo Público de Cursos DocentOS',
        type: 'application/json',
        url: `${baseUrl}/api/courses`,
        representativeQueries: [
          'cursos disponibles',
          'catálogo de cursos',
          'programas de mentoría',
          'courses',
        ],
      },
    ],
  };
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(JSON.stringify(manifest, null, 2));
};

app.get('/.well-known/ard.json', serveAiCatalog);
app.get('/.well-known/ai-catalog.json', serveAiCatalog);
app.get('/ai-catalog.json', serveAiCatalog);
app.use('/.well-known', (_req, res) => {
  res.status(404).json({ error: 'Recurso well-known no encontrado.' });
});

app.use(
  asyncRoute(async (req, res, next) => {
    const userAgent = String(req.headers['user-agent'] || '');
    if (!isCrawlerUserAgent(userAgent) || (req.path !== '/' && req.path !== '/catalog')) return next();

    const [landingRecord, courses] = await Promise.all([
      getLandingRecord(),
      prisma.course.findMany({ where: { published: true }, orderBy: { createdAt: 'asc' } }),
    ]);
    const landing = toLandingConfig(landingRecord);
    const html = renderSeoLandingHtml({
      landing,
      courses,
      baseUrl: `${req.protocol}://${req.get('host') || `localhost:${PORT}`}`,
    });
    const cspHeader = config.CSP_MODE === 'report' ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy';
    const policy = res.getHeader(cspHeader);
    if (typeof policy === 'string') res.setHeader(cspHeader, allowSeoJsonLd(policy, html));
    res.setHeader('Content-Type', 'text/html').send(html);
  }),
);

async function startServer() {
  await prisma.$connect();
  await ensureLegacyInstanceConfig();

  if (config.NODE_ENV !== 'production') {
    // Importacion diferida a proposito: asi Vite es una dependencia de
    // desarrollo y no entra en la imagen de produccion.
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(
      express.static(distPath, {
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (/\.(avif|webp|png|jpg|jpeg|svg|ico|woff2?)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          }
        },
      }),
    );
    app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof SyntaxError && ('status' in error || 'statusCode' in error) && ((error as any).status === 400 || (error as any).statusCode === 400)) {
      return res.status(400).json({ error: 'Cuerpo de solicitud JSON inválido' });
    }
    console.error('Error procesando la solicitud:', error);
    if (!res.headersSent) res.status(500).json({ error: 'Error interno del servidor' });
  });

  // El catalogo de plugins se asegura en cada arranque. Vivia solo en el seed,
  // que produccion rechaza ejecutar, asi que alli la tabla nacia vacia y el
  // panel salia en blanco. Es idempotente y no toca lo que administracion haya
  // configurado; si falla, se registra y la aplicacion arranca igual.
  try {
    const total = await ensurePluginCatalog();
    console.log(`🔌 Catalogo de plugins verificado (${total})`);
    const syncedCovers = await syncCoursesCoversWithBrand({ forceAllAiCovers: false });
    if (syncedCovers > 0) {
      console.log(`🎨 Portadas de cursos generadas con IA y logo (${syncedCovers})`);
    }
  } catch (error) {
    logger.error('No se pudo asegurar el catalogo de plugins', { error: String(error) });
  }

  // Los examenes vivian en `data/quizzes.json`, dentro del contenedor y fuera de
  // la copia de seguridad. Ahora viven en PostgreSQL; esto trae una sola vez lo
  // que quedara en el archivo. Es idempotente: solo importa modulos que existen
  // y que aun no tienen examen.
  try {
    const importados = await importarExamenesHeredados();
    if (importados > 0) console.log(`📝 Examenes traidos del archivo antiguo a la base (${importados})`);
  } catch (error) {
    logger.error('No se pudieron importar los examenes del archivo antiguo', { error: String(error) });
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 DocentOS v${DOCENTOS_VERSION} activo en http://localhost:${PORT}`);
    console.log('🗄️ PostgreSQL conectado mediante Prisma');
  });

  // Credenciales SMTP malas se descubren al arrancar, no cuando alguien pide
  // recuperar su contrasena. No bloquea el arranque.
  if (isMailConfigured()) {
    verifyMailTransport()
      .then(() => logger.info('mail.smtp_ready', { host: config.SMTP_HOST, port: config.SMTP_PORT }))
      .catch((error: any) => logger.error('mail.smtp_unavailable', {
        host: config.SMTP_HOST,
        port: config.SMTP_PORT,
        reason: String(error?.code ?? error?.message ?? error),
      }));
  }

  const shutdown = async () => {
    httpServer.close(async () => {
      await securityLimits.close();
      await prisma.$disconnect();
      process.exit(0);
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

/**
 * La aplicacion, sin escuchar todavia.
 *
 * Las pruebas de extremo a extremo la importan para levantarla en un puerto
 * efimero y hablarle por HTTP de verdad: es la unica forma de comprobar lo que
 * vive dentro de una ruta —permisos, codigos de estado, que se guarda y que
 * no— sin reescribir esa logica en el test y acabar probando la copia.
 */
export { app };

/**
 * El paso de arranque que marca la instancia como instalada cuando ya hay
 * administracion. `startServer` lo ejecuta antes de escuchar, asi que una
 * prueba que levanta `app` por su cuenta tiene que ejecutarlo tambien: sin el,
 * `setupGuard` responde 428 ("instalacion inicial requerida") a **todas** las
 * rutas /api y la prueba no llega ni a la ruta que queria comprobar.
 */
export { ensureLegacyInstanceConfig };

/**
 * Arranque automatico al importar, salvo que se pida lo contrario.
 *
 * `DOCENTOS_SKIP_LISTEN=1` es la puerta que usan las pruebas: sin ella,
 * importar este archivo abriria un segundo servidor en el 3000 —o moriria con
 * EADDRINUSE contra el que ya este corriendo— y dejaria el proceso vivo al
 * acabar el test.
 *
 * Se comprueba la variable en vez de deducir si este archivo es el punto de
 * entrada: esa deteccion depende de `process.argv[1]`, que no es igual bajo
 * `tsx server.ts` que bajo `node dist/server.js`, y equivocarse ahi significa
 * que la imagen de produccion arranca y no escucha. Nadie declara esta
 * variable en desarrollo ni en el contenedor, asi que para ellos no cambia
 * nada.
 */
if (process.env.DOCENTOS_SKIP_LISTEN !== '1') {
  startServer().catch(async (error) => {
    console.error('❌ No se pudo iniciar DocentOS:', error);
    await prisma.$disconnect();
    process.exitCode = 1;
  });
}

// Reload env

// Reload after youtube fix
