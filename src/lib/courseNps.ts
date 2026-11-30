/**
 * Encuesta NPS de calidad por curso (Inicio, Mitad y Final):
 * reglas, tipos y constantes compartidas entre servidor e interfaz.
 */

import { classifyNps, type NpsGroup, type NpsResult } from './listening';

export const COURSE_NPS_STAGES = ['START', 'MID', 'END'] as const;
export type CourseNpsStage = (typeof COURSE_NPS_STAGES)[number];

export const COURSE_NPS_STAGE_LABELS: Record<CourseNpsStage, string> = {
  START: 'Inicio',
  MID: 'Mitad',
  END: 'Final',
};

/** Solo la encuesta final (100%) es obligatoria; las de inicio y mitad son opcionales. */
export function isCourseNpsStageRequired(stage: CourseNpsStage): boolean {
  return stage === 'END';
}

export const COURSE_NPS_LIMITS = {
  commentMax: 1000,
} as const;

/**
 * Escala visible de 1 a 5 estrellas y su equivalencia en puntaje NPS (0-10):
 * 1-2 estrellas = Detractor (2, 5), 3 = Pasivo (7), 4-5 = Promotor (9, 10).
 */
export const COURSE_NPS_STAR_SCORES = [2, 5, 7, 9, 10] as const;

export function starsToNpsScore(stars: number): number {
  const index = Math.min(5, Math.max(1, Math.round(stars))) - 1;
  return COURSE_NPS_STAR_SCORES[index];
}

export function npsScoreToStars(score: number): number {
  if (score <= 3) return 1;
  if (score <= 6) return 2;
  if (score <= 8) return 3;
  if (score === 9) return 4;
  return 5;
}

export const NPS_TONE: Record<NpsGroup, string> = {
  DETRACTOR: 'border-danger/40 text-danger-light hover:bg-danger/15',
  PASSIVE: 'border-warning-light/40 text-warning-light hover:bg-warning-light/15',
  PROMOTER: 'border-success-light/40 text-success-light hover:bg-success-light/15',
};

export const NPS_SELECTED: Record<NpsGroup, string> = {
  DETRACTOR: 'border-danger-light bg-danger text-ink',
  PASSIVE: 'border-warning-light bg-warning-light text-canvas',
  PROMOTER: 'border-success-light bg-success-light text-canvas',
};

/**
 * Determina que hito de encuesta NPS corresponde mostrar segun el avance actual
 * del curso y los hitos ya respondidos o descartados. Prioriza END > MID > START
 * para no encadenar varios modales en cursos cortos o al retomar un curso avanzado.
 */
export function resolveCourseNpsStage(
  completedCount: number,
  totalCount: number,
  resolvedStages: ReadonlySet<CourseNpsStage>,
): CourseNpsStage | null {
  if (totalCount <= 0) return null;
  const safeCompleted = Math.max(0, completedCount);
  const progressRatio = safeCompleted / totalCount;

  if (safeCompleted >= totalCount) {
    return resolvedStages.has('END') ? null : 'END';
  }
  if (progressRatio >= 0.5) {
    return resolvedStages.has('MID') ? null : 'MID';
  }
  return resolvedStages.has('START') ? null : 'START';
}

export interface CourseNpsSubmission {
  stage: CourseNpsStage;
  npsScore?: number | null;
  comment?: string;
  dismissed?: boolean;
}

export interface CourseNpsStatusResponse {
  eligible: boolean;
  resolvedStages: CourseNpsStage[];
  answered: Array<{
    stage: CourseNpsStage;
    npsScore: number;
    createdAt: string;
  }>;
}

export interface CourseNpsCourseSummary {
  courseId: string;
  title: string;
  overall: NpsResult;
  stages: Record<CourseNpsStage, NpsResult>;
  deltaStartToEnd: number | null;
}

export interface CourseNpsCommentEntry {
  id: string;
  courseId: string;
  courseTitle: string;
  stage: CourseNpsStage;
  npsScore: number;
  npsGroup: NpsGroup;
  comment: string;
  author: { name: string; email: string } | null;
  createdAt: string;
}

