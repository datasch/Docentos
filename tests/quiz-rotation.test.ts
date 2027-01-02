import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ROTATING_QUIZ_SIZE,
  parseStoredAttemptPayload,
  selectRotatingQuizQuestions,
  serializeAttemptPayload,
} from '../src/lib/quizRotation.ts';
import { AVERSON_QUIZZES_BY_PHASE, AVERSON_YOUTUBE_VIDEOS } from '../server/aversonVeterinariaContent.ts';

test('selectRotatingQuizQuestions returns full bank when bank.length <= size', () => {
  const bank = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'e' }];
  const picked = selectRotatingQuizQuestions(bank, 0, 'u1:m1', DEFAULT_ROTATING_QUIZ_SIZE);
  assert.deepEqual(picked.map((q) => q.id), ['a', 'b', 'c', 'd', 'e']);
});

test('selectRotatingQuizQuestions serves non-overlapping chunks across retry cycles', () => {
  const bank = Array.from({ length: 15 }, (_, i) => ({ id: `q${i + 1}` }));
  const c0 = selectRotatingQuizQuestions(bank, 0, 'averson:phase1', 5).map((q) => q.id);
  const c1 = selectRotatingQuizQuestions(bank, 1, 'averson:phase1', 5).map((q) => q.id);
  const c2 = selectRotatingQuizQuestions(bank, 2, 'averson:phase1', 5).map((q) => q.id);

  assert.equal(c0.length, 5);
  assert.equal(c1.length, 5);
  assert.equal(c2.length, 5);
  assert.equal(new Set([...c0, ...c1, ...c2]).size, 15);
  assert.deepEqual(selectRotatingQuizQuestions(bank, 3, 'averson:phase1', 5).map((q) => q.id), c0);
});

test('serializeAttemptPayload and parseStoredAttemptPayload support legacy and rotated formats', () => {
  const legacy = parseStoredAttemptPayload(JSON.stringify({ 0: 1, 1: 2 }));
  assert.deepEqual(legacy.answers, { 0: 1, 1: 2 });
  assert.equal(legacy.questionIds, null);

  const rotatedRaw = serializeAttemptPayload({ 0: 3, 1: 0 }, ['q6', 'q7']);
  const rotated = parseStoredAttemptPayload(rotatedRaw);
  assert.deepEqual(rotated.answers, { 0: 3, 1: 0 });
  assert.deepEqual(rotated.questionIds, ['q6', 'q7']);
});

test('Veterinaria course has 15 unique valid questions per phase (90 total) and AV1/VP9 videos', () => {
  assert.equal(AVERSON_YOUTUBE_VIDEOS['vet-phase-1-lesson-2'].videoId, 'UmGa5EVHrr4');
  const blockedH264Only = new Set([
    'JUcl3Wah9Jo',
    '2tHAApKqumc',
    'Q_AU0o_D4Ug',
    '8BvKQPoZs5M',
    'TevQMMRbtZs',
    '-CZoMtVHa8w',
    'Y0MKNAAAv9M',
  ]);
  for (const [key, entry] of Object.entries(AVERSON_YOUTUBE_VIDEOS)) {
    assert.ok(!blockedH264Only.has(entry.videoId), `lesson ${key} must not use H.264-only video ${entry.videoId}`);
  }

  const seenIds = new Set<string>();
  let total = 0;
  for (let phase = 1; phase <= 6; phase += 1) {
    const qs = AVERSON_QUIZZES_BY_PHASE[phase];
    assert.equal(qs.length, 15, `phase ${phase} should have 15 questions`);
    for (const q of qs) {
      assert.ok(!seenIds.has(q.id), `duplicate question id ${q.id}`);
      seenIds.add(q.id);
      assert.equal(q.options.length, 4);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
      assert.ok(q.topic && q.topic.length > 0);
      assert.ok(typeof q.lessonOrder === 'number' && q.lessonOrder >= 1);
      total += 1;
    }
  }
  assert.equal(total, 90);
});
