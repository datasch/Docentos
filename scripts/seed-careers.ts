/**
 * Seed idempotente de carreras / rutas de aprendizaje de Giantucchi.
 * Vincula las vacantes reales de nextgen.giantucchi.com (talent_human.vacancies),
 * los departamentos/roles de sb.giantucchi.com (public.profiles / v_rrhh_personal)
 * y los cursos publicados existentes en DocentOS (búsqueda por título normalizado).
 *
 * Uso: npx tsx scripts/seed-careers.ts
 */
import 'dotenv/config';
import { prisma } from '../server/prisma.js';
import { normalizeMatchText } from '../server/giantucchiSync.js';

interface SeedStage {
  order: number;
  title: string;
  description: string;
  stageType: 'ONBOARDING' | 'FORMATION' | 'INTERNAL_PRACTICE' | 'COLLABORATION' | 'CERTIFICATION';
  estimatedWeeks: number;
  courseHints: Array<{ match: string; required?: boolean; note?: string }>;
  activities: Array<{
    title: string;
    description: string;
    deliverable: string;
    activityType: 'INTERNAL_TASK' | 'SHADOWING' | 'PROJECT' | 'ASSESSMENT' | 'MENTORSHIP_CHECKIN';
    externalRef?: string;
    required?: boolean;
  }>;
}

interface SeedCareer {
  slug: string;
  title: string;
  description: string;
  area: string;
  entryRole: string;
  targetOutcome: string;
  sbVacancyIds: string[];
  sbDepartments: string[];
  sbJobTitleKeywords: string[];
  estimatedWeeks: number;
  order: number;
  stages: SeedStage[];
}

