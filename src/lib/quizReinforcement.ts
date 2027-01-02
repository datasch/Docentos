/**
 * Motor reutilizable de diagnóstico y refuerzo cíclico para exámenes de DocentOS.
 *
 * Seguridad:
 *  - Nunca expone `correctIndex`, el texto de la opción correcta ni `explanation`.
 *  - Solo informa qué temas/lecciones debe reforzar el alumno antes de volver a intentarlo.
 */

export interface QuizReinforcementTopic {
  topic: string;
  missedQuestions: number;
  totalQuestions: number;
  recommendedLessonId: string | null;
  recommendedLessonTitle: string | null;
  actionTip: string;
}

export interface QuizReinforcementPlan {
  missedCount: number;
  totalCount: number;
  scorePercentage: number;
  passingScore: number;
  pointsNeeded: number;
  masteryLevel: 'CRITICAL' | 'DEVELOPING' | 'NEAR_MASTERY' | 'MASTERED';
  weakTopics: QuizReinforcementTopic[];
  nextCycleSteps: string[];
}

interface QuestionLike {
  text: string;
  options: string[];
  correctIndex: number;
  topic?: string;
  lessonOrder?: number;
}

interface LessonLike {
  id: string;
  order: number;
  title: string;
}

const STOP_WORDS = new Set([
  'para', 'como', 'cual', 'cuales', 'entre', 'sobre', 'desde', 'hasta', 'donde',
  'cuando', 'tiene', 'deben', 'puede', 'según', 'segun', 'parte', 'menos', 'mayor',
  'menor', 'este', 'esta', 'estos', 'estas', 'unos', 'unas', 'cada', 'solo', 'todo',
  'todos', 'toda', 'todas', 'porque', 'pero', 'sino', 'mas', 'más', 'con', 'sin',
  'por', 'las', 'los', 'del', 'una', 'uno', 'que', 'qué', 'cómo', 'cuál', 'son',
]);

function tokenize(text: string): Set<string> {
  const normalized = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');
  const tokens = new Set<string>();
  for (const part of normalized.split(/\s+/)) {
    if (part.length >= 4 && !STOP_WORDS.has(part)) {
      tokens.add(part);
    }
  }
  return tokens;
}

function matchLessonForQuestion(q: QuestionLike, lessons: LessonLike[]): LessonLike | null {
  if (!lessons.length) return null;
  if (typeof q.lessonOrder === 'number' && Number.isFinite(q.lessonOrder)) {
    const exact = lessons.find((l) => l.order === q.lessonOrder);
    if (exact) return exact;
  }
  const qTokens = tokenize(`${q.topic || ''} ${q.text}`);
  if (qTokens.size === 0) return lessons[0];

  let bestLesson: LessonLike | null = null;
  let bestScore = 0;
  for (const lesson of lessons) {
    const lTokens = tokenize(lesson.title);
    let score = 0;
    for (const tok of qTokens) {
      if (lTokens.has(tok)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestLesson = lesson;
    }
  }
  return bestLesson ?? lessons[0];
}

function cleanTopicLabel(q: QuestionLike, matchedLesson: LessonLike | null): string {
  if (q.topic && q.topic.trim().length > 0) {
    return q.topic.trim();
  }
  if (matchedLesson) {
    return matchedLesson.title.replace(/^\d+(?:\.\d+)*\s*/, '').trim() || matchedLesson.title;
  }
  return 'Conceptos clave del módulo';
}

export function buildQuizReinforcementPlan(params: {
  questions: QuestionLike[];
  answers: Record<string, number> | Record<number, number>;
  lessons: LessonLike[];
  scorePercentage: number;
  passingScore: number;
}): QuizReinforcementPlan {
  const { questions, answers, lessons, scorePercentage, passingScore } = params;
  const totalCount = questions.length;
  const pointsNeeded = Math.max(0, passingScore - scorePercentage);

  const groups = new Map<
    string,
    {
      topic: string;
      missedQuestions: number;
      totalQuestions: number;
      lesson: LessonLike | null;
    }
  >();

  let missedCount = 0;
  questions.forEach((q, idx) => {
    const rawAns =
      (answers as Record<number, number>)[idx] ??
      (answers as Record<string, number>)[String(idx)];
    const isCorrect = Number.isInteger(rawAns) && rawAns === q.correctIndex;
    const lesson = matchLessonForQuestion(q, lessons);
    const topic = cleanTopicLabel(q, lesson);

    const existing = groups.get(topic) ?? {
      topic,
      missedQuestions: 0,
      totalQuestions: 0,
      lesson,
    };
    existing.totalQuestions += 1;
    if (!isCorrect) {
      existing.missedQuestions += 1;
      missedCount += 1;
    }
    if (!existing.lesson && lesson) {
      existing.lesson = lesson;
    }
    groups.set(topic, existing);
  });

  const weakTopics: QuizReinforcementTopic[] = Array.from(groups.values())
    .filter((g) => g.missedQuestions > 0)
    .sort((a, b) => b.missedQuestions - a.missedQuestions || a.topic.localeCompare(b.topic))
    .map((g) => ({
      topic: g.topic,
      missedQuestions: g.missedQuestions,
      totalQuestions: g.totalQuestions,
      recommendedLessonId: g.lesson?.id ?? null,
      recommendedLessonTitle: g.lesson?.title ?? null,
      actionTip: g.lesson
        ? `Repasa la clase y la guía «${g.lesson.title}», anota la regla que fallaste en tu cuaderno de errores y resuelve un ejercicio similar.`
        : `Refuerza el tema «${g.topic}» revisando tus apuntes del módulo antes del siguiente intento.`,
    }));

  const masteryLevel: QuizReinforcementPlan['masteryLevel'] =
    scorePercentage >= passingScore
      ? 'MASTERED'
      : scorePercentage >= Math.max(50, passingScore - 15)
        ? 'NEAR_MASTERY'
        : scorePercentage >= 40
          ? 'DEVELOPING'
          : 'CRITICAL';

  const nextCycleSteps =
    masteryLevel === 'MASTERED'
      ? [
          'Dominaste esta fase: avanza a la siguiente etapa de tu ruta.',
          'Guarda tus conceptos clave en tu resumen final para futuros simulacros.',
        ]
      : [
          `1. Repasa los ${weakTopics.length || 1} tema(s) prioritario(s) marcados arriba abriendo su clase recomendada.`,
          '2. Registra en tu cuaderno de errores la regla, fórmula o concepto que te faltó (sin memorizar respuestas).',
          `3. Espera el cierre del enfriamiento y vuelve a rendir el examen hasta alcanzar ≥ ${passingScore} % para desbloquear la siguiente fase.`,
        ];

  return {
    missedCount,
    totalCount,
    scorePercentage,
    passingScore,
    pointsNeeded,
    masteryLevel,
    weakTopics,
    nextCycleSteps,
  };
}
