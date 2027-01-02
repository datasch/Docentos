/**
 * Curso y ruta estrictamente privados (ocultos del catálogo público) para
 * `aversonjzn@gmail.com` y `averson@giantucchi.com`: compendio completo por
 * fases para el examen de admisión de Medicina Veterinaria en UNMSM (Área C —
 * Ciencias de la Salud) y UNFV (Universidad Nacional Federico Villarreal).
 *
 * Seguridad:
 *  - `published: false`, `openToAllRegistered: false`, `isDemo: false`.
 *  - Solo `aversonjzn@gmail.com`, `averson@giantucchi.com` (vía CourseEnrollment ACTIVE)
 *    y ADMIN pueden verlo.
 *  - Nunca asigna una contraseña hardcodeada; si el usuario no existe aún se crea
 *    con `passwordHash: null` para que active su cuenta vía SSO o restablecimiento.
 */
import { prisma } from './prisma.js';
import {
  AVERSON_LESSON_GUIDES,
  AVERSON_QUIZZES_BY_PHASE,
  AVERSON_YOUTUBE_VIDEOS,
} from './aversonVeterinariaContent.js';

export const AVERSON_EMAIL = 'aversonjzn@gmail.com';
export const AVERSON_ALLOWED_EMAILS = ['aversonjzn@gmail.com', 'averson@giantucchi.com'] as const;
export const AVERSON_COURSE_ID = 'course-averson-veterinaria-unmsm-unfv';
export const AVERSON_CAREER_SLUG = 'averson-medicina-veterinaria-unmsm-unfv';

export function isAversonAllowedEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (AVERSON_ALLOWED_EMAILS as readonly string[]).includes(normalized);
}

interface PrivateLessonSeed {
  title: string;
  duration: string;
  description: string;
  referenceUrl: string;
}

interface PrivatePhaseSeed {
  order: number;
  title: string;
  description: string;
  estimatedWeeks: number;
  stageType: 'ONBOARDING' | 'FORMATION' | 'INTERNAL_PRACTICE' | 'COLLABORATION' | 'CERTIFICATION';
  lessons: PrivateLessonSeed[];
  activities: Array<{
    title: string;
    description: string;
    deliverable: string;
    activityType: 'INTERNAL_TASK' | 'ASSESSMENT' | 'PROJECT';
  }>;
}

