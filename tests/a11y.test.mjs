// Static accessibility checks on the built HTML (no browser, no dependencies).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSite, attr, tags } from './helpers.mjs';

const allPages = async () => {
  const { pages, notFound } = await getSite();
  return [...pages, { path: '/404', html: notFound }];
};

const visibleMain = (html) => html.slice(html.indexOf('<body'));

test('ids are unique on every page', async () => {
  for (const { path, html } of await allPages()) {
    const seen = new Set();
    for (const [, id] of html.matchAll(/\sid="([^"]+)"/g)) {
      assert.ok(!seen.has(id), `${path}: duplicate id "${id}"`);
      seen.add(id);
    }
  }
});

test('aria-labelledby, aria-describedby, aria-controls and label[for] point at real ids', async () => {
  for (const { path, html } of await allPages()) {
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const a of ['aria-labelledby', 'aria-describedby', 'aria-controls', 'for']) {
      for (const [, value] of html.matchAll(new RegExp(`\\s${a}="([^"]+)"`, 'g'))) {
        for (const ref of value.split(/\s+/)) assert.ok(ids.has(ref), `${path}: ${a}="${ref}" has no target`);
      }
    }
  }
});

test('heading levels never skip (h1 → h2 → h3)', async () => {
  for (const { path, html } of await allPages()) {
    let prev = 0;
    for (const [, level] of visibleMain(html).matchAll(/<h([1-6])\b/g)) {
      const n = Number(level);
      assert.ok(n <= prev + 1, `${path}: h${prev} followed by h${n}`);
      prev = n;
    }
  }
});

test('every form control has a label and every button a type', async () => {
  for (const { path, html } of await allPages()) {
    const labelled = new Set([...html.matchAll(/<label[^>]*\sfor="([^"]+)"/g)].map((m) => m[1]));
    for (const name of ['input', 'select', 'textarea']) {
      for (const el of tags(html, name)) {
        assert.ok(labelled.has(attr(el, 'id')), `${path}: <${name}> without label: ${el}`);
      }
    }
    for (const b of tags(html, 'button')) assert.ok(attr(b, 'type'), `${path}: button without type: ${b}`);
  }
});

test('links have discernible text', async () => {
  for (const { path, html } of await allPages()) {
    for (const [, open, inner] of html.matchAll(/(<a\b[^>]*>)([\s\S]*?)<\/a>/g)) {
      const text = inner.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim();
      assert.ok(text || attr(open, 'aria-label'), `${path}: empty link ${open}`);
    }
  }
});

test('the contact form is on home and contact pages, posts to the API and has a honeypot', async () => {
  const { pages } = await getSite();
  for (const p of pages) {
    const forms = (p.html.match(/<form\b/g) || []).length;
    const expected = p.id === 'home' || p.id === 'contact' ? 1 : 0;
    assert.equal(forms, expected, `${p.path}: forms`);
    if (!expected) continue;
    assert.match(p.html, /<form class="contact-form" action="\/api\/contact" method="post" novalidate/);
    assert.match(p.html, /name="hp_field" type="text" tabindex="-1" autocomplete="off"/);
    assert.match(p.html, /data-form-status hidden/);
    assert.match(p.html, /<div class="form-success" data-form-success tabindex="-1" hidden>/, 'success hidden until confirmed');
    for (const n of ['name', 'email', 'brief']) assert.match(p.html, new RegExp(`name="${n}"[^>]*required`), `${p.path}: ${n} required`);
  }
});

test('CSS keeps [hidden] elements hidden regardless of component display rules', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile('src/assets/css/site.css', 'utf8');
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none\s*!important;?\s*\}/);
});
