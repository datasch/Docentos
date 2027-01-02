import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCareerMockExam, gradeCareerMockExam } from '../src/lib/careerMockExam.ts';
import { computeCareerPacingAndRisk, isValidIsoDateOnly } from '../src/lib/careerPacing.ts';

test('buildCareerMockExam balances questions across modules and never exposes answer keys', () => {
  const pools = [1, 2, 3].map((mod) => ({
    moduleId: `m${mod}`,
    moduleTitle: `Fase ${mod}`,
    questions: Array.from({ length: 10 }, (_, idx) => ({
      id: `m${mod}-q${idx + 1}`,
      text: `Pregunta ${mod}.${idx + 1}`,
      options: ['A', 'B', 'C', 'D'],
      correctIndex: 1,
      explanation: 'Secret',
      topic: `Tema ${mod}`,
    })),
  }));

  const exam = buildCareerMockExam(pools, 12, 'seed-1');
  assert.equal(exam.questions.length, 12);
  assert.equal(exam.totalPoolSize, 30);
  assert.equal(exam.durationMinutes, 12);
  assert.equal(exam.questions.filter((q) => q.moduleId === 'm1').length, 4);
  assert.equal(exam.questions.filter((q) => q.moduleId === 'm2').length, 4);
  assert.equal(exam.questions.filter((q) => q.moduleId === 'm3').length, 4);
  for (const q of exam.questions) {
    assert.equal('correctIndex' in q, false);
    assert.equal('explanation' in q, false);
  }
});

test('gradeCareerMockExam computes projectedScore2000 and weakModules accurately', () => {
  const selected = [
    { id: 'q1', moduleId: 'm1', moduleTitle: 'Fase 1', text: '1', options: ['a', 'b'], correctIndex: 0 },
    { id: 'q2', moduleId: 'm1', moduleTitle: 'Fase 1', text: '2', options: ['a', 'b'], correctIndex: 1 },
    { id: 'q3', moduleId: 'm2', moduleTitle: 'Fase 2', text: '3', options: ['a', 'b'], correctIndex: 0 },
    { id: 'q4', moduleId: 'm2', moduleTitle: 'Fase 2', text: '4', options: ['a', 'b'], correctIndex: 1 },
  ];
  const result = gradeCareerMockExam(selected, { q1: 0, q2: 1, q3: 1 }, 120);
  assert.equal(result.correctCount, 2);
  assert.equal(result.incorrectCount, 1);
  assert.equal(result.unansweredCount, 1);
  assert.equal(result.scorePercentage, 50);
  assert.equal(result.projectedScore2000, 1000);
  assert.equal(result.readinessLevel, 'REQUIERE_REFUERZO');
  assert.equal(result.weakModules.length, 1);
  assert.equal(result.weakModules[0].moduleId, 'm2');
});

test('computeCareerPacingAndRisk classifies GREEN, YELLOW, and RED signals properly', () => {
  assert.equal(isValidIsoDateOnly('2027-03-15'), true);
  assert.equal(isValidIsoDateOnly('2027-02-30'), false);

  const green = computeCareerPacingAndRisk({
    enrolledAt: '2027-01-01T00:00:00.000Z',
    estimatedWeeks: 12,
    actualProgressPercent: 25,
    customTargetExamDate: '2027-03-26',
    lastActivityAt: '2027-01-10T00:00:00.000Z',
    now: new Date('2027-01-10T12:00:00.000Z'),
  });
  assert.equal(green.riskSignal, 'GREEN');
  assert.equal(green.pacingStatus, 'AHEAD');

  const yellow = computeCareerPacingAndRisk({
    enrolledAt: '2027-01-01T00:00:00.000Z',
    estimatedWeeks: 12,
    actualProgressPercent: 10,
    customTargetExamDate: '2027-03-26',
    lastActivityAt: '2027-01-06T00:00:00.000Z',
    failedModuleCount: 1,
    repeatFailedModules: 0,
    now: new Date('2027-01-10T12:00:00.000Z'),
  });
  assert.equal(yellow.riskSignal, 'YELLOW');

  const red = computeCareerPacingAndRisk({
    enrolledAt: '2027-01-01T00:00:00.000Z',
    estimatedWeeks: 12,
    actualProgressPercent: 5,
    customTargetExamDate: '2027-03-26',
    lastActivityAt: '2027-01-01T00:00:00.000Z',
    repeatFailedModules: 1,
    now: new Date('2027-01-10T12:00:00.000Z'),
  });
  assert.equal(red.riskSignal, 'RED');
  assert.ok(red.riskReasons.length >= 2);
});
