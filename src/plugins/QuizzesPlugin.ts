/**
 * Plugin Core: Exámenes, Cuestionarios & Control de Bloqueo de Módulos (`QuizzesPlugin.ts`)
 *
 * Administra el ciclo de vida completo de las evaluaciones de DocentOS:
 * - Control estricto de temporizadores y límite de tiempo.
 * - Evaluación automática e instantánea al enviar respuestas.
 * - Lógica de desbloqueo/bloqueo de módulos basada en la nota obtenida (threshold).
 */

import { AcademiaPlugin, Module, User } from '../types';
import { api } from '../lib/api';

export interface QuizQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizEvaluationResult {
  scorePercentage: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  passingScore: number;
  questionDetails: {
    questionId: string;
    userAnswer?: number;
    correctAnswer: number;
    isCorrect: boolean;
    explanation: string;
  }[];
}

export interface UserQuizAttempt {
  moduleId: string;
  userId: string;
  scorePercentage: number;
  passed: boolean;
  timestamp: string;
}

/**
 * Banco de preguntas por identificador de modulo (memoria local sincronizada con API).
 */
export const MODULE_QUIZZES: Record<string, QuizQuestion[]> = {};

/** Ejemplo del formato esperado; no se asigna a ningun modulo. */
export const SAMPLE_QUIZ: QuizQuestion[] = [
  {
    id: 'q1',
    text: '¿Cuál es el objetivo principal de la arquitectura modular en DocentOS?',
    options: [
      'Aumentar el consumo de recursos',
      'Permitir desacoplamiento y extensión mediante plugins independientes',
      'Eliminar el acceso a bases de datos',
      'Reemplazar la interfaz por consolas de comandos',
    ],
    correctIndex: 1,
    explanation:
      'La arquitectura modular permite habilitar/deshabilitar funcionalidades sin modificar el núcleo del software.',
  },
  {
    id: 'q2',
    text: '¿Qué ventaja ofrece la integración de Google Drive en los programas de mentoría?',
    options: [
      'Alojamiento directo de videos HD sin costo de almacenamiento de servidor',
      'Imposibilidad de reproducir contenidos',
      'Requiere descargar los archivos manualmente',
      'Ninguna ventaja',
    ],
    correctIndex: 0,
    explanation: 'Google Drive actúa como motor de streaming sin sobrecargar la infraestructura propia.',
  },
  {
    id: 'q3',
    text: '¿Qué sucede al completar el 100% de las lecciones en DocentOS?',
    options: [
      'Se borran los datos del estudiante',
      'Se bloquea la cuenta',
      'El plugin de Certificados genera un diploma firmado digitalmente con ID de verificación',
      'Se envía una factura automática',
    ],
    correctIndex: 2,
    explanation: 'Al alcanzar el 100%, el sistema emite automáticamente la certificación oficial.',
  },
];

/**
 * Cuantas preguntas tiene el examen de cada modulo, sin las preguntas.
 *
 * El temario y el candado de modulos solo necesitan saber **si** hay examen y
 * de que tamaño. Cargar el examen entero para responder a eso bajaba las
 * respuestas correctas al navegador de quien todavia estaba viendo el video.
 */
export const MODULE_QUIZ_COUNTS: Record<string, number> = {};

/** Preguntas de un modulo; vacio cuando ese modulo no tiene examen. */
export function getModuleQuestions(moduleId: string): QuizQuestion[] {
  return MODULE_QUIZZES[moduleId] ?? [];
}

export function setModuleQuiz(moduleId: string, questions: QuizQuestion[]): void {
  if (!questions || questions.length === 0) {
    delete MODULE_QUIZZES[moduleId];
    delete MODULE_QUIZ_COUNTS[moduleId];
  } else {
    MODULE_QUIZZES[moduleId] = questions;
    MODULE_QUIZ_COUNTS[moduleId] = questions.length;
  }
}

export function syncModuleQuizzes(quizzesMap: Record<string, QuizQuestion[]>): void {
  Object.keys(MODULE_QUIZZES).forEach((k) => delete MODULE_QUIZZES[k]);
  if (quizzesMap) {
    Object.assign(MODULE_QUIZZES, quizzesMap);
  }
  Object.keys(MODULE_QUIZ_COUNTS).forEach((k) => delete MODULE_QUIZ_COUNTS[k]);
  Object.entries(MODULE_QUIZZES).forEach(([moduleId, preguntas]) => {
    if (preguntas && preguntas.length > 0) MODULE_QUIZ_COUNTS[moduleId] = preguntas.length;
  });
}

/** Registra el recuento que devuelve el servidor, sin traer las preguntas. */
export function syncModuleQuizCounts(counts: Record<string, number>): void {
  Object.keys(MODULE_QUIZ_COUNTS).forEach((k) => delete MODULE_QUIZ_COUNTS[k]);
  if (!counts) return;
  Object.entries(counts).forEach(([moduleId, total]) => {
    if (typeof total === 'number' && total > 0) MODULE_QUIZ_COUNTS[moduleId] = total;
  });
}

/**
 * Numero de preguntas del examen de un modulo.
 *
 * El recuento manda sobre las preguntas cargadas: el alumno tiene el recuento
 * de todo el curso y las preguntas solo del examen que esta rindiendo.
 */
export function getModuleQuestionCount(moduleId: string): number {
  return MODULE_QUIZ_COUNTS[moduleId] ?? getModuleQuestions(moduleId).length;
}

export function moduleHasQuiz(moduleId: string): boolean {
  return getModuleQuestionCount(moduleId) > 0;
}

export class QuizzesPluginEngine {
  private userAttemptsStore: Map<string, UserQuizAttempt> = new Map();

