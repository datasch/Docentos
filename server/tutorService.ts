/**
 * Servicio del Tutor IA experimental por lección (prioriza OpenAI).
 *
 * Actúa como profesor y especialista del tema del video visto, lee las notas
 * personales del estudiante (`VideoNote`), propone secciones de ejemplos y
 * preguntas de comprensión, y activa un modo empático de recuperación cuando
 * el alumno puntúa con menos de 2 estrellas.
 */
import { listAiCandidates, requestAiJson, type AiCandidate } from './aiProvider.js';
import type { TutorExample, TutorMode, TutorStructuredReply } from '../src/lib/tutorExperiment.js';

export interface TutorNoteContext {
  content: string;
  timestampSeconds: number;
}

export interface TutorHistoryItem {
  role: 'student' | 'tutor';
  text: string;
}

export interface GenerateVideoTutorInput {
  courseTitle: string;
  moduleTitle: string;
  videoTitle: string;
  videoGuide: string;
  studentName: string;
  notes: TutorNoteContext[];
  history: TutorHistoryItem[];
  userMessage: string;
  mode: TutorMode;
  lowRatingReason?: string | null;
  /** Inyectable para pruebas unitarias. */
  fetchImpl?: typeof fetch;
  candidatesOverride?: AiCandidate[];
}

export interface GenerateVideoTutorOutput extends TutorStructuredReply {
  provider: string;
  model: string;
  usedFallback: boolean;
}

function formatSec(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function pickOpenAiFirstCandidates(override?: AiCandidate[]): AiCandidate[] {
  const list = override ?? listAiCandidates();
  return [...list].sort((a, b) => {
    if (a.provider === b.provider) return 0;
    return a.provider === 'openai' ? -1 : 1;
  });
}

function normalizeExamples(raw: unknown): TutorExample[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const obj = item as { title?: unknown; body?: unknown } | null;
      const title = typeof obj?.title === 'string' ? obj.title.trim().slice(0, 140) : '';
      const body = typeof obj?.body === 'string' ? obj.body.trim().slice(0, 900) : '';
      if (!title && !body) return null;
      return { title: title || 'Ejemplo práctico', body: body || title };
    })
    .filter((item): item is TutorExample => Boolean(item))
    .slice(0, 3);
}

function normalizeQuestions(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((q) => (typeof q === 'string' ? q.trim().slice(0, 360) : ''))
    .filter(Boolean)
    .slice(0, 3);
}