export interface CourseNpsStudentResponse {
  id: string;
  userId: string;
  studentName: string;
  studentEmail: string;
  courseId: string;
  courseTitle: string;
  stage: CourseNpsStage;
  npsScore: number;
  npsGroup: NpsGroup;
  comment: string | null;
  createdAt: string;
}

export interface CourseNpsStudentCourseGroup {
  courseId: string;
  courseTitle: string;
  /** Promedio de los puntajes NPS respondidos por el alumno en este curso (1 a 3 etapas). */
  averageScore: number;
  npsGroup: NpsGroup;
  /** Etapas respondidas en orden cronologico del curso: Inicio -> Mitad -> Final. */
  stages: CourseNpsStudentResponse[];
  /** Fecha de la respuesta mas reciente dentro de este curso. */
  latestCreatedAt: string;
}

const COURSE_NPS_STAGE_ORDER: Record<CourseNpsStage, number> = {
  START: 0,
  MID: 1,
  END: 2,
};

/** Promedia puntajes NPS (0-10) redondeando a 1 decimal (ej. 10, 9.5, 8.7). */
export function averageNpsScores(scores: readonly number[]): number {
  if (scores.length === 0) return 0;
  const sum = scores.reduce((acc, value) => acc + value, 0);
  return Math.round((sum / scores.length) * 10) / 10;
}

/**
 * Agrupa las respuestas NPS de un alumno por curso para evitar tarjetas duplicadas
 * (Inicio, Mitad, Final del mismo curso) y calcula el promedio de las etapas respondidas.
 */
export function groupStudentCourseNps(
  responses: readonly CourseNpsStudentResponse[],
): CourseNpsStudentCourseGroup[] {
  const byCourse = new Map<
    string,
    {
      courseId: string;
      courseTitle: string;
      byStage: Map<CourseNpsStage, CourseNpsStudentResponse>;
      latestCreatedAt: string;
      latestMs: number;
    }
  >();

  for (const item of responses) {
    const itemMs = Date.parse(item.createdAt) || 0;
    let bucket = byCourse.get(item.courseId);
    if (!bucket) {
      bucket = {
        courseId: item.courseId,
        courseTitle: item.courseTitle,
        byStage: new Map(),
        latestCreatedAt: item.createdAt,
        latestMs: itemMs,
      };
      byCourse.set(item.courseId, bucket);
    }

    const prevStage = bucket.byStage.get(item.stage);
    const prevStageMs = prevStage ? Date.parse(prevStage.createdAt) || 0 : -1;
    if (!prevStage || itemMs >= prevStageMs) {
      bucket.byStage.set(item.stage, item);
    }

    if (itemMs > bucket.latestMs) {
      bucket.latestMs = itemMs;
      bucket.latestCreatedAt = item.createdAt;
    }
  }

  return [...byCourse.values()]
    .sort((a, b) => b.latestMs - a.latestMs)
    .map((bucket) => {
      const stages = [...bucket.byStage.values()].sort(
        (a, b) => COURSE_NPS_STAGE_ORDER[a.stage] - COURSE_NPS_STAGE_ORDER[b.stage],
      );
      const averageScore = averageNpsScores(stages.map((entry) => entry.npsScore));
      return {
        courseId: bucket.courseId,
        courseTitle: bucket.courseTitle,
        averageScore,
        npsGroup: classifyNps(averageScore),
        stages,
        latestCreatedAt: bucket.latestCreatedAt,
      };
    });
}

export interface CourseNpsStudentOption {
  userId: string;
  name: string;
  email: string;
  responses: number;
}

export interface CourseNpsSummaryData {
  overall: NpsResult & { distribution: number[] };
  byStage: Record<CourseNpsStage, NpsResult>;
  byCourse: CourseNpsCourseSummary[];
  recentComments: CourseNpsCommentEntry[];
  studentResponses: CourseNpsStudentResponse[];
  totalResponses: number;
  dismissedCount: number;
}

export interface CourseNpsSummaryResponse {
  summary: CourseNpsSummaryData;
  courses: { id: string; title: string }[];
  students: CourseNpsStudentOption[];
}
