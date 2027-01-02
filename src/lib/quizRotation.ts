/**
 * Motor determinístico de rotación de banco de preguntas para exámenes de módulo.
 *
 * Garantiza que en cada ciclo de reintento el alumno reciba un bloque distinto
 * de preguntas antes de volver a repetir, evitando memorización mecánica y
 * preservando retrocompatibilidad total cuando el banco es pequeño.
 */

export const DEFAULT_ROTATING_QUIZ_SIZE = 5;

function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function deterministicOrder<T extends { id: string }>(items: readonly T[], seed: string): T[] {
  return [...items]
    .map((item, idx) => ({
      item,
      score: fnv1aHash(`${seed}:${item.id}:${idx}`),
    }))
    .sort((a, b) => a.score - b.score || a.item.id.localeCompare(b.item.id))
    .map((entry) => entry.item);
}

/**
 * Selecciona un bloque rotativo sin solapamiento por ciclo de intento.
 * - Si `bank.length <= size`, devuelve el banco completo (100% retrocompatible).
 * - Si `bank.length > size`, ordena determinísticamente por `seed` y recorre
 *   ventanas consecutivas según `attemptNumber`.
 */
export function selectRotatingQuizQuestions<T extends { id: string }>(
  bank: readonly T[],
  attemptNumber: number,
  seed: string,
  size: number = DEFAULT_ROTATING_QUIZ_SIZE,
): T[] {
  const safeSize = Math.max(1, Math.floor(size));
  if (bank.length <= safeSize) {
    return [...bank];
  }
  const ordered = deterministicOrder(bank, seed);
  const totalChunks = Math.ceil(ordered.length / safeSize);
  const safeAttempt = Number.isFinite(attemptNumber) && attemptNumber >= 0 ? Math.floor(attemptNumber) : 0;
  const chunkIndex = safeAttempt % totalChunks;
  const start = chunkIndex * safeSize;
  const selected = ordered.slice(start, start + safeSize);

  // Si el último bloque es más corto que `safeSize`, completamos desde el
  // inicio evitando duplicados dentro del mismo intento.
  if (selected.length < safeSize) {
    const usedIds = new Set(selected.map((q) => q.id));
    for (const candidate of ordered) {
      if (selected.length >= safeSize) break;
      if (!usedIds.has(candidate.id)) {
        selected.push(candidate);
        usedIds.add(candidate.id);
      }
    }
  }
  return selected;
}

export interface StoredQuizAttemptPayload {
  answers: Record<string, number>;
  questionIds: string[] | null;
}

/**
 * Serializa respuestas de un intento preservando compatibilidad con el formato
 * clásico `{ "0": 1 }` cuando no hay rotación por `questionIds`.
 */
export function serializeAttemptPayload(
  answers: Record<string, number> | Record<number, number>,
  questionIds?: string[] | null,
): string {
  if (Array.isArray(questionIds) && questionIds.length > 0) {
    return JSON.stringify({
      answers,
      questionIds,
    });
  }
  return JSON.stringify(answers);
}

/**
 * Lee tanto intentos históricos (`{ "0": 1 }`) como intentos rotados
 * (`{ answers: { "0": 1 }, questionIds: [...] }`).
 */
export function parseStoredAttemptPayload(answersJson: string): StoredQuizAttemptPayload {
  try {
    const parsed = JSON.parse(answersJson || '{}');
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      'answers' in parsed &&
      parsed.answers &&
      typeof parsed.answers === 'object' &&
      !Array.isArray(parsed.answers)
    ) {
      const rawIds = (parsed as { questionIds?: unknown }).questionIds;
      const questionIds = Array.isArray(rawIds)
        ? rawIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        : null;
      return {
        answers: parsed.answers as Record<string, number>,
        questionIds: questionIds && questionIds.length > 0 ? questionIds : null,
      };
    }
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { answers: parsed as Record<string, number>, questionIds: null };
    }
  } catch {
    // Payload inválido: se retorna vacío para evitar romper la vista.
  }
  return { answers: {}, questionIds: null };
}
