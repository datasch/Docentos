/**
 * Definiciones base de Carreras / Rutas de aprendizaje de Giantucchi.
 * Reutilizado tanto por `scripts/seed-careers.ts` como por el botón de carga
 * en 1 clic (`POST /api/admin/careers/seed-defaults`).
 */
import { prisma } from './prisma.js';
import { normalizeMatchText } from './giantucchiSync.js';

export interface SeedStage {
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

export interface SeedCareer {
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
      'Ruta exacta para quienes ingresan al programa Mentee en Talento Humano (convenios Cibertec, UPN, UPC o postulación vía nextgen.giantucchi.com). Combina cultura interna, People Analytics, gestión de proyectos y automatización para colaborar directamente con Giantucchi.',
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
        description: 'Estructura del ecosistema, normas internas, registro de asistencia y metas de mentoría.',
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
        description: 'Automatización operativa de onboarding, recordatorios e informes de mentees.',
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
        description: 'Ejecuta un proyecto real de impacto en Talento Humano y aprueba la revisión final.',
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
    slug: 'desarrollador-full-stack',
    title: 'Ruta del Desarrollador Full Stack',
    description:
      'Camino completo desde fundamentos web, bases de datos SQL, APIs y automatización hasta contribuir con features y deploys reales en el ecosistema Giantucchi.',
    area: 'Desarrollo Full Stack',
    entryRole: 'MENTEE',
    targetOutcome: 'Colaborador Giantucchi · Desarrollador Full Stack (React / Node / PostgreSQL)',
    sbVacancyIds: ['vac_fullstack_ssr', 'vac_1796656667899_35xz', 'vac_tech_lead'],
    sbDepartments: ['Technology & Software Engineering'],
    sbJobTitleKeywords: ['full stack', 'desarrollador', 'frontend', 'backend', 'ingenieria de sistema', 'software'],
    estimatedWeeks: 16,
    order: 2,
    stages: [
      {
        order: 1,
        title: 'Onboarding Técnico y Estándares Git',
        description: 'Configuración de entorno local, flujo de branches/PRs, convenciones y seguridad de secretos.',
        stageType: 'ONBOARDING',
        estimatedWeeks: 2,
        courseHints: [
          { match: 'curso de pmo', required: false, note: 'Útil para estimar tareas y trabajar por hitos.' },
        ],
        activities: [
          {
            title: 'Primer PR de práctica sin secretos en código',
            description: 'Configura el entorno local y envía una mejora pequeña con validaciones.',
            deliverable: 'Pull Request revisado por tu mentor técnico.',
            activityType: 'INTERNAL_TASK',
          },
          {
            title: 'Revisión de arquitectura de DocentOS y flujo CI/CD',
            description: 'Recorre backend Express/Prisma, frontend React y pruebas automatizadas.',
            deliverable: 'Resumen de 1 página sobre los módulos principales.',
            activityType: 'MENTORSHIP_CHECKIN',
          },
        ],
      },
      {
        order: 2,
        title: 'Bases de Datos SQL y Backend Robusto',
        description: 'Modelado relacional, consultas eficientes, migraciones y diseño de APIs REST seguras.',
        stageType: 'FORMATION',
        estimatedWeeks: 5,
        courseHints: [
          { match: 'sql y bases de datos', required: true, note: 'Base indispensable para PostgreSQL y Prisma.' },
          { match: 'python e ia', required: true, note: 'Automatización, scripting y servicios complementarios.' },
        ],
        activities: [
          {
            title: 'Construir un CRUD con validación Zod y pruebas',
            description: 'Implementa un endpoint con control de acceso por rol y manejo de errores.',
            deliverable: 'Código en rama + tests en verde.',
            activityType: 'PROJECT',
          },
        ],
      },
      {
        order: 3,
        title: 'Automatización, Integraciones y Observabilidad',
        description: 'Orquestación de flujos con N8N, monitoreo con Grafana y seguridad básica.',
        stageType: 'INTERNAL_PRACTICE',
        estimatedWeeks: 4,
        courseHints: [
          { match: 'n8n', required: true, note: 'Integra webhooks, notificaciones y tareas automáticas.' },
          { match: 'grafana', required: true, note: 'Lectura de métricas, logs y alertas de servicio.' },
          { match: 'ciberseguridad defensiva', required: false, note: 'Recomendado para OWASP y hardening.' },
        ],
        activities: [
          {
            title: 'Integración webhook o flujo N8N con alertas',
            description: 'Conecta un evento de aplicación con un flujo verificable y trazable.',
            deliverable: 'Flujo documentado + evidencia de prueba.',
            activityType: 'PROJECT',
            externalRef: 'Practicas en Giantucchi',
          },
        ],
      },
      {
        order: 4,
        title: 'Aporte Productivo y Certificación Interna',
        description: 'Entrega de tickets reales en productos Giantucchi (DocentOS, Nacionalty, Frygourmett, OtroMapa).',
        stageType: 'COLLABORATION',
        estimatedWeeks: 5,
        courseHints: [],
        activities: [
          {
            title: 'Feature o fix real desplegado en staging/producción',
            description: 'Resuelve un requerimiento priorizado con CI en verde y documentación clara.',
            deliverable: 'PR fusionado + verificación post-despliegue.',
            activityType: 'PROJECT',
          },
          {
            title: 'Revisión técnica final con mentoría',
            description: 'Evaluación de calidad de código, autonomía y comunicación.',
            deliverable: 'Acta de validación técnica.',
            activityType: 'ASSESSMENT',
          },
        ],
      },
    ],
  },
  {
    slug: 'arquitectura-de-datos',
    title: 'Ruta de Arquitectura de Datos',
    description:
      'Ruta especializada en modelado relacional y analítico, SQL avanzado, gobierno de datos, pipelines ETL, observabilidad y visualización ejecutiva BI.',
    area: 'Arquitectura de Datos',
    entryRole: 'MENTEE',
    targetOutcome: 'Colaborador Giantucchi · Arquitecto / Ingeniero Junior de Datos',
    sbVacancyIds: ['vac_1789162955723_ykn7'],
    sbDepartments: ['DATOS'],
    sbJobTitleKeywords: ['arquitectura de datos', 'data engineer', 'etl', 'modelado', 'bases de datos', 'bi'],
    estimatedWeeks: 14,
    order: 3,
    stages: [
      {
        order: 1,
        title: 'Gobierno, Seguridad y Diccionario de Datos',
        description: 'Comprende las fuentes de verdad de Giantucchi (PostgreSQL, Supabase, RLS y segregación de PII).',
        stageType: 'ONBOARDING',
        estimatedWeeks: 2,
        courseHints: [],
        activities: [
          {
            title: 'Mapa de entidades y linaje de un dominio interno',
            description: 'Documenta tablas clave, llaves foráneas y reglas de acceso sin exponer secretos.',
            deliverable: 'Diagrama ER + ficha de gobierno de datos.',
            activityType: 'INTERNAL_TASK',
          },
        ],
      },
      {
        order: 2,
        title: 'SQL Avanzado y Modelado Dimensional',
        description: 'Diseño normalizado, vistas analíticas, índices y optimización de consultas.',
        stageType: 'FORMATION',
        estimatedWeeks: 5,
        courseHints: [
          { match: 'sql y bases de datos', required: true, note: 'Curso troncal de arquitectura y modelado.' },
          { match: 'analisis y visualizacion de datos con power bi', required: true, note: 'Modelo estrella y DAX.' },
        ],
        activities: [
          {
            title: 'Diseño de vistas SQL para indicadores operativos',
            description: 'Crea consultas reproducibles e indexadas para métricas de mentoría o negocio.',
            deliverable: 'Script SQL comentado + plan de consulta.',
            activityType: 'PROJECT',
          },
        ],
      },
      {
        order: 3,
        title: 'BI, Observabilidad y Automatización de Pipelines',
        description: 'Dashboards en Power BI y Grafana, además de orquestación con N8N.',
        stageType: 'INTERNAL_PRACTICE',
        estimatedWeeks: 4,
        courseHints: [
          { match: 'curso completo de power bi', required: true, note: 'Publicación y storytelling ejecutivo.' },
          { match: 'grafana', required: true, note: 'Monitoreo continuo de frescura y salud de datos.' },
          { match: 'n8n', required: false, note: 'Automatización de ingestas y alertas.' },
        ],
        activities: [
          {
            title: 'Tablero ejecutivo conectado a métricas reales',
            description: 'Publica un reporte claro con definiciones de KPIs y validación de calidad.',
            deliverable: 'Tablero + guía de interpretación.',
            activityType: 'PROJECT',
            externalRef: 'Practicas en Giantucchi',
          },
        ],
      },
      {
        order: 4,
        title: 'Validación de Arquitectura y Colaboración',
        description: 'Revisión de extremo a extremo de un pipeline o modelo de datos productivo.',
        stageType: 'CERTIFICATION',
        estimatedWeeks: 3,
        courseHints: [],
        activities: [
          {
            title: 'Propuesta y defensa de arquitectura de datos',
            description: 'Presenta tu diseño, trade-offs de costos/rendimiento y estrategia de respaldo.',
            deliverable: 'RFC técnico aprobado por mentoría.',
            activityType: 'ASSESSMENT',
          },
        ],
      },
    ],
  },
  {
    slug: 'ingenieria-ciencia-datos-ia',
    title: 'Ruta de Ingeniería de Ciencia de Datos e IA',
    description:
      'Desde Python, SQL y analítica exploratoria hasta pipelines de Machine Learning, agentes IA y evaluación en producción dentro de Giantucchi.',
    area: 'Ciencia de Datos e IA',
    entryRole: 'MENTEE',
    targetOutcome: 'Colaborador Giantucchi · Científico de Datos / Ingeniero de IA Junior',
    sbVacancyIds: ['vac_1788984137679_61w9', 'vac_mentee_ai_academy', 'vac_ai_engineer_sr'],
    sbDepartments: ['Data Science, Analytics & AI', 'Mentee Academy & Talent Incubation'],
    sbJobTitleKeywords: ['cientifico de datos', 'ciencia de datos', 'inteligencia artificial', 'machine learning', 'ai engineer', 'ia'],
    estimatedWeeks: 16,
    order: 4,
    stages: [
      {
        order: 1,
        title: 'Fundamentos de Python, Datos y Problema de Negocio',
        description: 'Alineación de hipótesis, calidad de datos y métricas de éxito antes de modelar.',
        stageType: 'ONBOARDING',
        estimatedWeeks: 2,
        courseHints: [],
        activities: [
          {
            title: 'Definición de caso de uso de datos/IA en Giantucchi',
            description: 'Redacta problema, fuentes de datos, métrica objetivo y criterios de privacidad.',
            deliverable: 'Ficha técnica de 1 página validada por mentor.',
            activityType: 'MENTORSHIP_CHECKIN',
          },
        ],
      },
      {
        order: 2,
        title: 'Programación en Python, SQL e IA Aplicada',
        description: 'Manipulación de datasets, estadística práctica, consultas SQL y flujos con LLMs.',
        stageType: 'FORMATION',
        estimatedWeeks: 6,
        courseHints: [
          { match: 'python e ia', required: true, note: 'Curso base de Ciencia de Datos e IA.' },
          { match: 'sql y bases de datos', required: true, note: 'Extracción y limpieza desde fuentes relacionales.' },
          { match: 'people analytics', required: false, note: 'Caso práctico aplicado a analítica de talento.' },
        ],
        activities: [
          {
            title: 'Notebook reproducible de EDA y baseline',
            description: 'Realiza análisis exploratorio, limpieza y modelo base documentado.',
            deliverable: 'Notebook/script reproducible con hallazgos.',
            activityType: 'PROJECT',
          },
        ],
      },
      {
        order: 3,
        title: 'Automatización, Agentes IA y Visualización',
        description: 'Orquestación de agentes/flujos con N8N, monitoreo en Grafana y comunicación en Power BI.',
        stageType: 'INTERNAL_PRACTICE',
        estimatedWeeks: 4,
        courseHints: [
          { match: 'n8n', required: true, note: 'Integración operativa de modelos y agentes.' },
          { match: 'analisis y visualizacion de datos con power bi', required: true, note: 'Presentación de resultados a negocio.' },
          { match: 'grafana', required: false, note: 'Seguimiento de latencia y drift en producción.' },
        ],
        activities: [
          {
            title: 'Prototipo de flujo IA con evaluación medible',
            description: 'Implementa un caso de uso (clasificación, resumen o scoring) con métricas de precisión y costo.',
            deliverable: 'Demo funcional + reporte de evaluación.',
            activityType: 'PROJECT',
          },
        ],
      },
      {
        order: 4,
        title: 'Proyecto Capstone de Ciencia de Datos e IA',
        description: 'Despliegue guiado y revisión de impacto real para pasar a colaborador.',
        stageType: 'CERTIFICATION',
        estimatedWeeks: 4,
        courseHints: [],
        activities: [
          {
            title: 'Entrega y defensa del Capstone IA',
            description: 'Demuestra reproducibilidad, límites del modelo, seguridad de datos y plan de monitoreo.',
            deliverable: 'Presentación ejecutiva + artefacto reproducible.',
            activityType: 'ASSESSMENT',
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
    order: 5,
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
            description: 'Audita alertas de Dependabot y Secret Scanning en repositorios.',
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
    sbDepartments: [
      'MARKETING',
      'COMERCIAL',
      'OPERACIONES',
      'ADMINISTRACIÓN',
      'Marketing, Growth & Communications',
      'Sales, Business Development & Operations',
    ],
    sbJobTitleKeywords: ['marketing', 'community', 'growth', 'administracion', 'comercial', 'operaciones'],
    estimatedWeeks: 10,
    order: 6,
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

export async function seedDefaultCareers() {
  const courses = await prisma.course.findMany({
    where: { published: true },
    select: { id: true, title: true },
  });

  const findCourse = (hint: string) => {
    const hn = normalizeMatchText(hint);
    return courses.find((c) => normalizeMatchText(c.title).includes(hn)) || null;
  };

  const results: Array<{ slug: string; title: string; coursesLinked: number; stages: number }> = [];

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

    let coursesLinked = 0;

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
        coursesLinked += 1;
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

    results.push({ slug: career.slug, title: career.title, coursesLinked, stages: data.stages.length });
  }

  return results;
}