export const GIANTUCCHI_CAREERS: SeedCareer[] = [
  {
    slug: 'mentee-talento-humano',
    title: 'Mentee de Talento Humano → Colaborador Giantucchi',
    description:
      'Ruta exacta para quienes ingresan al programa Mentee en Talento Humano (convenios Cibertec, UPN, UPC o postulación vía nextgen.giantucchi.com). Combina cultura interna, People Analytics, gestión de proyectos y automatización para colaborar directamente con el equipo de Giantucchi.',
    area: 'Talento Humano',
    entryRole: 'MENTEE',
    targetOutcome: 'Colaborador Giantucchi · Analista de Talento Humano & People Analytics',
    sbVacancyIds: ['vac_1789162895449_du0p'],
    sbDepartments: ['TALENTO HUMANO', 'Human Resources & People Analytics'],
    sbJobTitleKeywords: ['talento humano', 'rrhh', 'recursos humanos', 'people analytics'],
    estimatedWeeks: 12,
    order: 1,
    stages: [
      {
        order: 1,
        title: 'Onboarding y Cultura Giantucchi',
        description: 'Conoce la estructura del ecosistema, normas internas, herramientas de asistencia y objetivos de mentoría.',
        stageType: 'ONBOARDING',
        estimatedWeeks: 2,
        courseHints: [
          { match: 'mindfulness', required: false, note: 'Recomendado para hábitos de trabajo remoto y foco.' },
        ],
        activities: [
          {
            title: 'Firmar RIT, políticas de datos y activar accesos SSO',
            description: 'Completa tu alta en el portal interno, registra asistencia y verifica acceso a DocentOS.',
            deliverable: 'Consentimiento firmado en sb.giantucchi.com y primera asistencia registrada.',
            activityType: 'INTERNAL_TASK',
            externalRef: 'Programa Formativo Mentee 2026 (Convenios Cibertec, UPN, UPC)',
          },
          {
            title: 'Sesión de bienvenida con Jefe de Talento Humano y mentor asignado',
            description: 'Alineación de expectativas, entregables semanales y mapa de áreas de Giantucchi.',
            deliverable: 'Minuta breve con metas de las próximas 4 semanas.',
            activityType: 'MENTORSHIP_CHECKIN',
          },
        ],
      },
      {
        order: 2,
        title: 'Formación Base en People Analytics y PMO',
        description: 'Domina analítica de personas, seguimiento de cohortes y organización de proyectos internos.',
        stageType: 'FORMATION',
        estimatedWeeks: 4,
        courseHints: [
          { match: 'people analytics', required: true, note: 'Curso troncal de Talento Humano.' },
          { match: 'curso de pmo', required: true, note: 'Base para planificar hitos y seguimiento de mentees.' },
          { match: 'power bi', required: false, note: 'Opcional para dashboards de rotación y asistencia.' },
        ],
        activities: [
          {
            title: 'Mapeo de indicadores de mentoría y asistencia',
            description: 'Construye una ficha con métricas clave (retención, entregas a tiempo, asistencia, NPS).',
            deliverable: 'Documento o tablero con al menos 5 KPIs de Talento Humano.',
            activityType: 'INTERNAL_TASK',
          },
          {
            title: 'Shadowing de entrevistas en nextgen.giantucchi.com',
            description: 'Revisa al menos 3 postulaciones y sus reportes de evaluación para comprender los criterios de selección.',
            deliverable: 'Resumen comparativo con recomendaciones de mejora del proceso.',
            activityType: 'SHADOWING',
          },
        ],
      },
      {
        order: 3,
        title: 'Práctica Interna y Automatización RRHH',
        description: 'Aplica automatización operativa en procesos de onboarding, recordatorios e informes de mentees.',
        stageType: 'INTERNAL_PRACTICE',
        estimatedWeeks: 3,
        courseHints: [
          { match: 'n8n', required: true, note: 'Automatiza recordatorios, altas y reportes de seguimiento.' },
        ],
        activities: [
          {
            title: 'Flujo operativo de seguimiento semanal de mentees',
            description: 'Propón o mejora una rutina automatizada de alertas de asistencia e informes semanales.',
            deliverable: 'Diagrama o flujo funcional validado por el mentor.',
            activityType: 'PROJECT',
            externalRef: 'Practicas en Giantucchi',
          },
          {
            title: 'Auditoría de calidad de perfiles y vacantes',
            description: 'Verifica que las vacantes activas y rutas de formación estén alineadas con los objetivos del trimestre.',
            deliverable: 'Checklist de hallazgos y propuestas priorizadas.',
            activityType: 'INTERNAL_TASK',
          },
        ],
      },
      {
        order: 4,
        title: 'Colaboración Directa y Graduación',
        description: 'Ejecuta un proyecto real de impacto en Talento Humano y aprueba la revisión final de mentoría.',
        stageType: 'CERTIFICATION',
        estimatedWeeks: 3,
        courseHints: [],
        activities: [
          {
            title: 'Proyecto integrador de Talento Humano',
            description: 'Diseña e implementa una mejora medible en onboarding, clima o seguimiento de desempeño.',
            deliverable: 'Presentación ejecutiva + evidencia en repositorio/tablero interno.',
            activityType: 'PROJECT',
          },
          {
            title: 'Evaluación final de paso a colaborador Giantucchi',
            description: 'Revisión con mentoría y Dirección sobre cumplimiento de hitos y autonomía operativa.',
            deliverable: 'Acta de evaluación y propuesta de rol objetivo.',
            activityType: 'ASSESSMENT',
          },
        ],
      },
    ],
  },
  {
    slug: 'mentee-arquitectura-datos',
    title: 'Mentee en Arquitectura y Ciencia de Datos',
    description:
      'Ruta de formación técnica y práctica interna para mentees de Arquitectura de Datos, BI y Ciencia de Datos que ingresan desde convenios o nextgen.giantucchi.com.',
    area: 'Arquitectura de Datos',
    entryRole: 'MENTEE',
    targetOutcome: 'Colaborador Giantucchi · Analista / Ingeniero Junior de Datos',
    sbVacancyIds: ['vac_1789162955723_ykn7', 'vac_1788984137679_61w9', 'vac_ai_engineer_sr'],
    sbDepartments: ['DATOS', 'Data Science, Analytics & AI'],
    sbJobTitleKeywords: ['arquitectura de datos', 'cientifico de datos', 'data', 'bi'],
    estimatedWeeks: 14,
    order: 2,
    stages: [
      {
        order: 1,
        title: 'Onboarding de Datos y Gobierno',
        description: 'Alineación sobre fuentes internas (PostgreSQL, Supabase, analítica) y buenas prácticas de seguridad.',
        stageType: 'ONBOARDING',
        estimatedWeeks: 2,
        courseHints: [],
        activities: [
          {
            title: 'Accesos SSO y lectura del diccionario de datos',
            description: 'Configura tu entorno y revisa el modelo de entidades de Giantucchi.',
            deliverable: 'Diagrama ER resumido de un dominio interno.',
            activityType: 'INTERNAL_TASK',
          },
        ],
      },
      {
        order: 2,
        title: 'SQL, BI y Observabilidad',
        description: 'Bases sólidas de consultas, modelado dimensional, Power BI y tableros Grafana.',
        stageType: 'FORMATION',
        estimatedWeeks: 6,
        courseHints: [
          { match: 'sql y bases de datos', required: true },
          { match: 'analisis y visualizacion de datos con power bi', required: true },
          { match: 'grafana', required: true },
          { match: 'curso completo de power bi', required: false },
        ],
        activities: [
          {
            title: 'Dashboard de métricas operativas de mentoría',
            description: 'Publica un tablero de prueba con consultas SQL limpias e indicadores accionables.',
            deliverable: 'Enlace o captura + script SQL documentado.',
            activityType: 'PROJECT',
          },
        ],
      },
      {
        order: 3,
        title: 'Python, IA y Colaboración Interna',
        description: 'Automatización ETL, análisis predictivo y entrega de soluciones reales.',
        stageType: 'COLLABORATION',
        estimatedWeeks: 6,
        courseHints: [
          { match: 'python e ia', required: true },
        ],
        activities: [
          {
            title: 'Pipeline de limpieza o reporte automatizado',
            description: 'Contribuye con un script reproducible evaluado por tu mentor técnico.',
            deliverable: 'PR o entregable técnico revisado.',
            activityType: 'PROJECT',
            externalRef: 'Practicas en Giantucchi',
          },
        ],
      },
    ],
  },
  {
    slug: 'mentee-full-stack-ia',
    title: 'Mentee Desarrollador Full Stack & IA',
    description:
      'Camino estructurado para mentees de Desarrollo Full Stack, Ingeniería de Sistemas e Inteligencia Artificial hacia proyectos productivos de Giantucchi.',
    area: 'Tecnología & Desarrollo',
    entryRole: 'MENTEE',
    targetOutcome: 'Colaborador Giantucchi · Desarrollador Full Stack / AI Builder',
    sbVacancyIds: ['vac_fullstack_ssr', 'vac_mentee_ai_academy', 'vac_1796656667899_35xz', 'vac_tech_lead'],
    sbDepartments: ['Technology & Software Engineering', 'Mentee Academy & Talent Incubation'],
    sbJobTitleKeywords: ['full stack', 'desarrollador', 'ingenieria de sistema', 'inteligencia artificial', 'software'],
    estimatedWeeks: 14,
    order: 3,
    stages: [
      {
        order: 1,
        title: 'Onboarding Técnico y Repositorios',
        description: 'Entorno local, estándares de Git, PRs y seguridad de credenciales.',
        stageType: 'ONBOARDING',
        estimatedWeeks: 2,
        courseHints: [],
        activities: [
          {
            title: 'Primer PR de práctica sin secretos en código',
            description: 'Configura entorno y envía una mejora pequeña siguiendo la guía del equipo.',
            deliverable: 'Pull Request revisado por mentor.',
            activityType: 'INTERNAL_TASK',
          },
        ],
      },
      {
        order: 2,
        title: 'Núcleo Técnico: Python/IA, SQL y Automatización',
        description: 'Construye fundamentos de backend, automatizaciones e integración con modelos de IA.',
        stageType: 'FORMATION',
        estimatedWeeks: 6,
        courseHints: [
          { match: 'python e ia', required: true },
          { match: 'sql y bases de datos', required: true },
          { match: 'n8n', required: true },
          { match: 'grafana', required: false },
        ],
        activities: [
          {
            title: 'Microservicio o flujo n8n documentado',
            description: 'Implementa una automatización o endpoint con validaciones y pruebas básicas.',
            deliverable: 'Repositorio o flujo funcional con README.',
            activityType: 'PROJECT',
          },
        ],
      },
      {
        order: 3,
        title: 'Aporte a Producto Real Giantucchi',
        description: 'Participación activa en tareas de DocentOS, Nacionalty, Frygourmett u OtroMapa.',
        stageType: 'COLLABORATION',
        estimatedWeeks: 6,
        courseHints: [],
        activities: [
          {
            title: 'Feature o fix desplegable en producto interno',
            description: 'Resuelve un ticket priorizado con pruebas automatizadas.',
            deliverable: 'PR aprobado y verificación en staging/producción.',
            activityType: 'PROJECT',
          },
        ],
      },
    ],
  },
  {
    slug: 'mentee-ciberseguridad',
    title: 'Mentee en Ciberseguridad & Redes',
    description:
      'Ruta orientada a defensa, OSINT, ethical hacking y observabilidad de seguridad sobre la infraestructura real de Giantucchi.',
    area: 'Ciberseguridad',
    entryRole: 'MENTEE',
    targetOutcome: 'Colaborador Giantucchi · Analista Junior de Ciberseguridad',
    sbVacancyIds: ['vac_1793054208110_dy3z'],
    sbDepartments: ['Cybersecurity & Cloud Infrastructure'],
    sbJobTitleKeywords: ['ciberseguridad', 'seguridad', 'redes', 'osint', 'ethical'],
    estimatedWeeks: 12,
    order: 4,
    stages: [
      {
        order: 1,
        title: 'Fundamentos Defensivos y Ética',
        description: 'Alcance autorizado, manejo responsable de secretos y monitoreo básico.',
        stageType: 'FORMATION',
        estimatedWeeks: 5,
        courseHints: [
          { match: 'ciberseguridad defensiva', required: true },
          { match: 'ethical hacking', required: true },
        ],
        activities: [
          {
            title: 'Checklist de higiene de secretos y dependencias',
            description: 'Aprende a auditar alertas de Dependabot y Secret Scanning en repositorios.',
            deliverable: 'Reporte de hallazgos sobre un repo de práctica.',
            activityType: 'INTERNAL_TASK',
          },
        ],
      },
      {
        order: 2,
        title: 'OSINT, Observabilidad y Remediación',
        description: 'Investigación defensiva, tableros de monitoreo y acompañamiento de remediaciones.',
        stageType: 'INTERNAL_PRACTICE',
        estimatedWeeks: 7,
        courseHints: [
          { match: 'osint', required: true },
          { match: 'grafana', required: false },
        ],
        activities: [
          {
            title: 'Auditoría guiada y plan de mitigación',
            description: 'Propón mejoras concretas priorizadas por riesgo junto a tu mentor.',
            deliverable: 'Informe ejecutivo con severidades y acciones.',
            activityType: 'ASSESSMENT',
          },
        ],
      },
    ],
  },
  {
    slug: 'mentee-marketing-operaciones',
    title: 'Mentee en Marketing, Growth y Operaciones',
    description:
      'Ruta para mentees de Marketing Digital, Community Management, Administración y área comercial.',
    area: 'Marketing & Operaciones',
    entryRole: 'MENTEE',
    targetOutcome: 'Colaborador Giantucchi · Growth / Operaciones Digitales',
    sbVacancyIds: ['vac_marketing_intern', 'vac_1789763590340_1ji2', 'vac_1789763711691_2kj7'],
    sbDepartments: ['MARKETING', 'COMERCIAL', 'OPERACIONES', 'ADMINISTRACIÓN', 'Marketing, Growth & Communications', 'Sales, Business Development & Operations'],
    sbJobTitleKeywords: ['marketing', 'community', 'growth', 'administracion', 'comercial', 'operaciones'],
    estimatedWeeks: 10,
    order: 5,
    stages: [
      {
        order: 1,
        title: 'Base Operativa y Comunidad',
        description: 'Calendario editorial, gestión de campañas y coordinación PMO.',
        stageType: 'FORMATION',
        estimatedWeeks: 5,
        courseHints: [
          { match: 'community manager', required: true },
          { match: 'curso de pmo', required: true },
        ],
        activities: [
          {
            title: 'Calendario de contenidos o plan operativo mensual',
            description: 'Estructura una propuesta real alineada a objetivos del trimestre.',
            deliverable: 'Plan editable revisado por el líder de área.',
            activityType: 'INTERNAL_TASK',
          },
        ],
      },
      {
        order: 2,
        title: 'Automatización y Métricas de Crecimiento',
        description: 'Automatiza tareas repetitivas y mide resultados con tableros claros.',
        stageType: 'COLLABORATION',
        estimatedWeeks: 5,
        courseHints: [
          { match: 'n8n', required: true },
          { match: 'power bi', required: false },
        ],
        activities: [
          {
            title: 'Reporte semanal de campañas o embudo',
            description: 'Entrega un tablero o resumen ejecutivo con aprendizajes accionables.',
            deliverable: 'Presentación de resultados con métricas reales.',
            activityType: 'PROJECT',
          },
        ],
      },
    ],
  },
];

