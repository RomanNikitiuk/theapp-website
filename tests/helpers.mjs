import { mkdtemp, readFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../scripts/build.mjs';

let cached;

/** Build the site once per test process into a temp dir. */
export async function getSite() {
  if (!cached) {
    cached = (async () => {
      const outDir = await mkdtemp(join(tmpdir(), 'theapp-build-'));
      const result = await build({ outDir, quiet: true });
      const pages = await Promise.all(
        result.pages.map(async (p) => ({ ...p, html: await readFile(join(outDir, p.file), 'utf8') })),
      );
      const notFound = await readFile(join(outDir, '404.html'), 'utf8');
      return { outDir, pages, notFound };
    })();
  }
  return cached;
}

export async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

/** Resolve a site path to a dist file the way Vercel cleanUrls does. */
export async function resolveDist(outDir, urlPath) {
  const base = join(outDir, urlPath);
  for (const candidate of [base, `${base}.html`, join(base, 'index.html')]) {
    try {
      if ((await stat(candidate)).isFile()) return candidate;
    } catch {}
  }
  return null;
}

export const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? m[1] : null;
};

export const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) || [];

export const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
