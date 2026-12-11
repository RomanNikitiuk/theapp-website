import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync('src/assets/js/lang-redirect.js', 'utf8');

/** Run the redirect script in a fake browser; returns the URL it redirected to, or null. */
function run({ languages = ['en-US'], store = {}, userAgent = 'Mozilla/5.0 Safari', search = '', hash = '' } = {}) {
  let redirected = null;
  const data = { ...store };
  const sandbox = {
    navigator: { languages, language: languages[0], userAgent },
    location: { search, hash, replace: (u) => (redirected = u) },
    window: {
      localStorage: {
        getItem: (k) => (k in data ? data[k] : null),
        setItem: (k, v) => (data[k] = String(v)),
      },
    },
  };
  vm.runInNewContext(code, sandbox);
  return { redirected, store: data };
}

test('first visit with Ukrainian browser language goes to /uk', () => {
  assert.equal(run({ languages: ['uk-UA', 'en'] }).redirected, '/uk');
  assert.equal(run({ languages: ['uk'] }).redirected, '/uk');
});

test('keeps query string and hash when redirecting', () => {
  assert.equal(run({ languages: ['uk'], search: '?utm_source=x', hash: '#services' }).redirected, '/uk?utm_source=x#services');
});

test('non-Ukrainian browsers stay on English', () => {
  assert.equal(run({ languages: ['en-US'] }).redirected, null);
  assert.equal(run({ languages: ['ru-RU', 'uk'] }).redirected, null, 'only the preferred language counts');
  assert.equal(run({ languages: ['pl'] }).redirected, null);
});

test('returning visitors are not auto-redirected', () => {
  assert.equal(run({ languages: ['uk'], store: { 'theapp-visited': '1' } }).redirected, null);
});

test('a manual choice always wins over detection', () => {
  assert.equal(run({ languages: ['uk'], store: { 'theapp-lang': 'en' } }).redirected, null);
  assert.equal(run({ languages: ['en-US'], store: { 'theapp-lang': 'uk', 'theapp-visited': '1' } }).redirected, '/uk');
});

test('crawlers are never redirected', () => {
  assert.equal(run({ languages: ['uk'], userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' }).redirected, null);
  assert.equal(run({ languages: ['uk'], userAgent: 'Chrome-Lighthouse' }).redirected, null);
});

test('marks the visit so later visits are treated as returning', () => {
  assert.equal(run({ languages: ['en'] }).store['theapp-visited'], '1');
});
