#!/usr/bin/env node
/**
 * Verificación previa a `pnpm run dev` del frontend (sin dependencias):
 *   1. Node >= 22
 *   2. Crea frontend/.env.local desde .env.example si no existe
 *   3. Avisa si el backend no responde (las llamadas a /api/v1 fallarían hasta que esté encendido)
 */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

const PROJECT = 'frontend';
const REQUIRED_DEV = ['typescript', 'tailwindcss', 'postcss', 'autoprefixer'];
const REQUIRED_BINS = ['next'];
const envPath = path.join(root, '.env.local');
const examplePath = path.join(root, '.env.example');

// ── Dependencias instaladas ─────────────────────────────────────────────────────────────────────
// Si `pnpm install` se cortó (internet/DNS inestable) node_modules queda a medias y el error que
// verías después ("prisma no se reconoce...", "Cannot find module...") no explica la causa real.
function missingDependencies() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const modules = path.join(root, 'node_modules');
  const names = [...Object.keys(pkg.dependencies || {}), ...REQUIRED_DEV];
  const missing = names.filter((n) => !fs.existsSync(path.join(modules, ...n.split('/'), 'package.json')));
  for (const bin of REQUIRED_BINS) {
    const found = ['', '.cmd', '.CMD', '.ps1'].some((ext) => fs.existsSync(path.join(modules, '.bin', bin + ext)));
    if (!found) missing.push(`.bin/${bin}`);
  }
  return missing;
}

function explainBrokenInstall(missing) {
  const shown = missing.slice(0, 8).join(', ') + (missing.length > 8 ? `… (+${missing.length - 8})` : '');
  console.error(`\n✖ Las dependencias de ${PROJECT} no están instaladas completas (faltan: ${shown}).`);
  console.error('  Casi siempre es porque "pnpm install" se interrumpió por internet/DNS inestable.\n');
  require('node:dns').lookup('registry.npmjs.org', (err) => {
    if (err) {
      console.error(`  ► Tu equipo NO resuelve registry.npmjs.org (${err.code || err.message}). Prueba, en este orden:`);
      console.error('     1. Cambiar de red (otra WiFi o datos del celular) y desactivar VPN / proxy / antivirus web.');
      console.error('     2. Usar DNS públicos (8.8.8.8 y 1.1.1.1) en el adaptador de red de Windows.');
      console.error('     3. Ejecutar "ipconfig /flushdns" en PowerShell.');
    } else {
      console.error('  ► Tu equipo sí resuelve registry.npmjs.org; la conexión es lenta o se corta. Reintenta la instalación.');
    }
    console.error(`\n  Cuando tengas conexión, estando en la carpeta ${PROJECT}:`);
    console.error('     pnpm install          (si se corta, vuelve a ejecutarlo: continúa donde se quedó)');
    console.error('     pnpm run dev\n');
    process.exit(1);
  });
}

const major = Number(process.versions.node.split('.')[0]);
if (major < 22) {
  console.error(`\n✖ Node ${process.versions.node} es demasiado antiguo: este proyecto necesita Node 22 o superior.\n`);
  process.exit(1);
}

// ── Archivos de versiones anteriores ───────────────────────────────────────────────────────────
// Una versión antigua de src/middleware.ts exigía una cookie "contigo_session" que ya nadie crea:
// tras iniciar sesión te devolvía siempre al login. Se aparta (no se borra) a middleware.ts.obsoleto.
function quarantineLegacyMiddleware() {
  const file = path.join(root, 'src', 'middleware.ts');
  if (!fs.existsSync(file) || !fs.readFileSync(file, 'utf8').includes('contigo_session')) return;
  try {
    fs.renameSync(file, `${file}.obsoleto`);
    console.log('\n✔ Aparté src/middleware.ts de una versión anterior (causaba un bucle de redirección al login).\n');
  } catch (err) {
    console.error(`\n✖ src/middleware.ts es de una versión anterior y no pude apartarlo (${err.code || err.message}). Bórralo y vuelve a ejecutar.\n`);
    process.exit(1);
  }
}

function main() {
  quarantineLegacyMiddleware();

  if (!fs.existsSync(envPath) && fs.existsSync(examplePath)) {
    fs.copyFileSync(examplePath, envPath);
    console.log('\n✔ Creé frontend/.env.local a partir de .env.example.\n');
  }

  let backend = process.env.BACKEND_INTERNAL_URL;
  if (!backend && fs.existsSync(envPath)) {
    const m = /^\s*BACKEND_INTERNAL_URL\s*=\s*(\S+)\s*$/m.exec(fs.readFileSync(envPath, 'utf8'));
    backend = m ? m[1] : undefined;
  }
  backend = (backend || 'http://127.0.0.1:4500').replace(/\/$/, '');

  try {
    const req = http.get(`${backend}/health`, { timeout: 2000 }, (res) => {
      res.resume();
      if (res.statusCode !== 200) console.warn(`\n⚠ El backend en ${backend} respondió ${res.statusCode} en /health.\n`);
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', () => {
      console.warn(`\n⚠ El backend no responde en ${backend}.`);
      console.warn('  Inícialo en otra terminal: cd backend && pnpm run dev   (la web cargará, pero el inicio de sesión fallará hasta entonces)\n');
    });
  } catch {
    // URL inválida en BACKEND_INTERNAL_URL: next.config.ts lo reportará
  }
}

const missing = missingDependencies();
if (missing.length > 0) explainBrokenInstall(missing);
else main();
