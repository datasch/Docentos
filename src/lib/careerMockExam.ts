/**
 * Motor transversal de Simulacro Integral Cronometrado para Carreras de DocentOS.
 *
 * Selecciona preguntas balanceadas entre todos los módulos con examen de una
 * carrera, nunca filtra claves al cliente y calcula puntaje proyectado (/2000)
 * más diagnóstico por módulo.
 */
import { deterministicOrder } from './quizRotation.js';

export interface MockExamPoolQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  topic?: string;
  lessonOrder?: number;
}

export interface MockExamModulePool {
  moduleId: string;
  moduleTitle: string;
  questions: MockExamPoolQuestion[];
}

export interface MockExamSelectedQuestion extends MockExamPoolQuestion {
  moduleId: string;
  moduleTitle: string;
}

export interface SanitizedMockExamQuestion {
  id: string;
  moduleId: string;
  moduleTitle: string;
  topic?: string;
  text: string;
  options: string[];
}

export type MockReadinessLevel =
  | 'LISTO_PARA_INGRESO'
  | 'EN_ZONA_COMPETITIVA'
  | 'REQUIERE_REFUERZO'
  | 'BASE_INICIAL';

export interface MockExamModuleBreakdown {
  moduleId: string;
  moduleTitle: string;
  totalQuestions: number;
  correctCount: number;
  scorePercentage: number;
}

export interface MockExamResult {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  scorePercentage: number;
  projectedScore2000: number;
  readinessLevel: MockReadinessLevel;
  elapsedSeconds: number;
  moduleBreakdown: MockExamModuleBreakdown[];
  weakModules: MockExamModuleBreakdown[];
}

export function buildCareerMockExam(
  pools: readonly MockExamModulePool[],
  maxQuestions: number = 30,
  seed: string = 'mock',
): {
  questions: SanitizedMockExamQuestion[];
  durationMinutes: number;
  totalPoolSize: number;
} {
  const safeMax = Math.max(1, Math.floor(maxQuestions));
  const nonEmptyPools = pools
    .filter((p) => Array.isArray(p.questions) && p.questions.length > 0)
    .map((p) => ({
      moduleId: p.moduleId,
      moduleTitle: p.moduleTitle,
      ordered: deterministicOrder(p.questions, `${seed}:${p.moduleId}`),
    }));

  const totalPoolSize = nonEmptyPools.reduce((sum, p) => sum + p.ordered.length, 0);
  if (totalPoolSize === 0) {
    return { questions: [], durationMinutes: 0, totalPoolSize: 0 };
  }

  // Round-robin equilibrado para cubrir todas las fases/módulos de la carrera.
  const selected: SanitizedMockExamQuestion[] = [];
  const pointers = nonEmptyPools.map(() => 0);
  const usedIds = new Set<string>();

  let addedInPass = true;
  while (selected.length < safeMax && addedInPass) {
    addedInPass = false;
    for (let i = 0; i < nonEmptyPools.length && selected.length < safeMax; i += 1) {
      const pool = nonEmptyPools[i];
      while (pointers[i] < pool.ordered.length) {
        const candidate = pool.ordered[pointers[i]];
        pointers[i] += 1;
        if (usedIds.has(candidate.id)) continue;
        usedIds.add(candidate.id);
        selected.push({
          id: candidate.id,
          moduleId: pool.moduleId,
          moduleTitle: pool.moduleTitle,
          ...(candidate.topic ? { topic: candidate.topic } : {}),
          text: candidate.text,
          options: candidate.options,
        });
        addedInPass = true;
        break;
      }
    }
  }

  const durationMinutes = Math.max(5, selected.length);
  return {
    questions: selected,
    durationMinutes,
    totalPoolSize,
  };
}

export function resolveReadinessLevel(scorePercentage: number): MockReadinessLevel {
  if (scorePercentage >= 80) return 'LISTO_PARA_INGRESO';
  if (scorePercentage >= 65) return 'EN_ZONA_COMPETITIVA';
  if (scorePercentage >= 45) return 'REQUIERE_REFUERZO';
  return 'BASE_INICIAL';
}

export function gradeCareerMockExam(
  selectedQuestions: readonly MockExamSelectedQuestion[],
  answers: Record<string, number>,
  elapsedSeconds: number = 0,
): MockExamResult {
  const totalQuestions = selectedQuestions.length;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const byModule = new Map<string, { moduleId: string; moduleTitle: string; total: number; correct: number }>();

  for (const q of selectedQuestions) {
    let bucket = byModule.get(q.moduleId);
    if (!bucket) {
      bucket = { moduleId: q.moduleId, moduleTitle: q.moduleTitle, total: 0, correct: 0 };
      byModule.set(q.moduleId, bucket);
    }
    bucket.total += 1;

    const picked = answers[q.id];
    if (picked === undefined || picked === null) {
      unansweredCount += 1;
    } else if (Number.isInteger(picked) && picked === q.correctIndex) {
      correctCount += 1;
      bucket.correct += 1;
    } else {
      incorrectCount += 1;
    }
  }

  const scorePercentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const projectedScore2000 = Math.round(scorePercentage * 20);
  const readinessLevel = resolveReadinessLevel(scorePercentage);

  const moduleBreakdown: MockExamModuleBreakdown[] = Array.from(byModule.values()).map((entry) => ({
    moduleId: entry.moduleId,
    moduleTitle: entry.moduleTitle,
    totalQuestions: entry.total,
    correctCount: entry.correct,
    scorePercentage: entry.total > 0 ? Math.round((entry.correct / entry.total) * 100) : 0,
  }));

  const weakModules = moduleBreakdown
    .filter((m) => m.scorePercentage < 75)
    .sort((a, b) => a.scorePercentage - b.scorePercentage);

  return {
    totalQuestions,
    correctCount,
    incorrectCount,
    unansweredCount,
    scorePercentage,
    projectedScore2000,
    readinessLevel,
    elapsedSeconds: Math.max(0, Math.floor(elapsedSeconds || 0)),
    moduleBreakdown,
    weakModules,
  };
}
