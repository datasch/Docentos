/**
 * Provisiona el curso y ruta estrictamente privados para averson@giantucchi.com:
 * Compendio por fases para admisión de Medicina Veterinaria (UNMSM / UNFV).
 *
 * Uso: npx tsx scripts/seed-averson-veterinaria.ts
 */
import 'dotenv/config';
import { prisma } from '../server/prisma.js';
import { provisionAversonVeterinariaCourse } from '../server/privateCourses.js';

provisionAversonVeterinariaCourse()
  .then((res) => {
    console.log('Curso privado provisionado:', JSON.stringify(res, null, 2));
  })
  .catch((err) => {
    console.error('Error provisionando curso privado:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
