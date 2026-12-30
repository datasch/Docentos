/**
 * Arranque de desarrollo: carga .env con prioridad sobre variables heredadas
 * de la terminal (por ejemplo un DATABASE_URL viejo), muestra los enlaces de
 * acceso local y de red local (celular en la misma Wi-Fi) y lanza `tsx watch`.
 */
import dotenv from 'dotenv';
import os from 'node:os';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

dotenv.config({ path: path.join(root, '.env'), override: true, quiet: true });

const VIRTUAL_INTERFACE = /(vethernet|virtualbox|vmware|hyper-v|wsl|docker|tailscale|zerotier|loopback|bluetooth|tap|tun)/i;

function isPrivateIPv4(address) {
  const [a, b] = address.split('.').map(Number);
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

function lanUrls(port) {
  const seen = new Map();
  for (const [name, entries] of Object.entries(os.networkInterfaces())) {
    for (const entry of entries ?? []) {
      const isV4 = entry.family === 'IPv4' || entry.family === 4;
      if (!isV4 || entry.internal || entry.address.startsWith('169.254.') || seen.has(entry.address)) continue;
      seen.set(entry.address, {
        address: entry.address,
        name,
        isPrivate: isPrivateIPv4(entry.address),
        isVirtual: VIRTUAL_INTERFACE.test(name),
      });
    }
  }
  return [...seen.values()].sort(
    (a, b) =>
      Number(b.isPrivate) - Number(a.isPrivate) ||
      Number(a.isVirtual) - Number(b.isVirtual) ||
      a.name.localeCompare(b.name),
  );
}

async function printDevLinks() {
  const port = Number(process.env.PORT) || 3000;
  const candidates = lanUrls(port);
  const primary = candidates.find((candidate) => !candidate.isVirtual) ?? candidates[0];

  console.log('\n📡 DocentOS en desarrollo');
  console.log(`   💻 Local:      http://localhost:${port}`);
  if (!primary) {
    console.log('   📱 Red local:  no se detectó una IP Wi-Fi/Ethernet; conecta el equipo a la red.\n');
    return;
  }

  const phoneUrl = `http://${primary.address}:${port}`;
  console.log(`   📱 Red local:  ${phoneUrl}  (${primary.name})`);
  for (const extra of candidates.filter((candidate) => candidate.address !== primary.address)) {
    console.log(`   ➕ Otra red:   http://${extra.address}:${port}  (${extra.name})`);
  }
  if (!primary.isPrivate) {
    console.log('   ⚠️ La IP no parece de una red privada; el celular podría no alcanzarla.');
  }
  console.log('\n   Abre este enlace o escanéalo desde el celular (misma Wi-Fi):\n');
  try {
    console.log(await QRCode.toString(phoneUrl, { type: 'utf8', small: true, margin: 2 }));
  } catch {
    console.log(`   ${phoneUrl}`);
  }
  console.log('   Si no carga en el celular, permite Node.js en el Firewall de Windows (red privada).\n');
}

await printDevLinks();

const tsxCli = path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const child = spawn(process.execPath, [tsxCli, 'watch', 'server.ts'], {
  cwd: root,
  env: process.env,
  stdio: 'inherit',
});

const forward = (signal) => {
  if (!child.killed) child.kill(signal);
};
process.on('SIGINT', () => forward('SIGINT'));
process.on('SIGTERM', () => forward('SIGTERM'));

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
