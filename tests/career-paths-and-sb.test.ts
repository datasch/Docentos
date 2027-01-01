import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCombinedCareerPipeline,
  matchCareerPath,
  normalizeMatchText,
  type CareerMatcher,
  type SbSnapshot,
} from '../server/giantucchiSync.js';
import { createCareerPathSchema, updateActivityProgressSchema } from '../server/careerService.js';
import { GIANTUCCHI_CAREERS } from '../scripts/seed-careers.js';

const careers: CareerMatcher[] = GIANTUCCHI_CAREERS.map((c, idx) => ({
  id: `c-${idx + 1}`,
  slug: c.slug,
  title: c.title,
  area: c.area,
  sbVacancyIds: c.sbVacancyIds,
  sbDepartments: c.sbDepartments,
  sbJobTitleKeywords: c.sbJobTitleKeywords,
}));

test('normalizeMatchText removes accents and lowercases', () => {
  assert.equal(normalizeMatchText('Administración & Operaciones'), 'administracion & operaciones');
  assert.equal(normalizeMatchText('Diseño Gráfico'), 'diseno grafico');
});

test('matchCareerPath matches Talento Humano by exact nextgen vacancyId', () => {
  const match = matchCareerPath(careers, {
    vacancyId: 'vac_1789162895449_du0p',
    department: 'Human Resources & People Analytics',
    text: 'Mentee en Talento Humano',
  });
  assert.equal(match?.slug, 'mentee-talento-humano');
});

test('matchCareerPath matches active mentee by department and jobTitle', () => {
  assert.equal(
    matchCareerPath(careers, { department: 'TALENTO HUMANO', text: 'Jefe de Talento Humano' })?.slug,
    'mentee-talento-humano',
  );
  assert.equal(
    matchCareerPath(careers, { department: 'DATOS', text: 'Mentee en Arquitectura de Datos' })?.slug,
    'mentee-arquitectura-datos',
  );
  assert.equal(
    matchCareerPath(careers, { department: 'Operativo', text: 'Mentee ciberseguridad' })?.slug,
    'mentee-ciberseguridad',
  );
});

test('buildCombinedCareerPipeline combines mentees, nextgen applications, and activities', () => {
  const snapshot: SbSnapshot = {
    configured: true,
    fetchedAt: '2027-01-01T15:00:00Z',
    rrhhActiveMenteesCount: 1,
    warnings: [],
    mentees: [
      {
        id: 'p1',
        name: 'Ana Mentee',
        email: 'ana@example.com',
        status: 'active',
        userType: 'mentee',
        department: 'TALENTO HUMANO',
        jobTitle: 'Mentee en Talento Humano',
        currentLevel: 1,
        totalPoints: 100,
        lastActiveAt: null,
      },
      {
        id: 'p2',
        name: 'Inactivo',
        email: 'old@example.com',
        status: 'suspended',
        userType: 'mentee',
        department: 'DATOS',
        jobTitle: 'Mentee en Datos',
        currentLevel: 1,
        totalPoints: 0,
        lastActiveAt: null,
      },
    ],
    activities: [
      {
        id: 'a1',
        tipo: 'actividad',
        proyectoNombre: 'Programa Formativo Mentee 2026 (Convenios Cibertec, UPN, UPC)',
        titulo: 'Onboarding',
        prioridad: 'alta',
        fechaObjetivo: null,
        asignadoEmail: 'ana@example.com',
        asignadoNombre: 'Ana Mentee',
        rolAsignacion: 'colaborador',
        estadoActual: 'en_progreso',
      },
    ],
    vacancies: [
      {
        id: 'vac_1789162895449_du0p',
        title: 'Mentee en Talento Humano',
        department: 'Human Resources & People Analytics',
        status: 'open',
        isMenteeProgram: true,
        openPositions: 2,
        targetRole: 'mentee',
        cargoTitle: 'Mentee TH',
      },
    ],
    applications: [
      {
        id: 'app1',
        candidateId: 'cand1',
        vacancyId: 'vac_1789162895449_du0p',
        vacancyTitle: 'Mentee en Talento Humano',
        department: 'Human Resources & People Analytics',
        isMenteeProgram: true,
        status: 'selected',
        decision: 'selected',
        onboardingStage: 'pending',
        assignedRole: 'mentee',
        verdict: 'Strong Match',
        matchScore: 88,
        createdAt: '2026-12-20T00:00:00Z',
      },
    ],
  };

  const pipeline = buildCombinedCareerPipeline(careers, snapshot);
  assert.equal(pipeline.summary.activeMentees, 1);
  assert.equal(pipeline.summary.totalMenteeProfiles, 2);
  assert.equal(pipeline.summary.totalNextgenApplications, 1);
  assert.equal(pipeline.summary.applicationsByStatus.selected, 1);

  const th = pipeline.careerStats.find((s) => s.slug === 'mentee-talento-humano');
  assert.ok(th);
  assert.equal(th.activeMentees, 1);
  assert.equal(th.applications.total, 1);
  assert.equal(th.applications.selected, 1);
  assert.equal(pipeline.matchedMentees[0].assignedActivities, 1);
});

test('Zod validation enforces slug format and activity progress status', () => {
  assert.equal(
    createCareerPathSchema.safeParse({ slug: 'Invalid Slug!', title: 'Test', area: 'TH' }).success,
    false,
  );
  assert.equal(
    createCareerPathSchema.safeParse({ slug: 'mentee-th', title: 'Mentee TH', area: 'Talento Humano' }).success,
    true,
  );
  assert.equal(updateActivityProgressSchema.safeParse({ status: 'SUBMITTED', evidenceUrl: '' }).success, true);
  assert.equal(updateActivityProgressSchema.safeParse({ status: 'INVALID' }).success, false);
});

test('GIANTUCCHI_CAREERS seed has unique slugs and covers Talento Humano', () => {
  const slugs = new Set(GIANTUCCHI_CAREERS.map((c) => c.slug));
  assert.equal(slugs.size, GIANTUCCHI_CAREERS.length);
  const th = GIANTUCCHI_CAREERS.find((c) => c.slug === 'mentee-talento-humano');
  assert.ok(th);
  assert.ok(th.stages.length >= 4);
  assert.ok(th.sbVacancyIds.includes('vac_1789162895449_du0p'));
});
