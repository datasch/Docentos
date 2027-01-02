import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AVERSON_TUTOR_COURSE_ID,
  isTutorExperimentEnabledForUser,
  validateTutorFeedbackInput,
} from '../src/lib/tutorExperiment.ts';
import { generateVideoTutorReply } from '../server/tutorService.ts';

test('isTutorExperimentEnabledForUser grants access exclusively to Averson (and ADMIN on Averson course)', () => {
  assert.equal(isTutorExperimentEnabledForUser({ email: 'aversonjzn@gmail.com', role: 'MENTEE' }, 'any-course'), true);
  assert.equal(isTutorExperimentEnabledForUser({ email: 'AVERSON@GIANTUCCHI.COM', role: 'MENTEE' }, 'other'), true);
  assert.equal(isTutorExperimentEnabledForUser({ email: 'ceo@giantucchi.com', role: 'ADMIN' }, AVERSON_TUTOR_COURSE_ID), true);
  assert.equal(isTutorExperimentEnabledForUser({ email: 'ceo@giantucchi.com', role: 'ADMIN' }, 'other-course'), false);
  assert.equal(isTutorExperimentEnabledForUser({ email: 'student@gmail.com', role: 'MENTEE' }, AVERSON_TUTOR_COURSE_ID), false);
  assert.equal(isTutorExperimentEnabledForUser({ email: 'vip@gmail.com', role: 'VIP' }, 'any-course'), false);
  assert.equal(isTutorExperimentEnabledForUser(null, AVERSON_TUTOR_COURSE_ID), false);
});

test('validateTutorFeedbackInput enforces reason below 5 and flags critical below 2', () => {
  const five = validateTutorFeedbackInput(5, '');
  assert.equal(five.valid, true);
  assert.equal(five.needsReason, false);
  assert.equal(five.isCritical, false);

  const fourNoReason = validateTutorFeedbackInput(4, '');
  assert.equal(fourNoReason.valid, false);
  assert.equal(fourNoReason.needsReason, true);

  const fourWithReason = validateTutorFeedbackInput(4, 'Faltó un ejemplo adicional');
  assert.equal(fourWithReason.valid, true);
  assert.equal(fourWithReason.isCritical, false);

  const oneNoReason = validateTutorFeedbackInput(1, ' ');
  assert.equal(oneNoReason.valid, false);
  assert.equal(oneNoReason.isCritical, true);

  const oneWithReason = validateTutorFeedbackInput(1, 'No entendí la explicación técnica');
  assert.equal(oneWithReason.valid, true);
  assert.equal(oneWithReason.isCritical, true);

  const invalid = validateTutorFeedbackInput(6, 'ok');
  assert.equal(invalid.valid, false);
});

test('generateVideoTutorReply calls OpenAI first with student notes and supports recovery mode', async () => {
  const capturedBodies: string[] = [];
  const fakeFetch = (async (_url: any, init: any) => {
    capturedBodies.push(String(init?.body || ''));
    return {
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                reply: 'Excelente duda. Vamos a reforzar la idea principal con un ejemplo directo.',
                examples: [{ title: 'Ejemplo UNMSM', body: 'Lee el primer y último párrafo para detectar la tesis.' }],
                practiceQuestions: ['¿Cuál es el tema central del ejemplo?'],
                notesInsights: 'Se consideró tu nota del minuto [02:15].',
                followUpTip: 'Puntúa del 1 al 5 qué tanto te ayudó.',
              }),
            },
          },
        ],
      }),
    } as Response;
  }) as typeof fetch;

  const candidates = [
    { provider: 'deepseek' as const, apiKey: 'ds-key', baseUrl: 'https://api.deepseek.com', model: 'deepseek-chat' },
    { provider: 'openai' as const, apiKey: 'oa-key', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  ];

  const reply = await generateVideoTutorReply({
    courseTitle: 'Medicina Veterinaria',
    moduleTitle: 'Fase 1',
    videoTitle: '1.2 Comprensión Lectora',
    videoGuide: 'Tema central vs idea principal.',
    studentName: 'Averson',
    notes: [{ content: 'Confundo tema con idea principal', timestampSeconds: 135 }],
    history: [],
    userMessage: 'Hazme preguntas sobre el video',
    mode: 'quiz_me',
    candidatesOverride: candidates,
    fetchImpl: fakeFetch,
  });

  assert.equal(reply.provider, 'openai');
  assert.equal(reply.usedFallback, false);
  assert.equal(reply.examples.length, 1);
  assert.equal(reply.practiceQuestions.length, 1);
  assert.ok(capturedBodies[0].includes('Confundo tema con idea principal'));
  assert.ok(capturedBodies[0].includes('[02:15]'));

  const recovery = await generateVideoTutorReply({
    courseTitle: 'Medicina Veterinaria',
    moduleTitle: 'Fase 1',
    videoTitle: '1.2 Comprensión Lectora',
    videoGuide: 'Tema central vs idea principal.',
    studentName: 'Averson',
    notes: [{ content: 'Confundo tema con idea principal', timestampSeconds: 135 }],
    history: [{ role: 'tutor', text: 'Explicación anterior compleja' }],
    userMessage: 'Calificó con 1/5',
    mode: 'recovery',
    lowRatingReason: 'Usaste palabras muy técnicas',
    candidatesOverride: candidates,
    fetchImpl: fakeFetch,
  });

  assert.equal(recovery.provider, 'openai');
  assert.ok(capturedBodies[1].includes('Usaste palabras muy técnicas'));
  assert.ok(capturedBodies[1].includes('MODO RECUPERACIÓN CRÍTICA'));
});
