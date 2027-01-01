/**
 * Seed idempotente de carreras / rutas de aprendizaje de Giantucchi.
 * Uso: npx tsx scripts/seed-careers.ts
 */
import 'dotenv/config';
import { prisma } from '../server/prisma.js';
import { GIANTUCCHI_CAREERS, seedDefaultCareers } from '../server/careerSeeds.js';

export { GIANTUCCHI_CAREERS };

if (import.meta.url === `file://${process.argv[1]}`) {
  seedDefaultCareers()
    .then((results) => {
      for (const r of results) {
        console.log(`Seeded career path: ${r.slug} (${r.stages} stages, ${r.coursesLinked} courses)`);
      }
    })
    .catch((err) => {
      console.error('Error seeding careers:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