export const AVERSON_VETERINARIA_PHASES: PrivatePhaseSeed[] = [
  {
    order: 1,
    title: 'Fase 1: Diagnóstico, Estrategia y Habilidades (Verbal y Lógico-Matemático)',
    description:
      'Línea base con examen diagnóstico y dominio de Habilidad Verbal y Lógico-Matemática (clave en ambos exámenes: UNMSM Área C y UNFV).',
    estimatedWeeks: 3,
    stageType: 'ONBOARDING',
    lessons: [
      {
        title: '1.1 Estructura del examen UNMSM (Área C) vs UNFV (Medicina Veterinaria)',
        duration: '25:00',
        description:
          'Comparativo de puntaje, número de preguntas (100 en 3 h en UNMSM), penalidad/peso por curso, distribución de temas y estrategia de priorización: Biología y Química concentran la mayor ventaja competitiva para Veterinaria.',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
      {
        title: '1.2 Habilidad Verbal: Comprensión Lectora, Jerarquía y Tipo DECO',
        duration: '45:00',
        description:
          'Idea principal, tema central, inferencias, extrapolación, compatibilidad/incompatibilidad, textos continuos, discontinuos y dialécticos (científicos y biomédicos). Lectura de textos cortos en inglés.',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
      {
        title: '1.3 Habilidad Verbal: Léxico, Conectores, Plan de Redacción y Analogías',
        duration: '35:00',
        description:
          'Sinónimos y antónimos contextuales, conectores lógicos, oración eliminada, coherencia y cohesión textual, relaciones analógicas (muy evaluadas en UNFV).',
        referenceUrl: 'https://www.unfv.edu.pe/admision',
      },
      {
        title: '1.4 Habilidad Lógico-Matemática: Orden, Certezas y Razonamiento Inductivo',
        duration: '50:00',
        description:
          'Ordenamiento lineal y circular, tablas de decisiones, verdad y mentira, certezas, máximos y mínimos, parentescos, calendarios, cronometría, conteo de figuras y series.',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
    ],
    activities: [
      {
        title: 'Examen diagnóstico inicial (UNMSM Área C)',
        description: 'Rinde un simulacro cronometrado de diagnóstico para medir tu punto de partida por curso.',
        deliverable: 'Tabla de aciertos por curso y lista de 5 temas prioritarios.',
        activityType: 'ASSESSMENT',
      },
      {
        title: 'Plan semanal de estudio y cuaderno de errores',
        description: 'Define bloques diarios fijos (Biología/Química primero) y plantilla para registrar fallos.',
        deliverable: 'Horario semanal + cuaderno de errores activo.',
        activityType: 'INTERNAL_TASK',
      },
    ],
  },
  {
    order: 2,
    title: 'Fase 2: Matemática Aplicada (Aritmética, Álgebra, Geometría y Trigonometría)',
    description: 'Base cuantitativa indispensable para resolver problemas de Química, Física y Matemática del prospecto.',
    estimatedWeeks: 4,
    stageType: 'FORMATION',
    lessons: [
      {
        title: '2.1 Aritmética: Razones, Proporciones, Porcentajes y Regla de Tres',
        duration: '50:00',
        description:
          'Teoría de conjuntos, numeración, divisibilidad, MCD/MCM, números racionales, magnitudes proporcionales, regla de tres simple/compuesta, porcentajes, mezcla e interés simple (base para diluciones y dosis veterinarias).',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
      {
        title: '2.2 Álgebra: Ecuaciones, Inecuaciones, Funciones y Logaritmos',
        duration: '55:00',
        description:
          'Leyes de exponentes, productos notables, factorización, ecuaciones lineales y cuadráticas, sistemas de ecuaciones, valor absoluto, funciones (dominio/rango/gráficas), exponenciales y logaritmos (esenciales para pH).',
        referenceUrl: 'https://www.unfv.edu.pe/admision',
      },
      {
        title: '2.3 Geometría Plana y del Espacio',
        duration: '45:00',
        description:
          'Ángulos, triángulos, congruencia y semejanza, relaciones métricas, cuadriláteros, polígonos, circunferencia, áreas de regiones planas, prismas, cilindros, conos y esfera.',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
      {
        title: '2.4 Trigonometría Esencial',
        duration: '40:00',
        description:
          'Sistemas de medición angular, razones trigonométricas en triángulo rectángulo, ángulos notables, reducción al primer cuadrante, identidades trigonométricas básicas y resolución de triángulos.',
        referenceUrl: 'https://www.unfv.edu.pe/admision',
      },
    ],
    activities: [
      {
        title: 'Práctica intensiva de 60 problemas de Matemática (tipo admisión)',
        description: 'Resuelve 15 ejercicios cronometrados de cada rama (Aritmética, Álgebra, Geometría, Trigonometría).',
        deliverable: 'Registro de precisión (meta ≥ 70 % en esta fase).',
        activityType: 'ASSESSMENT',
      },
    ],
  },
  {
    order: 3,
    title: 'Fase 3: Biología, Zoología y Anatomía Base (Eje Principal Veterinaria)',
    description:
      'El núcleo de mayor peso y valor vocacional para Medicina Veterinaria en San Marcos y Villarreal.',
    estimatedWeeks: 5,
    stageType: 'FORMATION',
    lessons: [
      {
        title: '3.1 Bioquímica: Agua, Sales, Carbohidratos, Lípidos, Proteínas y Ácidos Nucleicos',
        duration: '60:00',
        description:
          'Propiedades del agua, electrolitos, monosacáridos/polisacáridos, lípidos simples y complejos, aminoácidos y estructura proteica, enzimas, ADN, ARN y ATP.',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
      {
        title: '3.2 Citología, Membrana y Metabolismo Celular',
        duration: '60:00',
        description:
          'Célula procariota vs eucariota, organelas, transporte celular, fotosíntesis (fase luminosa y ciclo de Calvin), glucólisis, ciclo de Krebs, cadena respiratoria y fermentación.',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
      {
        title: '3.3 Ciclo Celular, Genética Mendeliana y Biología Molecular',
        duration: '65:00',
        description:
          'Mitosis, meiosis, gametogénesis, leyes de Mendel, dominancia incompleta, codominancia, herencia ligada al sexo, grupos sanguíneos, replicación, transcripción, traducción y mutaciones.',
        referenceUrl: 'https://www.unfv.edu.pe/admision',
      },
      {
        title: '3.4 Microbiología, Parasitología, Inmunología y Salud Animal',
        duration: '55:00',
        description:
          'Virus (estructura y ciclos), bacterias, protozoarios, hongos, helmintos de interés veterinario, respuesta inmune innata y adaptativa, vacunas y zoonosis.',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
      {
        title: '3.5 Reino Animalia, Anatomía y Fisiología Comparada',
        duration: '65:00',
        description:
          'Taxonomía, evolución (Darwin, neodarwinismo), poríferos a artrópodos, cordados y vertebrados (peces, anfibios, reptiles, aves y mamíferos). Sistemas digestivo, respiratorio, circulatorio, excretor, nervioso y endocrino.',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
      {
        title: '3.6 Ecología, Biodiversidad y Conservación en el Perú',
        duration: '40:00',
        description:
          'Cadenas tróficas, ciclos biogeoquímicos, biomas, ecorregiones del Perú, áreas naturales protegidas, equilibrio ecológico y enfoque Una Salud (One Health).',
        referenceUrl: 'https://www.unfv.edu.pe/admision',
      },
    ],
    activities: [
      {
        title: 'Banco maestro de fichas de Biología y Zoología',
        description: 'Crea cuadros comparativos de organelas, metabolismo, leyes de Mendel y sistemas en vertebrados.',
        deliverable: 'Resumen visual completo + resolución de 80 preguntas de admisión.',
        activityType: 'PROJECT',
      },
      {
        title: 'Evaluación de fase Biología (meta ≥ 80 %)',
        description: 'Simulacro temático exclusivamente de Biología, Anatomía y Ecología.',
        deliverable: 'Puntaje registrado y repaso de errores conceptuales.',
        activityType: 'ASSESSMENT',
      },
    ],
  },
  {
    order: 4,
    title: 'Fase 4: Química General y Orgánica (Bioquímica y Farmacología Base)',
    description: 'Cálculo químico, soluciones y funciones orgánicas imprescindibles para Área C y la carrera.',
    estimatedWeeks: 4,
    stageType: 'INTERNAL_PRACTICE',
    lessons: [
      {
        title: '4.1 Materia, Estructura Atómica y Tabla Periódica',
        duration: '50:00',
        description:
          'Estados y cambios de materia, modelos atómicos, números cuánticos, configuración electrónica, grupos/periodos y propiedades periódicas (radio, electronegatividad, energía de ionización).',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
      {
        title: '4.2 Enlace Químico y Nomenclatura Inorgánica',
        duration: '55:00',
        description:
          'Enlace iónico, covalente y metálico, geometría molecular, polaridad, fuerzas intermoleculares, óxidos, hidróxidos, ácidos, hidruros y sales (IUPAC, Stock y tradicional).',
        referenceUrl: 'https://www.unfv.edu.pe/admision',
      },
      {
        title: '4.3 Reacciones, Estequiometría, Gases y Soluciones (pH)',
        duration: '65:00',
        description:
          'Balanceo (tanteo y redox), mol, reactivo limitante, pureza y rendimiento, ecuación de gases ideales, molaridad/normalidad/diluciones, ácidos-bases, pH, equilibrio químico y cinética.',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
      {
        title: '4.4 Química Orgánica: Carbono y Funciones Orgánicas',
        duration: '60:00',
        description:
          'Hibridación sp3/sp2/sp, hidrocarburos (alcanos, alquenos, alquinos, aromáticos), alcoholes, fenoles, éteres, aldehídos, cetonas, ácidos carboxílicos, ésteres, aminas, amidas e isomería básica.',
        referenceUrl: 'https://www.unfv.edu.pe/admision',
      },
    ],
    activities: [
      {
        title: 'Taller de estequiometría, soluciones y nomenclatura orgánica',
        description: 'Resuelve 50 problemas prácticos mezclando cálculo químico y reconocimiento de grupos funcionales.',
        deliverable: 'Formulario propio + hoja de problemas resueltos.',
        activityType: 'INTERNAL_TASK',
      },
    ],
  },
  {
    order: 5,
    title: 'Fase 5: Física, Lenguaje, Historia, Geografía y Humanidades',
    description: 'Cobertura integral del resto del prospecto oficial para no regalar puntos en el examen.',
    estimatedWeeks: 4,
    stageType: 'INTERNAL_PRACTICE',
    lessons: [
      {
        title: '5.1 Física Mecánica, Hidrostática y Energía',
        duration: '60:00',
        description:
          'Análisis dimensional, vectores, MRU/MRUV, caída libre, movimiento parabólico, leyes de Newton, rozamiento, trabajo, potencia, energía mecánica, presión, principio de Pascal y Arquímedes.',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
      {
        title: '5.2 Física Térmica, Electricidad, Ondas y Óptica',
        duration: '50:00',
        description:
          'Temperatura, calorimetría, leyes de la termodinámica, electrostática, ley de Ohm, circuitos en serie/paralelo, magnetismo básico, ondas y óptica geométrica.',
        referenceUrl: 'https://www.unfv.edu.pe/admision',
      },
      {
        title: '5.3 Lenguaje, Comunicación y Literatura',
        duration: '45:00',
        description:
          'Acentuación, uso de grafías, signos de puntuación, categorías gramaticales, sintaxis de la oración; géneros literarios, literatura universal, española, hispanoamericana y peruana clave.',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
      {
        title: '5.4 Historia del Perú, Historia Universal y Geografía',
        duration: '55:00',
        description:
          'Culturas preincas e incas, Conquista/Virreinato, Independencia y República; Antigüedad, Edad Media, Revolución Industrial y guerras mundiales; relieve, cuencas, vertientes, climas, actividades económicas y geopolítica del Perú.',
        referenceUrl: 'https://www.unfv.edu.pe/admision',
      },
      {
        title: '5.5 Psicología, Filosofía, Economía y Educación Cívica',
        duration: '45:00',
        description:
          'Procesos cognitivos y afectivos, aprendizaje y personalidad; ética, epistemología e historia de la filosofía; oferta/demanda y sistema financiero básico; Constitución, derechos humanos y poderes del Estado.',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
    ],
    activities: [
      {
        title: 'Mapa de líneas de tiempo y formulario de Física',
        description: 'Consolida un resumen de 2 páginas de Física + línea de tiempo de Historia del Perú.',
        deliverable: 'Paquete de repaso rápido para las últimas 2 semanas.',
        activityType: 'INTERNAL_TASK',
      },
    ],
  },
  {
    order: 6,
    title: 'Fase 6: Simulacros Cronometrados UNMSM & UNFV y Cierre Final',
    description: 'Entrenamiento real bajo tiempo, corrección quirúrgica de errores y preparación mental final.',
    estimatedWeeks: 3,
    stageType: 'CERTIFICATION',
    lessons: [
      {
        title: '6.1 Simulacro Integral #1 (formato UNMSM Área C — 100 preguntas / 3 h)',
        duration: '180:00',
        description:
          'Ejecución estricta sin interrupciones, hoja óptica y registro exacto de tiempo por bloque (Habilidades, Biología/Química, Matemática/Física, Letras).',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
      {
        title: '6.2 Simulacro Integral #2 (formato UNFV — Medicina Veterinaria)',
        duration: '150:00',
        description:
          'Simulación enfocada en rapidez y precisión para el formato Villarreal, priorizando Biología, Química, Verbal y Razonamiento Matemático.',
        referenceUrl: 'https://www.unfv.edu.pe/admision',
      },
      {
        title: '6.3 Banco de Repaso Final y Protocolo del Día del Examen',
        duration: '30:00',
        description:
          'Revisión únicamente del cuaderno de errores, descanso 48 h antes, gestión del estrés, documentos obligatorios y estrategia de marcado seguro en el examen.',
        referenceUrl: 'https://admision.unmsm.edu.pe',
      },
    ],
    activities: [
      {
        title: 'Análisis de evolución entre Diagnóstico y Simulacros #1/#2',
        description: 'Compara el puntaje inicial con tus simulacros finales y refuerza solo las brechas restantes.',
        deliverable: 'Informe de cierre con puntaje proyectado para UNMSM y UNFV.',
        activityType: 'ASSESSMENT',
      },
    ],
  },
];

export async function provisionAversonVeterinariaCourse(actorUserId?: string | null) {
  // 1. Buscar o crear ambos usuarios autorizados (sin contraseña hardcodeada)
  const targetUsers: Array<{
    user: { id: string; email: string; role: string };
    createdNewUser: boolean;
  }> = [];
  for (const email of AVERSON_ALLOWED_EMAILS) {
    const existingUser = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true, email: true, role: true },
    });
    const user =
      existingUser ??
      (await prisma.user.create({
        data: {
          email,
          name: 'Averson',
          role: 'EXTERNAL',
          passwordHash: null,
          isActive: true,
        },
        select: { id: true, email: true, role: true },
      }));
    targetUsers.push({ user, createdNewUser: !existingUser });
  }

  // 2. Curso estrictamente oculto/privado (published: false, openToAllRegistered: false)
  const course = await prisma.course.upsert({
    where: { id: AVERSON_COURSE_ID },
    create: {
      id: AVERSON_COURSE_ID,
      title: 'Preparación Medicina Veterinaria — UNMSM & UNFV (Personalizado)',
      description:
        'Compendio privado por fases diseñado exclusivamente para Averson: todos los temas del examen de admisión de la Universidad Nacional Mayor de San Marcos (Área C) y la Universidad Nacional Federico Villarreal para la carrera de Medicina Veterinaria.',
      price: 0,
      currency: 'USD',
      published: false,
      publishedAt: null,
      isDemo: false,
      openToAllRegistered: false,
      sequentialUnlock: true,
      category: 'Preparación Preuniversitaria',
      coverImage: '/logo.avif',
    },
    update: {
      published: false,
      openToAllRegistered: false,
      isDemo: false,
      sequentialUnlock: true,
    },
  });

  // 3. Ruta de carrera privada (published: false) vinculada al curso oculto
  const career = await prisma.careerPath.upsert({
    where: { slug: AVERSON_CAREER_SLUG },
    create: {
      slug: AVERSON_CAREER_SLUG,
      title: 'Ruta Medicina Veterinaria — UNMSM & UNFV (Averson)',
      description:
        'Hoja de ruta privada en 6 fases para preparar e ingresar a Medicina Veterinaria en San Marcos (Área C) o Villarreal.',
      area: 'Ciencias de la Salud · Privado',
      entryRole: 'POSTULANTE',
      targetOutcome: 'Ingreso a Medicina Veterinaria (UNMSM / UNFV)',
      sbVacancyIds: [],
      sbDepartments: [],
      sbJobTitleKeywords: [],
      estimatedWeeks: 23,
      published: false,
      order: 99,
    },
    update: {
      published: false,
    },
  });

  // 4. Matrícula activa de curso y ruta EXCLUSIVA para los correos en AVERSON_ALLOWED_EMAILS
  const enrolledUsers: Array<{
    email: string;
    userId: string;
    createdNewUser: boolean;
    enrollmentId: string;
  }> = [];
  for (const entry of targetUsers) {
    const enrollment = await prisma.courseEnrollment.upsert({
      where: { userId_courseId: { userId: entry.user.id, courseId: course.id } },
      create: {
        userId: entry.user.id,
        courseId: course.id,
        status: 'ACTIVE',
        source: 'ADMIN',
        accessExpiresAt: null,
      },
      update: {
        status: 'ACTIVE',
        accessExpiresAt: null,
      },
    });

    await prisma.userCareerEnrollment.upsert({
      where: { userId_careerPathId: { userId: entry.user.id, careerPathId: career.id } },
      create: {
        userId: entry.user.id,
        careerPathId: career.id,
        status: 'ACTIVE',
        source: 'MANUAL',
        assignedBy: actorUserId || 'ceo-private-course',
      },
      update: { status: 'ACTIVE' },
    });

    enrolledUsers.push({
      email: entry.user.email,
      userId: entry.user.id,
      createdNewUser: entry.createdNewUser,
      enrollmentId: enrollment.id,
    });
  }
  const primaryEnrollment = enrolledUsers.find((u) => u.email === AVERSON_EMAIL) ?? enrolledUsers[0];

  // 5. Fases (módulos del curso + etapas de la carrera), lecciones y actividades
  let lessonCount = 0;
  let activityCount = 0;
  let quizCount = 0;

  for (const phase of AVERSON_VETERINARIA_PHASES) {
    const existingModule = await prisma.module.findFirst({
      where: { courseId: course.id, order: phase.order },
    });
    const mod = existingModule
      ? await prisma.module.update({
          where: { id: existingModule.id },
          data: { title: phase.title, description: phase.description },
        })
      : await prisma.module.create({
          data: {
            courseId: course.id,
            order: phase.order,
            title: phase.title,
            description: phase.description,
          },
        });

    let lOrder = 1;
    for (const lesson of phase.lessons) {
      const existingLesson = await prisma.videoDriveLink.findFirst({
        where: { moduleId: mod.id, order: lOrder },
      });
      const lessonKey = `vet-phase-${phase.order}-lesson-${lOrder}`;
      const fullGuide = AVERSON_LESSON_GUIDES[lessonKey] || lesson.description;
      const yt = AVERSON_YOUTUBE_VIDEOS[lessonKey];
      const videoData = yt
        ? {
            driveFileId: yt.videoId,
            title: lesson.title,
            description: fullGuide,
            duration: yt.duration,
            mediaDurationSeconds: yt.durationSeconds,
            mediaDurationSource: 'YOUTUBE',
            mimeType: 'video/youtube',
            embedUrl: `https://www.youtube-nocookie.com/embed/${yt.videoId}`,
            source: 'YOUTUBE' as const,
            order: lOrder,
          }
        : {
            driveFileId: lessonKey,
            title: lesson.title,
            description: fullGuide,
            duration: lesson.duration,
            mediaDurationSeconds: null,
            mediaDurationSource: null,
            mimeType: 'text/markdown',
            embedUrl: lesson.referenceUrl,
            source: 'EXTERNAL_URL' as const,
            order: lOrder,
          };
      if (existingLesson) {
        await prisma.videoDriveLink.update({
          where: { id: existingLesson.id },
          data: videoData,
        });
      } else {
        await prisma.videoDriveLink.create({
          data: {
            moduleId: mod.id,
            ...videoData,
          },
        });
      }
      lOrder += 1;
      lessonCount += 1;
    }

    const phaseQuiz = AVERSON_QUIZZES_BY_PHASE[phase.order];
    if (phaseQuiz && phaseQuiz.length > 0) {
      const existingQuiz = await prisma.moduleQuiz.findUnique({
        where: { moduleId: mod.id },
        select: { questionsJson: true },
      });
      let existingCount = 0;
      if (existingQuiz?.questionsJson) {
        try {
          const parsed = JSON.parse(existingQuiz.questionsJson);
          existingCount = Array.isArray(parsed) ? parsed.length : 0;
        } catch {
          existingCount = 0;
        }
      }
      if (!existingQuiz || existingCount < phaseQuiz.length) {
        await prisma.moduleQuiz.upsert({
          where: { moduleId: mod.id },
          create: {
            moduleId: mod.id,
            questionsJson: JSON.stringify(phaseQuiz),
          },
          update: {
            questionsJson: JSON.stringify(phaseQuiz),
          },
        });
      }
      quizCount += 1;
    }

    const existingStage = await prisma.careerStage.findFirst({
      where: { careerPathId: career.id, order: phase.order },
    });
    const stage = existingStage
      ? await prisma.careerStage.update({
          where: { id: existingStage.id },
          data: {
            title: phase.title,
            description: phase.description,
            stageType: phase.stageType,
            estimatedWeeks: phase.estimatedWeeks,
          },
        })
      : await prisma.careerStage.create({
          data: {
            careerPathId: career.id,
            order: phase.order,
            title: phase.title,
            description: phase.description,
            stageType: phase.stageType,
            estimatedWeeks: phase.estimatedWeeks,
          },
        });

    await prisma.careerStageCourse.upsert({
      where: { stageId_courseId: { stageId: stage.id, courseId: course.id } },
      create: {
        stageId: stage.id,
        courseId: course.id,
        order: 1,
        required: true,
        note: `Estudia el módulo ${phase.order} (${phase.lessons.length} temas).`,
      },
      update: {
        note: `Estudia el módulo ${phase.order} (${phase.lessons.length} temas).`,
      },
    });

    let aOrder = 1;
    for (const act of phase.activities) {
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
            required: true,
          },
        });
      }
      aOrder += 1;
      activityCount += 1;
    }
  }

  return {
    userEmail: primaryEnrollment.email,
    userId: primaryEnrollment.userId,
    createdNewUser: primaryEnrollment.createdNewUser,
    courseId: course.id,
    courseTitle: course.title,
    published: course.published,
    enrollmentId: primaryEnrollment.enrollmentId,
    enrolledUsers,
    careerSlug: career.slug,
    phases: AVERSON_VETERINARIA_PHASES.length,
    lessons: lessonCount,
    activities: activityCount,
    quizzes: quizCount,
  };
}