  public async submitAttempt(moduleId: string, answers: Record<number, number>, questionIds?: string[]) {
    return api.submitQuizAttempt(moduleId, answers, questionIds);
  }

  public restoreAttempts(userId: string, attempts: { moduleId: string; scorePercentage: number; passed: boolean; createdAt: string }[], moduleIds: string[]): void {
    for (const moduleId of moduleIds) this.userAttemptsStore.delete(`${userId}_${moduleId}`);
    for (const attempt of attempts) {
      const key = `${userId}_${attempt.moduleId}`;
      const prior = this.userAttemptsStore.get(key);
      if (!prior || attempt.scorePercentage > prior.scorePercentage) {
        this.userAttemptsStore.set(key, { userId, moduleId: attempt.moduleId, scorePercentage: attempt.scorePercentage, passed: attempt.passed, timestamp: attempt.createdAt });
      }
    }
  }

  /**
   * Evalúa automáticamente las respuestas enviadas contra las respuestas correctas.
   */
  public evaluateQuiz(
    questions: QuizQuestion[],
    userAnswers: Record<string, number>,
    passingScoreThreshold: number = 80
  ): QuizEvaluationResult {
    let correctCount = 0;
    const details = questions.map((q) => {
      const userAnswer = userAnswers[q.id];
      const isCorrect = userAnswer === q.correctIndex;
      if (isCorrect) correctCount += 1;

      return {
        questionId: q.id,
        userAnswer,
        correctAnswer: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const totalQuestions = questions.length;
    const scorePercentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const passed = scorePercentage >= passingScoreThreshold;

    return {
      scorePercentage,
      correctCount,
      totalQuestions,
      passed,
      passingScore: passingScoreThreshold,
      questionDetails: details,
    };
  }

  /**
   * Verifica si el tiempo del examen ha expirado.
   */
  public isTimeExpired(startTimeMs: number, timeLimitMinutes: number): boolean {
    const elapsedSeconds = (Date.now() - startTimeMs) / 1000;
    return elapsedSeconds >= timeLimitMinutes * 60;
  }

  /**
   * Calcula el tiempo restante en segundos.
   */
  public getTimeRemainingSeconds(startTimeMs: number, timeLimitMinutes: number): number {
    const elapsedSeconds = (Date.now() - startTimeMs) / 1000;
    const remaining = Math.max(0, timeLimitMinutes * 60 - elapsedSeconds);
    return Math.floor(remaining);
  }

  /**
   * Registra el intento de un usuario para un módulo.
   */
  public recordAttempt(userId: string, moduleId: string, scorePercentage: number, passingThreshold: number = 80, serverPassed?: boolean): UserQuizAttempt {
    const key = `${userId}_${moduleId}`;
    const passed = serverPassed ?? scorePercentage >= passingThreshold;
    const attempt: UserQuizAttempt = {
      moduleId,
      userId,
      scorePercentage,
      passed,
      timestamp: new Date().toISOString(),
    };

    // Guarda el mejor resultado obtenido (un suspenso nunca pisa un aprobado)
    const previous = this.userAttemptsStore.get(key);
    if (!previous || (passed && !previous.passed) || (passed === previous.passed && scorePercentage > previous.scorePercentage)) {
      this.userAttemptsStore.set(key, attempt);
    }

    return attempt;
  }

  /**
   * Obtiene la calificación registrada del usuario para un módulo.
   */
  public getUserAttempt(userId: string, moduleId: string): UserQuizAttempt | undefined {
    return this.userAttemptsStore.get(`${userId}_${moduleId}`);
  }

  /**
   * Determina si un módulo está desbloqueado para el usuario.
   * El módulo 0 siempre está desbloqueado.
   * Los módulos posteriores (N > 0) requieren haber aprobado, con calificación
   * >= passingThreshold, cada módulo anterior **que tenga examen definido**.
   */
  public isModuleUnlocked(
    modules: Module[],
    moduleIndex: number,
    userId: string,
    passingThreshold: number = 80,
    pluginEnabled: boolean = true
  ): boolean {
    if (!pluginEnabled || moduleIndex <= 0) {
      return true;
    }

    // Verificar si aprobó todos los módulos anteriores que tengan examen. Un
    // módulo sin preguntas no bloquea nada: exigir un examen inexistente dejaría
    // el temario cerrado sin forma de abrirlo.
    for (let i = 0; i < moduleIndex; i++) {
      const prevModule = modules[i];
      if (!prevModule || !moduleHasQuiz(prevModule.id)) continue;
      const attempt = this.getUserAttempt(userId, prevModule.id);
      // `passed` viene del servidor: volver a comparar con la nota mínima del
      // navegador dejaba cerrado el módulo siguiente a quien ya había aprobado.
      if (!attempt || !attempt.passed) {
        return false;
      }
    }

    return true;
  }
}

export const quizzesPluginEngine = new QuizzesPluginEngine();

export const quizzesPlugin: AcademiaPlugin = {
  id: 'interactive-quizzes',
  name: 'Plugin de Exámenes & Evaluaciones Interactivos',
  description: 'Gestiona el ciclo de vida de los exámenes con temporizador, evaluación automática y bloqueo secuencial de módulos.',
  version: '2.1.0',
  enabled: true,
  category: 'quizzes',
  icon: 'CheckSquare',
  config: {
    passingScore: 80,
    timeLimitMinutes: 5,
    maxAttempts: 3,
    cooldownMinMinutes: 15,
    cooldownMaxMinutes: 30,
    resetTimeZone: 'America/Lima',
    enforceModuleLocking: true,
    showExplanations: true,
  },
};