async function seedCareers() {
  const courses = await prisma.course.findMany({
    select: { id: true, title: true },
  });

  const findCourse = (hint: string) => {
    const hn = normalizeMatchText(hint);
    return courses.find((c) => normalizeMatchText(c.title).includes(hn)) || null;
  };

  for (const data of GIANTUCCHI_CAREERS) {
    const career = await prisma.careerPath.upsert({
      where: { slug: data.slug },
      create: {
        slug: data.slug,
        title: data.title,
        description: data.description,
        area: data.area,
        entryRole: data.entryRole,
        targetOutcome: data.targetOutcome,
        sbVacancyIds: data.sbVacancyIds,
        sbDepartments: data.sbDepartments,
        sbJobTitleKeywords: data.sbJobTitleKeywords,
        estimatedWeeks: data.estimatedWeeks,
        published: true,
        order: data.order,
      },
      update: {
        title: data.title,
        description: data.description,
        area: data.area,
        entryRole: data.entryRole,
        targetOutcome: data.targetOutcome,
        sbVacancyIds: data.sbVacancyIds,
        sbDepartments: data.sbDepartments,
        sbJobTitleKeywords: data.sbJobTitleKeywords,
        estimatedWeeks: data.estimatedWeeks,
        order: data.order,
      },
    });

    for (const s of data.stages) {
      const existingStage = await prisma.careerStage.findFirst({
        where: { careerPathId: career.id, order: s.order },
      });
      const stage = existingStage
        ? await prisma.careerStage.update({
            where: { id: existingStage.id },
            data: {
              title: s.title,
              description: s.description,
              stageType: s.stageType,
              estimatedWeeks: s.estimatedWeeks,
            },
          })
        : await prisma.careerStage.create({
            data: {
              careerPathId: career.id,
              order: s.order,
              title: s.title,
              description: s.description,
              stageType: s.stageType,
              estimatedWeeks: s.estimatedWeeks,
            },
          });

      let cOrder = 1;
      for (const ch of s.courseHints) {
        const matched = findCourse(ch.match);
        if (!matched) continue;
        await prisma.careerStageCourse.upsert({
          where: { stageId_courseId: { stageId: stage.id, courseId: matched.id } },
          create: {
            stageId: stage.id,
            courseId: matched.id,
            order: cOrder,
            required: ch.required ?? true,
            note: ch.note ?? null,
          },
          update: {
            order: cOrder,
            required: ch.required ?? true,
            note: ch.note ?? null,
          },
        });
        cOrder += 1;
      }

      let aOrder = 1;
      for (const act of s.activities) {
        const existingAct = await prisma.careerActivity.findFirst({
          where: { stageId: stage.id, title: act.title },
        });
        if (!existingAct) {
          await prisma.careerActivity.create({
            data: {
              stageId: stage.id,
              order: aOrder,
              title: act.title,
              description: act.description,
              deliverable: act.deliverable,
              activityType: act.activityType,
              externalRef: act.externalRef ?? null,
              required: act.required ?? true,
            },
          });
        }
        aOrder += 1;
      }
    }
    console.log(`Seeded career path: ${career.slug} (${career.title})`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedCareers()
    .catch((err) => {
      console.error('Error seeding careers:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
