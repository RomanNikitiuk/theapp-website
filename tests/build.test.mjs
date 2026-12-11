import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { config } from '../src/config.mjs';
import { routes, routePath } from '../src/routes.mjs';
import { getSite, exists, resolveDist, attr, tags, ids } from './helpers.mjs';

const abs = (p) => config.siteUrl + (p === '/' ? '/' : p);

test('EN and UK dictionaries have exactly the same keys', async () => {
  const flat = (o, prefix = '') =>
    Object.entries(o).flatMap(([k, v]) =>
      v && typeof v === 'object' ? flat(v, `${prefix}${k}.`) : [`${prefix}${k}`],
    );
  const en = JSON.parse(await readFile('src/i18n/en.json', 'utf8'));
  const uk = JSON.parse(await readFile('src/i18n/uk.json', 'utf8'));
  const enKeys = new Set(flat(en));
  const ukKeys = new Set(flat(uk));
  assert.deepEqual([...enKeys].filter((k) => !ukKeys.has(k)), [], 'keys missing in uk.json');
  assert.deepEqual([...ukKeys].filter((k) => !enKeys.has(k)), [], 'keys missing in en.json');
});

test('every route is built in both languages, plus 404, sitemap and robots', async () => {
  const { outDir, pages } = await getSite();
  assert.equal(pages.length, routes.length * config.langs.length);
  for (const f of ['404.html', 'sitemap.xml', 'robots.txt', 'favicon.svg']) {
    assert.ok(await exists(join(outDir, f)), `${f} missing`);
  }
  for (const p of pages) assert.ok(await resolveDist(outDir, p.path), `${p.path} does not resolve`);
});

test('each page has one H1, correct lang, and unique title and description', async () => {
  const { pages } = await getSite();
  const titles = new Map();
  const descriptions = new Map();
  for (const p of pages) {
    assert.equal(tags(p.html, 'h1').length, 1, `${p.path}: expected exactly one <h1>`);
    assert.match(p.html, new RegExp(`<html lang="${p.lang}"`), `${p.path}: wrong <html lang>`);
    const title = p.html.match(/<title>([^<]+)<\/title>/)?.[1];
    const desc = attr(p.html.match(/<meta name="description"[^>]*>/)?.[0] ?? '', 'content');
    assert.ok(title && desc, `${p.path}: missing title or description`);
    assert.ok(!titles.has(title), `${p.path}: duplicate title with ${titles.get(title)}`);
    assert.ok(!descriptions.has(desc), `${p.path}: duplicate description with ${descriptions.get(desc)}`);
    titles.set(title, p.path);
    descriptions.set(desc, p.path);
  }
});

test('canonical and reciprocal hreflang (en, uk, x-default) on every page', async () => {
  const { pages } = await getSite();
  for (const p of pages) {
    const route = routes.find((r) => r.id === p.id);
    const canonical = attr(p.html.match(/<link rel="canonical"[^>]*>/)?.[0] ?? '', 'href');
    assert.equal(canonical, abs(p.path), `${p.path}: canonical`);
    const alt = (lang) => attr(p.html.match(new RegExp(`<link rel="alternate" hreflang="${lang}"[^>]*>`))?.[0] ?? '', 'href');
    assert.equal(alt('en'), abs(routePath(route, 'en')), `${p.path}: hreflang en`);
    assert.equal(alt('uk'), abs(routePath(route, 'uk')), `${p.path}: hreflang uk`);
    assert.equal(alt('x-default'), abs(routePath(route, 'en')), `${p.path}: hreflang x-default`);
  }
});

test('the 404 page is not indexed and has no canonical', async () => {
  const { notFound } = await getSite();
  assert.match(notFound, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(notFound, /rel="canonical"/);
  assert.equal(tags(notFound, 'h1').length, 1);
});

test('all internal links and in-page anchors resolve', async () => {
  const { outDir, pages, notFound } = await getSite();
  const htmlByFile = new Map(pages.map((p) => [join(outDir, p.file), p.html]));
  const all = [...pages, { path: '/404', html: notFound, file: '404.html' }];
  const broken = [];
  for (const p of all) {
    for (const [, href] of p.html.matchAll(/\shref="([^"]+)"/g)) {
      if (/^(https?:|mailto:|tel:)/.test(href)) continue;
      const [pathAndQuery, hash] = href.split('#');
      const path = pathAndQuery.split('?')[0];
      if (!path) {
        if (hash && !ids(p.html).has(hash)) broken.push(`${p.path} → #${hash}`);
        continue;
      }
      if (path.startsWith('//')) continue;
      const file = await resolveDist(outDir, path);
      if (!file) {
        broken.push(`${p.path} → ${href}`);
        continue;
      }
      if (hash) {
        const target = htmlByFile.get(file) ?? (await readFile(file, 'utf8'));
        if (!ids(target).has(hash)) broken.push(`${p.path} → ${href} (missing #${hash})`);
      }
    }
  }
  assert.deepEqual(broken, []);
});

