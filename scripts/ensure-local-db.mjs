/**
 * Arranca el PostgreSQL local (sin Docker) antes de `npm run dev` si la base
 * definida en DATABASE_URL no esta escuchando en localhost.
 *
 * Solo actua cuando encuentra una instalacion portable de PostgreSQL y un
 * cluster ya inicializado (D:\\pgsql15 por defecto, o PG_BIN / PGDATA). Si no
 * los encuentra, no bloquea el arranque: deja que el servidor muestre su error.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env'), override: true, quiet: true });

const url = process.env.DATABASE_URL || '';
let host = 'localhost';
let port = 5432;
try {
  const parsed = new URL(url);
  host = parsed.hostname || host;
  port = Number(parsed.port) || port;
} catch {
  // Sin DATABASE_URL valido no hay nada que comprobar aqui.
}

const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1';
if (!isLocal) process.exit(0);

function canConnect() {
  return new Promise((resolve) => {
    const socket = net.connect({ host: '127.0.0.1', port });
    const done = (ok) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(1200);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

if (await canConnect()) process.exit(0);

function findBinDir() {
  const candidates = [];
  if (process.env.PG_BIN) candidates.push(process.env.PG_BIN);
  candidates.push(path.join('D:', 'pgsql15', 'pgsql', 'bin'));
  const programFiles = process.env['ProgramFiles'] || 'C:\\Program Files';
  const pgRoot = path.join(programFiles, 'PostgreSQL');
  if (existsSync(pgRoot)) {
    for (const entry of readdirSync(pgRoot)) {
      candidates.push(path.join(pgRoot, entry, 'bin'));
    }
  }
  return candidates.find((dir) => existsSync(path.join(dir, 'pg_ctl.exe')));
}

const binDir = findBinDir();
const dataDir = process.env.PGDATA || path.join('D:', 'pgsql15', 'data');

if (!binDir || !existsSync(path.join(dataDir, 'PG_VERSION'))) {
  console.warn('[ensure-local-db] PostgreSQL local no encontrado; se omite el arranque automatico.');
  process.exit(0);
}

const pgCtl = path.join(binDir, 'pg_ctl.exe');
const logFile = path.join(dataDir, '..', 'postgres.log');

function isRunning() {
  return spawnSync(pgCtl, ['-D', dataDir, 'status'], { stdio: 'ignore' }).status === 0;
}

if (!isRunning()) {
  // Un cierre abrupto deja postmaster.pid huerfano y pg_ctl se niega a arrancar.
  const pidFile = path.join(dataDir, 'postmaster.pid');
  if (existsSync(pidFile)) {
    const pid = Number(readFileSync(pidFile, 'utf8').split(/\r?\n/)[0]);
    let alive = false;
    if (Number.isInteger(pid) && pid > 0) {
      try {
        process.kill(pid, 0);
        alive = true;
      } catch {
        alive = false;
      }
    }
    if (!alive) rmSync(pidFile, { force: true });
  }

  const start = spawnSync(pgCtl, ['-D', dataDir, '-l', logFile, '-o', `-p ${port}`, 'start'], {
    stdio: 'inherit',
    windowsHide: true,
  });
  if (start.status !== 0) {
    console.warn('[ensure-local-db] No se pudo iniciar PostgreSQL local; continua el arranque normal.');
    process.exit(0);
  }
}

const deadline = Date.now() + 15000;
while (Date.now() < deadline) {
  if (await canConnect()) {
    console.log(`[ensure-local-db] PostgreSQL local listo en localhost:${port}.`);
    process.exit(0);
  }
  await new Promise((resolve) => setTimeout(resolve, 300));
}

console.warn('[ensure-local-db] PostgreSQL no respondio a tiempo; continua el arranque normal.');