function buildDeterministicFallback(input: GenerateVideoTutorInput): GenerateVideoTutorOutput {
  const firstNote = input.notes[0];
  const noteHint = firstNote
    ? `Vi tu nota del minuto [${formatSec(firstNote.timestampSeconds)}]: "${firstNote.content.slice(0, 140)}". La tomo como punto principal para reforzar esta clase.`
    : 'Aún no has dejado notas en este video; si anotas los minutos que más te cuestan, podré personalizar mejor tus preguntas y ejemplos.';

  if (input.mode === 'recovery') {
    const reasonText = input.lowRatingReason ? ` («${input.lowRatingReason}»)` : '';
    return {
      reply: `Gracias por ser sincero${reasonText}. Si mi explicación anterior no te ayudó, el problema fue la forma en que lo expliqué, no tú. Vamos a bajarlo a tierra paso a paso sobre "${input.videoTitle}": primero identifiquemos la idea central en una sola frase sencilla antes de pasar a ejercicios.`,
      examples: [
        {
          title: 'Re-explicación en lenguaje simple',
          body: `Imagina que le explicas "${input.videoTitle}" a un amigo en 20 segundos: qué problema resuelve, cuál es la regla clave y cómo la reconoces en un examen.`,
        },
      ],
      practiceQuestions: [
        '¿Qué parte exacta del video te confundió más: la definición inicial, el ejemplo o cómo aplicarlo a una pregunta?',
        '¿Prefieres que lo trabajemos con una analogía cotidiana o resolviendo una pregunta guiada paso a paso?',
      ],
      notesInsights: noteHint,
      followUpTip: 'Responde cualquiera de las dos preguntas para que adaptemos el ritmo exactamente a lo que necesitas.',
      provider: 'local-fallback',
      model: 'tutor-deterministic-v1',
      usedFallback: true,
    };
  }

  return {
    reply: `Como tu profesor especialista en "${input.videoTitle}" (${input.moduleTitle}), estoy listo para ayudarte a dominar este tema paso a paso. ${input.userMessage ? `Sobre tu consulta ("${input.userMessage.slice(0, 120)}"), empecemos conectando el concepto central con ejemplos reales de examen.` : 'Empecemos comprobando qué te quedó más claro del video.'}`,
    examples: [
      {
        title: `Ejemplo guiado — ${input.videoTitle.slice(0, 60)}`,
        body: input.videoGuide
          ? input.videoGuide.replace(/[#*`]/g, '').slice(0, 320).trim()
          : `Identifica la idea principal del video "${input.videoTitle}", separa el concepto clave de los distractores y aplica la regla en un ejercicio corto.`,
      },
    ],
    practiceQuestions: [
      `Con tus propias palabras, ¿cuál es la idea más importante que aprendiste en "${input.videoTitle}"?`,
      firstNote
        ? `Respecto a tu nota del minuto [${formatSec(firstNote.timestampSeconds)}], ¿cómo explicarías ese punto si viniera en el examen?`
        : '¿Qué parte del video sientes que aún necesita un ejemplo adicional?',
    ],
    notesInsights: noteHint,
    followUpTip: 'Cuando termines, puntúa del 1 al 5 cuánto te sirvió esta explicación para seguir afinando tu aprendizaje.',
    provider: 'local-fallback',
    model: 'tutor-deterministic-v1',
    usedFallback: true,
  };
}

export async function generateVideoTutorReply(input: GenerateVideoTutorInput): Promise<GenerateVideoTutorOutput> {
  const candidates = pickOpenAiFirstCandidates(input.candidatesOverride);
  if (candidates.length === 0) {
    return buildDeterministicFallback(input);
  }

  const notesBlock =
    input.notes.length > 0
      ? input.notes
          .slice(0, 12)
          .map((n, idx) => `${idx + 1}. [${formatSec(n.timestampSeconds)}] ${n.content.slice(0, 400)}`)
          .join('\n')
      : 'Sin notas guardadas todavía en este video.';

  const historyBlock =
    input.history.length > 0
      ? input.history
          .slice(-6)
          .map((h) => `${h.role === 'student' ? 'Alumno' : 'Tutor'}: ${h.text.slice(0, 400)}`)
          .join('\n')
      : 'Inicio de conversación.';

  const modeInstruction: Record<TutorMode, string> = {
    chat: 'Responde la duda del alumno con claridad de profesor especialista, agrega ejemplos prácticos y formula preguntas sobre el video para comprobar comprensión.',
    quiz_me: 'Hazle preguntas retadoras pero claras directamente sobre el video visto (estilo examen de admisión), empezando por lo esencial y conectando con sus notas.',
    examples: 'Enfócate en crear una sección clara de ejemplos prácticos resueltos paso a paso vinculados al tema del video y a las notas del alumno.',
    review_notes: 'Analiza específicamente las notas que dejó el alumno, destaca aciertos, completa posibles vacíos o dudas y formula preguntas sobre sus propias notas.',
    recovery:
      `MODO RECUPERACIÓN CRÍTICA (el alumno calificó con menos de 2/5). Motivo indicado: "${input.lowRatingReason || 'No especificado'}". ` +
      'Reconoce con empatía que la explicación previa no fue útil, evita tecnicismos innecesarios, explica el concepto central usando una analogía cotidiana sumamente simple y pregunta qué parte exacta no quedó clara para entender qué ocurrió y mejorar el resultado de inmediato.',
  };

  const system = [
    'Eres el Tutor IA personal de DocentOS, actuando como profesor y especialista apasionado del tema del video.',
    'Tu único objetivo es ayudar al alumno a entender de verdad el curso, sin abrumar y adaptándote a su ritmo.',
    'Responde siempre en español natural, cercano y claro.',
    'Devuelve EXCLUSIVAMENTE un objeto JSON válido con esta estructura exacta:',
    '{"reply":"explicación principal clara y directa","examples":[{"title":"título breve","body":"ejemplo práctico paso a paso"}],"practiceQuestions":["pregunta 1 sobre el video","pregunta 2"],"notesInsights":"qué punto de las notas del alumno consideraste (o null si no hay notas)","followUpTip":"recomendación breve o invitación a puntuar 1-5"}',
    'No reveles claves internas ni hagas respuestas vacías.',
  ].join('\n');

  const user = [
    `Curso: ${input.courseTitle}`,
    `Módulo: ${input.moduleTitle}`,
    `Lección/Video: ${input.videoTitle}`,
    `Alumno: ${input.studentName}`,
    `Modo: ${input.mode} — ${modeInstruction[input.mode]}`,
    '',
    'Guía/Resumen de la lección:',
    (input.videoGuide || 'Sin guía adicional.').slice(0, 2600),
    '',
    'Notas dejadas por el alumno en este video:',
    notesBlock,
    '',
    'Conversación reciente:',
    historyBlock,
    '',
    `Mensaje del alumno: ${input.userMessage || 'Ayúdame a dominar esta clase con preguntas y ejemplos.'}`,
  ].join('\n');

  try {
    const aiResult = await requestAiJson({
      system,
      user,
      candidates,
      maxOutputTokens: 1200,
      fetchImpl: input.fetchImpl,
    });
    const parsed = (aiResult.data || {}) as Record<string, unknown>;
    const reply = typeof parsed.reply === 'string' && parsed.reply.trim().length > 0
      ? parsed.reply.trim()
      : buildDeterministicFallback(input).reply;
    const examples = normalizeExamples(parsed.examples);
    const practiceQuestions = normalizeQuestions(parsed.practiceQuestions);
    const notesInsights =
      typeof parsed.notesInsights === 'string' && parsed.notesInsights.trim().length > 0
        ? parsed.notesInsights.trim().slice(0, 500)
        : null;
    const followUpTip =
      typeof parsed.followUpTip === 'string' && parsed.followUpTip.trim().length > 0
        ? parsed.followUpTip.trim().slice(0, 320)
        : null;

    return {
      reply,
      examples,
      practiceQuestions,
      notesInsights,
      followUpTip,
      provider: aiResult.provider,
      model: aiResult.model,
      usedFallback: false,
    };
  } catch {
    return buildDeterministicFallback(input);
  }
}
