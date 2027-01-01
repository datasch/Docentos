/**
 * Seed idempotente de la currícula oficial Giantucchi Creators (`scripts/seed-creators-courses.ts`).
 *
 * Lee `data/creators-courses.json`, valida su estructura contra los modelos reales de
 * `prisma/schema.prisma` (Course, Module, VideoDriveLink, CourseResource, ModuleQuiz)
 * y realiza upserts idempotentes aptos para producción (sin tocar `prisma/seed.ts`).
 *
 * Uso:
 *   npx tsx scripts/seed-creators-courses.ts --dry-run   # valida JSON/esquema sin conectar a BD
 *   npm run seed:creators                                # aplica upserts idempotentes en BD
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CATALOG_PATH = path.resolve(__dirname, '../data/creators-courses.json');

const ContentSourceEnum = z.enum(['GOOGLE_DRIVE', 'EXTERNAL_URL', 'YOUTUBE', 'DEMO']);
const ResourceKindEnum = z.enum(['FILE', 'LINK']);

const quizQuestionSchema = z
  .object({
    id: z.string().trim().min(1),
    text: z.string().trim().min(5),
    options: z.array(z.string().trim().min(1)).min(2).max(4),
    correctIndex: z.number().int().nonnegative(),
    explanation: z.string().trim().min(5),
  })
  .superRefine((q, ctx) => {
    if (q.correctIndex >= q.options.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['correctIndex'],
        message: `correctIndex (${q.correctIndex}) fuera de rango para ${q.options.length} opciones`,
      });
    }
  });

const videoSchema = z.object({
  id: z.string().trim().min(1),
  driveFileId: z.string().trim().min(1),
  order: z.number().int().positive(),
  title: z.string().trim().min(3),
  description: z.string().trim().optional().nullable(),
  duration: z.string().trim().optional().nullable(),
  mediaDurationSeconds: z.number().int().positive().optional().nullable(),
  mediaDurationSource: z.string().trim().optional().nullable(),
  mimeType: z.string().trim().default('video/mp4'),
  source: ContentSourceEnum.default('EXTERNAL_URL'),
  embedUrl: z.string().trim().url(),
  previewUrl: z.string().trim().url().optional().nullable(),
  isLive: z.boolean().default(false),
});

const resourceSchema = z.object({
  id: z.string().trim().min(1),
  videoId: z.string().trim().min(1).optional().nullable(),
  order: z.number().int().positive().default(1),
  title: z.string().trim().min(3),
  description: z.string().trim().optional().nullable(),
  kind: ResourceKindEnum.default('LINK'),
  source: ContentSourceEnum.default('EXTERNAL_URL'),
  externalFileId: z.string().trim().optional().nullable(),
  privateUrl: z.string().trim().url(),
  mimeType: z.string().trim().optional().nullable(),
});

const moduleSchema = z
  .object({
    id: z.string().trim().min(1),
    order: z.number().int().positive(),
    title: z.string().trim().min(3),
    description: z.string().trim().optional().nullable(),
    videos: z.array(videoSchema).min(1),
    resources: z.array(resourceSchema).default([]),
    quiz: z.object({
      passingScore: z.number().int().min(1).max(100).default(80),
      questions: z.array(quizQuestionSchema).min(1),
    }),
  })
  .superRefine((mod, ctx) => {
    const videoIds = new Set(mod.videos.map((v) => v.id));
    for (let i = 0; i < mod.resources.length; i++) {
      const res = mod.resources[i];
      if (res.videoId && !videoIds.has(res.videoId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['resources', i, 'videoId'],
          message: `videoId "${res.videoId}" no existe en el módulo "${mod.id}"`,
        });
      }
    }
  });

const courseSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(3),
  description: z.string().trim().min(10),
  price: z.number().finite().nonnegative(),
  currency: z.string().regex(/^[A-Z]{3}$/).default('USD'),
  published: z.boolean().default(true),
  isDemo: z.boolean().default(false),
  coverImage: z.string().trim().min(1),
  category: z.string().trim().min(1),
  sequentialUnlock: z.boolean().default(true),
  openToAllRegistered: z.boolean().default(false),
  modules: z.array(moduleSchema).min(1),
});

const catalogSchema = z
  .object({
    schemaVersion: z.string().trim().min(1),
    program: z.object({
      name: z.string().trim().min(1),
      backstageId: z.string().trim().min(1),
      feePolicy: z.string().trim().min(1),
      complianceNotice: z.string().trim().min(1),
    }),
    courses: z.array(courseSchema).min(1),
  })
  .superRefine((catalog, ctx) => {
    const seen = new Set<string>();
    const assertUnique = (id: string, pathArr: (string | number)[]) => {
      if (seen.has(id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: pathArr,
          message: `ID duplicado detectado: "${id}"`,
        });
      }
      seen.add(id);
    };

    catalog.courses.forEach((course, ci) => {
      assertUnique(`course:${course.id}`, ['courses', ci, 'id']);
      course.modules.forEach((mod, mi) => {
        assertUnique(`module:${mod.id}`, ['courses', ci, 'modules', mi, 'id']);
        mod.videos.forEach((vid, vi) => {
          assertUnique(`video:${vid.id}`, ['courses', ci, 'modules', mi, 'videos', vi, 'id']);
        });
        mod.resources.forEach((res, ri) => {
          assertUnique(`resource:${res.id}`, ['courses', ci, 'modules', mi, 'resources', ri, 'id']);
        });
        mod.quiz.questions.forEach((q, qi) => {
          assertUnique(`question:${q.id}`, ['courses', ci, 'modules', mi, 'quiz', 'questions', qi, 'id']);
        });
      });
    });
  });

type CreatorsCatalog = z.infer<typeof catalogSchema>;

function loadAndValidateCatalog(filePath: string): CreatorsCatalog {
  if (!fs.existsSync(filePath)) {
    throw new Error(`No se encontró el archivo de catálogo: ${filePath}`);
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  const json = JSON.parse(raw);
  const parsed = catalogSchema.safeParse(json);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Validación fallida en ${filePath}:\n${details}`);
  }
  return parsed.data;
}

function printSummary(catalog: CreatorsCatalog, dryRun: boolean) {
  let totalModules = 0;
  let totalVideos = 0;
  let totalResources = 0;
  let totalQuizzes = 0;
  let totalQuestions = 0;

  console.log(`\n=== Giantucchi Creators Catalog (${dryRun ? 'DRY-RUN' : 'APPLY'}) ===`);
  console.log(`Programa: ${catalog.program.name} (Backstage ID ${catalog.program.backstageId})`);
  console.log(`Política: ${catalog.program.feePolicy}`);
  console.log(`Catálogo: ${CATALOG_PATH} (v${catalog.schemaVersion})\n`);

  for (const course of catalog.courses) {
    const modCount = course.modules.length;
    const vidCount = course.modules.reduce((acc, m) => acc + m.videos.length, 0);
    const resCount = course.modules.reduce((acc, m) => acc + m.resources.length, 0);
    const quizCount = course.modules.length;
    const qCount = course.modules.reduce((acc, m) => acc + m.quiz.questions.length, 0);

    totalModules += modCount;
    totalVideos += vidCount;
    totalResources += resCount;
    totalQuizzes += quizCount;
    totalQuestions += qCount;

    console.log(`• [${course.id}] ${course.title}`);
    console.log(
      `  Precio: ${course.price} ${course.currency} | Publicado: ${course.published} | Secuencial: ${course.sequentialUnlock} | Abierto sin matrícula: ${course.openToAllRegistered}`,
    );
    console.log(
      `  Contenido: ${modCount} módulos, ${vidCount} lecciones, ${resCount} recursos, ${quizCount} quizzes (${qCount} preguntas)`,
    );
    for (const mod of course.modules) {
      console.log(
        `    - (${mod.order}) ${mod.id}: ${mod.title} [${mod.videos.length} lecciones, ${mod.resources.length} recursos, quiz ${mod.quiz.questions.length} preg. / mín. ${mod.quiz.passingScore}%]`,
      );
    }
  }

  console.log(
    `\nTotales: ${catalog.courses.length} cursos | ${totalModules} módulos | ${totalVideos} lecciones | ${totalResources} recursos | ${totalQuizzes} quizzes (${totalQuestions} preguntas).`,
  );
}

async function applyCatalogToDatabase(catalog: CreatorsCatalog) {
  const { prisma } = await import('../server/prisma.js');
  const now = new Date();

  try {
    for (const course of catalog.courses) {
      await prisma.$transaction(async (tx) => {
        await tx.course.upsert({
          where: { id: course.id },
          update: {
            title: course.title,
            description: course.description,
            price: course.price,
            currency: course.currency,
            published: course.published,
            isDemo: course.isDemo,
            coverImage: course.coverImage,
            category: course.category,
            sequentialUnlock: course.sequentialUnlock,
            openToAllRegistered: course.openToAllRegistered,
          },
          create: {
            id: course.id,
            title: course.title,
            description: course.description,
            price: course.price,
            currency: course.currency,
            published: course.published,
            publishedAt: course.published ? now : null,
            isDemo: course.isDemo,
            coverImage: course.coverImage,
            category: course.category,
            sequentialUnlock: course.sequentialUnlock,
            openToAllRegistered: course.openToAllRegistered,
          },
        });

        for (const mod of course.modules) {
          await tx.module.upsert({
            where: { id: mod.id },
            update: {
              title: mod.title,
              description: mod.description ?? null,
              order: mod.order,
              courseId: course.id,
            },
            create: {
              id: mod.id,
              title: mod.title,
              description: mod.description ?? null,
              order: mod.order,
              courseId: course.id,
            },
          });

          for (const vid of mod.videos) {
            await tx.videoDriveLink.upsert({
              where: { id: vid.id },
              update: {
                driveFileId: vid.driveFileId,
                title: vid.title,
                description: vid.description ?? null,
                duration: vid.duration ?? null,
                mimeType: vid.mimeType,
                embedUrl: vid.embedUrl,
                previewUrl: vid.previewUrl ?? null,
                source: vid.source,
                order: vid.order,
                moduleId: mod.id,
                mediaDurationSeconds: vid.mediaDurationSeconds ?? null,
                mediaDurationSource: vid.mediaDurationSource ?? null,
                isLive: vid.isLive,
              },
              create: {
                id: vid.id,
                driveFileId: vid.driveFileId,
                title: vid.title,
                description: vid.description ?? null,
                duration: vid.duration ?? null,
                mimeType: vid.mimeType,
                embedUrl: vid.embedUrl,
                previewUrl: vid.previewUrl ?? null,
                source: vid.source,
                order: vid.order,
                moduleId: mod.id,
                mediaDurationSeconds: vid.mediaDurationSeconds ?? null,
                mediaDurationSource: vid.mediaDurationSource ?? null,
                isLive: vid.isLive,
              },
            });
          }

          for (const res of mod.resources) {
            await tx.courseResource.upsert({
              where: { id: res.id },
              update: {
                courseId: course.id,
                moduleId: mod.id,
                videoId: res.videoId ?? null,
                title: res.title,
                description: res.description ?? null,
                kind: res.kind,
                source: res.source,
                externalFileId: res.externalFileId ?? null,
                privateUrl: res.privateUrl,
                mimeType: res.mimeType ?? null,
                order: res.order,
              },
              create: {
                id: res.id,
                courseId: course.id,
                moduleId: mod.id,
                videoId: res.videoId ?? null,
                title: res.title,
                description: res.description ?? null,
                kind: res.kind,
                source: res.source,
                externalFileId: res.externalFileId ?? null,
                privateUrl: res.privateUrl,
                mimeType: res.mimeType ?? null,
                order: res.order,
              },
            });
          }

          const questionsJson = JSON.stringify(mod.quiz.questions);
          await tx.moduleQuiz.upsert({
            where: { moduleId: mod.id },
            update: { questionsJson },
            create: { moduleId: mod.id, questionsJson },
          });
        }
      });

      console.log(`✔ Upsert completado para curso: ${course.id}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  const dryRun = process.argv.slice(2).includes('--dry-run');
  const catalog = loadAndValidateCatalog(CATALOG_PATH);
  printSummary(catalog, dryRun);

  if (dryRun) {
    console.log('\n[DRY-RUN] Validación exitosa. No se realizaron escrituras en la base de datos.');
    return;
  }

  await applyCatalogToDatabase(catalog);
  console.log('\n[OK] Currícula Giantucchi Creators sincronizada de forma idempotente.');
}

main().catch((error) => {
  console.error('\n[ERROR]', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
