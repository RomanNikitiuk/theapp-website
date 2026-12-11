// Static site build: src/ → dist/. No dependencies, Node >= 20.
//   node scripts/build.mjs            build into ./dist
//   SITE_URL=https://… node scripts/build.mjs
import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { config } from '../src/config.mjs';
import { routes, routePath, outputFile, findRoute } from '../src/routes.mjs';
import { makeT } from '../src/lib/html.mjs';
import { layout } from '../src/layout.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');

async function loadDicts() {
  const dicts = {};
  for (const lang of config.langs) {
    dicts[lang] = JSON.parse(await readFile(join(SRC, 'i18n', `${lang}.json`), 'utf8'));
  }
  return dicts;
}

async function hashFile(path) {
  return createHash('sha256').update(await readFile(path)).digest('hex').slice(0, 10);
}

async function write(outDir, rel, content) {
  const file = join(outDir, rel);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}

function abs(urlPath) {
  return config.siteUrl + (urlPath === '/' ? '/' : urlPath);
}

export async function build({ outDir = join(ROOT, 'dist'), quiet = false } = {}) {
  const dicts = await loadDicts();
  const year = new Date().getFullYear();

  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  await cp(join(SRC, 'assets'), join(outDir, 'assets'), { recursive: true });
  await cp(join(SRC, 'static'), outDir, { recursive: true });

  // Cache-busting query strings (assets are served with a 7-day cache).
  const v = async (rel) => `/${rel}?v=${await hashFile(join(SRC, rel))}`;
  const assets = {
    css: await v('assets/css/site.css'),
    js: await v('assets/js/site.js'),
    langRedirect: await v('assets/js/lang-redirect.js'),
  };

  const pageModules = {};
  const loadPage = async (name) =>
    (pageModules[name] ??= await import(pathToFileURL(join(SRC, 'pages', `${name}.mjs`)).href));

  const pages = [];

  for (const lang of config.langs) {
    const dict = dicts[lang];
    const t = makeT(dict, lang);
    const other = lang === 'en' ? 'uk' : 'en';

    for (const route of routes) {
      const selfPath = routePath(route, lang);
      const alternates = { en: abs(routePath(route, 'en')), uk: abs(routePath(route, 'uk')) };
      const ctx = {
        lang,
        dict,
        dicts,
        t,
        route,
        year,
        assets,
        href: (id) => routePath(findRoute(id), lang),
        selfHref: selfPath,
        altHref: routePath(route, other),
        canonical: abs(selfPath),
        alternates,
        isRoot: lang === 'en' && route.path === '/',
        meta: { title: t(`pages.${route.id}.title`), description: t(`pages.${route.id}.description`) },
        jsonLd:
          route.id === 'home'
            ? {
                '@context': 'https://schema.org',
                '@type': 'Organization',
                name: config.siteName,
                url: abs('/'),
                email: config.contact.email,
                description: t('pages.home.description'),
              }
            : null,
      };
      const mod = await loadPage(route.page);
      const html = layout(ctx, mod.render(ctx));
      const file = outputFile(selfPath);
      await write(outDir, file, html);
      pages.push({ lang, id: route.id, path: selfPath, file });
    }
  }

  // 404 — one page for both languages, not indexed.
  {
    const t = makeT(dicts.en, 'en');
    const ctx = {
      lang: 'en',
      dict: dicts.en,
      dicts,
      t,
      route: { id: 'notFound' },
      year,
      assets,
      href: (id) => routePath(findRoute(id), 'en'),
      selfHref: '/',
      altHref: '/uk',
      canonical: null,
      alternates: null,
      isRoot: false,
      meta: { title: t('pages.notFound.title'), description: t('pages.notFound.description'), noindex: true },
      jsonLd: null,
    };
    const mod = await loadPage('not-found');
    await write(outDir, '404.html', layout(ctx, mod.render(ctx)));
  }

  // sitemap.xml with reciprocal hreflang alternates.
  const urls = routes
    .flatMap((route) =>
      config.langs.map((lang) => {
        const links = config.langs
          .map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${abs(routePath(route, l))}"/>`)
          .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(routePath(route, 'en'))}"/>`)
          .join('\n');
        return `  <url>\n    <loc>${abs(routePath(route, lang))}</loc>\n${links}\n  </url>`;
      }),
    )
    .join('\n');
  await write(
    outDir,
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`,
  );
  await write(outDir, 'robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);

  if (!quiet) console.log(`Built ${pages.length} pages + 404 → ${outDir}`);
  return { outDir, pages };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  build().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