test('language switch points at the same page in the other language', async () => {
  const { pages } = await getSite();
  for (const p of pages) {
    const route = routes.find((r) => r.id === p.id);
    const other = p.lang === 'en' ? 'uk' : 'en';
    const link = p.html.match(new RegExp(`<a class="lang-link" href="([^"]+)"[^>]*data-lang-choice="${other}"`));
    assert.equal(link?.[1], routePath(route, other), `${p.path}: language switch`);
  }
});

test('only the English root loads the language auto-redirect', async () => {
  const { pages, notFound } = await getSite();
  for (const p of pages) {
    const has = p.html.includes('lang-redirect.js');
    assert.equal(has, p.path === '/', `${p.path}: lang-redirect presence`);
  }
  assert.ok(!notFound.includes('lang-redirect.js'));
});

test('markup is CSP-safe: no inline scripts, handlers or style attributes', async () => {
  const { pages, notFound } = await getSite();
  for (const { path, html } of [...pages, { path: '/404', html: notFound }]) {
    for (const s of tags(html, 'script')) {
      assert.ok(attr(s, 'src') || attr(s, 'type') === 'application/ld+json', `${path}: inline <script>`);
    }
    assert.doesNotMatch(html, /\son[a-z]+="/, `${path}: inline event handler`);
    assert.doesNotMatch(html, /\sstyle="/, `${path}: inline style attribute`);
  }
});

test('external links opened in a new tab use rel="noopener"', async () => {
  const { pages } = await getSite();
  for (const p of pages) {
    for (const a of tags(p.html, 'a')) {
      if (attr(a, 'target') === '_blank') assert.match(attr(a, 'rel') ?? '', /noopener/, `${p.path}: ${a}`);
    }
  }
});

test('no template leftovers or stale / unverified claims in the output', async () => {
  const { pages, notFound } = await getSite();
  const forbidden = [
    'undefined',
    '[object Object]',
    '{{',
    'Q2 2026',
    'Now booking',
    'Exchnager',
    'queued',
    'Team Lead',
    'iOS Lead',
    'iOS Developer',
    '100% Native',
    'hello@theapp.io',
  ];
  for (const { path, html } of [...pages, { path: '/404', html: notFound }]) {
    for (const word of forbidden) assert.ok(!html.includes(word), `${path}: contains "${word}"`);
  }
});

test('sitemap lists every page with alternates; robots points to it', async () => {
  const { outDir } = await getSite();
  const sitemap = await readFile(join(outDir, 'sitemap.xml'), 'utf8');
  for (const route of routes) {
    for (const lang of config.langs) assert.ok(sitemap.includes(`<loc>${abs(routePath(route, lang))}</loc>`));
  }
  assert.equal((sitemap.match(/<url>/g) || []).length, routes.length * config.langs.length);
  const robots = await readFile(join(outDir, 'robots.txt'), 'utf8');
  assert.match(robots, new RegExp(`Sitemap: ${abs('/sitemap.xml').replace(/\./g, '\\.')}`));
});

test('home keeps the legacy one-page anchors', async () => {
  const { pages } = await getSite();
  for (const lang of config.langs) {
    const home = pages.find((p) => p.id === 'home' && p.lang === lang);
    for (const id of ['services', 'work', 'process', 'about', 'contact']) {
      assert.ok(ids(home.html).has(id), `${home.path}: missing #${id}`);
    }
  }
});

test('demo and example content is clearly labelled as illustrative', async () => {
  const { pages } = await getSite();
  const dicts = {
    en: JSON.parse(await readFile('src/i18n/en.json', 'utf8')),
    uk: JSON.parse(await readFile('src/i18n/uk.json', 'utf8')),
  };
  for (const p of pages) {
    const examples = (p.html.match(/class="card example/g) || []).length;
    const labels = p.html.split(`<span class="badge">${dicts[p.lang].common.exampleLabel}</span>`).length - 1;
    assert.equal(labels, examples, `${p.path}: every example card needs the label`);
    if (p.id === 'home') {
      assert.ok(examples >= 3, `${p.path}: expected example solutions`);
      assert.match(p.html, /<figure class="hero-demo" aria-labelledby="demo-caption">/);
      assert.ok(p.html.includes(`badge--demo">${dicts[p.lang].common.demoLabel}<`), `${p.path}: demo badge`);
    }
  }
});

test('experience cards always carry the "not our clients" note and no roles', async () => {
  const { pages } = await getSite();
  for (const p of pages) {
    if (!p.html.includes('class="project-grid"')) continue;
    assert.match(p.html, /<p class="note">/, `${p.path}: missing experience note`);
    const grid = p.html.match(/<ul class="project-grid"[\s\S]*?<\/ul>/)[0];
    assert.doesNotMatch(grid, /Team Lead|iOS Lead|Developer|Розробник|Тімлід|\b20\d\d\b/, `${p.path}: roles must not be shown`);
  }
});
