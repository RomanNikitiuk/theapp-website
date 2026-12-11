// Local preview: builds the site, serves dist/ with the same clean URLs as
// Vercel, and rebuilds when src/ changes.  npm run dev  →  http://localhost:8000
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { spawn } from 'node:child_process';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 8000;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function runBuild() {
  return new Promise((done) => {
    const p = spawn(process.execPath, [join(ROOT, 'scripts/build.mjs')], { stdio: 'inherit', env: process.env });
    p.on('exit', (code) => done(code === 0));
  });
}

async function isFile(p) {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
}

// Mirrors Vercel cleanUrls + trailingSlash:false.
async function resolveFile(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
  const base = join(DIST, clean);
  if (!base.startsWith(DIST)) return null;
  if (await isFile(base)) return base;
  if (await isFile(`${base}.html`)) return `${base}.html`;
  if (await isFile(join(base, 'index.html'))) return join(base, 'index.html');
  return null;
}

await runBuild();

// Serverless functions in api/ run in-process, like on Vercel. Put
// TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID in .env.local to test real delivery;
// without them the form answers 503 not_configured.
async function loadEnvFile(file) {
  try {
    const text = await readFile(join(ROOT, file), 'utf8');
    for (const line of text.split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  } catch {}
}
await loadEnvFile('.env.local');

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  let path = url.pathname;
  if (path === '/api/contact') {
    const { default: handler } = await import('../api/contact.js');
    return handler(req, res);
  }
  if (path.length > 1 && path.endsWith('/')) {
    res.writeHead(308, { Location: path.slice(0, -1) + url.search });
    return res.end();
  }
  if (path.endsWith('.html')) {
    const target = path === '/index.html' ? '/' : path.replace(/(\/index)?\.html$/, '');
    res.writeHead(308, { Location: target + url.search });
    return res.end();
  }
  const file = await resolveFile(path);
  if (!file) {
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    return res.end(await readFile(join(DIST, '404.html')));
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(await readFile(file));
}).listen(PORT, () => console.log(`TheApp dev server → http://localhost:${PORT}`));

let timer;
watch(join(ROOT, 'src'), { recursive: true }, () => {
  clearTimeout(timer);
  timer = setTimeout(runBuild, 120);
});
