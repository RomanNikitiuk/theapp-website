import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';

import handler, { rateLimiter } from '../api/contact.js';
import { validate, isSpam, createRateLimiter, formatMessage } from '../api/_lib/contact-core.js';

const VALID = {
  name: 'Test Person',
  email: 'test@example.com',
  company: 'Example Co',
  service: 'automation',
  budget: 'not-sure',
  brief: 'We would like to connect our website form to the CRM.',
  lang: 'en',
  hp_field: '',
  elapsed: 12000,
};

function makeReq(body, { method = 'POST', headers = {}, raw } = {}) {
  const payload = raw ?? JSON.stringify(body);
  const req = Readable.from([Buffer.from(payload)]);
  req.method = method;
  req.headers = { host: 'theapp.test', 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.7', ...headers };
  return req;
}

function makeRes() {
  return {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader(k, v) {
      this.headers[k.toLowerCase()] = v;
    },
    end(chunk) {
      this.body = chunk || '';
    },
    get json() {
      return JSON.parse(this.body);
    },
  };
}

async function call(body, opts) {
  const res = makeRes();
  await handler(makeReq(body, opts), res);
  return res;
}

let calls;
const realFetch = globalThis.fetch;
const realEnv = { ...process.env };
const realError = console.error;
let logged;

/** Mock Telegram. `make` returns a fresh Response (bodies can be read once) or an Error to throw. */
function telegram(make) {
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    const out = make();
    if (out instanceof Error) throw out;
    return out;
  };
}
const okResponse = () => new Response(JSON.stringify({ ok: true, result: {} }), { status: 200 });

beforeEach(() => {
  calls = [];
  logged = [];
  rateLimiter.reset();
  process.env.TELEGRAM_BOT_TOKEN = 'test-token';
  process.env.TELEGRAM_CHAT_ID = '42';
  delete process.env.ALLOWED_ORIGINS;
  console.error = (...args) => logged.push(args.join(' '));
  telegram(okResponse);
});

afterEach(() => {
  globalThis.fetch = realFetch;
  process.env = { ...realEnv };
  console.error = realError;
});

/* ---------- handler ---------- */

test('valid inquiry is delivered to Telegram and answered with 200 only after confirmation', async () => {
  const res = await call(VALID);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json, { ok: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.telegram.org/bottest-token/sendMessage');
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.chat_id, '42');
  assert.match(sent.text, /Name: Test Person/);
  assert.match(sent.text, /Service: Business Automation/);
  assert.equal(sent.parse_mode, undefined, 'plain text: user input is never interpreted as markup');
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('invalid input returns 400 with per-field codes and is not delivered', async () => {
  const res = await call({ ...VALID, name: '', email: 'not-an-email', brief: 'short' });
  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.json, { ok: false, error: 'invalid', fields: { name: 'required', email: 'email', brief: 'tooShort' } });
  assert.equal(calls.length, 0);
});

test('honeypot and too-fast submissions look successful but are dropped', async () => {
  let res = await call({ ...VALID, hp_field: 'https://spam.example' });
  assert.equal(res.statusCode, 200);
  res = await call({ ...VALID, elapsed: 300 });
  assert.equal(res.statusCode, 200);
  res = await call({ ...VALID, elapsed: undefined });
  assert.equal(res.statusCode, 200);
  assert.equal(calls.length, 0);
});

test('rate limit: 6th delivery from the same IP within the window gets 429', async () => {
  for (let i = 0; i < 5; i++) assert.equal((await call(VALID)).statusCode, 200);
  const res = await call(VALID);
  assert.equal(res.statusCode, 429);
  assert.equal(res.json.error, 'rate_limited');
  assert.ok(Number(res.headers['retry-after']) > 0);
  assert.equal(calls.length, 5);
  // another visitor is unaffected
  assert.equal((await call(VALID, { headers: { 'x-forwarded-for': '198.51.100.1' } })).statusCode, 200);
});

test('validation errors do not count towards the rate limit', async () => {
  for (let i = 0; i < 10; i++) await call({ ...VALID, email: 'bad' });
  assert.equal((await call(VALID)).statusCode, 200);
});

test('Telegram rejecting the message returns 502 delivery_failed', async () => {
  telegram(() => new Response(JSON.stringify({ ok: false, description: 'chat not found' }), { status: 400 }));
  const res = await call(VALID);
  assert.equal(res.statusCode, 502);
  assert.equal(res.json.error, 'delivery_failed');
});

test('Telegram answering 200 without ok:true is not treated as success', async () => {
  telegram(() => new Response('{"ok":false}', { status: 200 }));
  assert.equal((await call(VALID)).statusCode, 502);
});

test('network error or timeout returns 502', async () => {
  telegram(() => Object.assign(new Error('timeout'), { name: 'TimeoutError' }));
  const res = await call(VALID);
  assert.equal(res.statusCode, 502);
});

test('missing credentials returns 503 not_configured without calling Telegram', async () => {
  delete process.env.TELEGRAM_BOT_TOKEN;
  const res = await call(VALID);
  assert.equal(res.statusCode, 503);
  assert.equal(res.json.error, 'not_configured');
  assert.equal(calls.length, 0);
});

test('message content is never written to logs', async () => {
  telegram(() => new Response('{"ok":false}', { status: 500 }));
  await call(VALID);
  delete process.env.TELEGRAM_CHAT_ID;
  await call(VALID);
  assert.ok(logged.length >= 2);
  for (const line of logged) {
    for (const value of [VALID.name, VALID.email, VALID.brief, 'test-token']) assert.ok(!line.includes(value), `logged: ${line}`);
  }
});

test('rejects wrong method, content type, foreign origin, bad JSON and oversized bodies', async () => {
  assert.equal((await call(VALID, { method: 'GET' })).statusCode, 405);
  assert.equal((await call(VALID, { headers: { 'content-type': 'text/plain' } })).statusCode, 415);
  assert.equal((await call(VALID, { headers: { origin: 'https://evil.example' } })).statusCode, 403);
  assert.equal((await call(VALID, { headers: { origin: 'https://theapp.test' } })).statusCode, 200);
  assert.equal((await call(null, { raw: '{not json' })).statusCode, 400);
  assert.equal((await call(null, { raw: JSON.stringify({ ...VALID, brief: 'x'.repeat(25_000) }) })).statusCode, 413);
  assert.equal((await call(VALID, { headers: { 'content-length': '999999' } })).statusCode, 413);
});

test('ALLOWED_ORIGINS restricts which sites may post', async () => {
  process.env.ALLOWED_ORIGINS = 'https://theapp.io, https://www.theapp.io';
  assert.equal((await call(VALID, { headers: { origin: 'https://theapp.io' } })).statusCode, 200);
  assert.equal((await call(VALID, { headers: { origin: 'https://theapp.test' } })).statusCode, 403);
});

/* ---------- core ---------- */

test('validate: limits, enums and normalisation', () => {
  const r = validate({ ...VALID, email: '  Test@Example.COM ', name: ' A\u0000B ' });
  assert.equal(r.ok, true);
  assert.equal(r.data.email, 'test@example.com');
  assert.equal(r.data.name, 'AB');
  assert.deepEqual(validate({ ...VALID, service: 'crypto', budget: '1m' }).errors, { service: 'invalid', budget: 'invalid' });
  assert.equal(validate({ ...VALID, brief: 'x'.repeat(3001) }).errors.brief, 'tooLong');
  assert.equal(validate({ ...VALID, brief: 'x'.repeat(3000) }).ok, true);
  assert.equal(validate({ ...VALID, name: 'x'.repeat(101) }).errors.name, 'tooLong');
  assert.equal(validate({ ...VALID, lang: 'de' }).data.lang, 'en');
  assert.equal(validate(null).ok, false);
});

test('isSpam: honeypot and timing', () => {
  assert.equal(isSpam(VALID), false);
  assert.equal(isSpam({ ...VALID, hp_field: 'x' }), true);
  assert.equal(isSpam({ ...VALID, elapsed: 1000 }), true);
  assert.equal(isSpam({ ...VALID, elapsed: 'abc' }), true);
});

test('rate limiter window expires', () => {
  let now = 0;
  const rl = createRateLimiter({ max: 2, windowMs: 1000, now: () => now });
  assert.equal(rl.check('a').allowed, true);
  assert.equal(rl.check('a').allowed, true);
  assert.equal(rl.check('a').allowed, false);
  now = 1001;
  assert.equal(rl.check('a').allowed, true);
});

test('formatMessage omits empty optional fields and stays within Telegram limits', () => {
  const text = formatMessage({ ...validate({ ...VALID, company: '', service: '', budget: '' }).data });
  assert.doesNotMatch(text, /Company:|Service:|Budget:/);
  const long = formatMessage(validate({ ...VALID, brief: 'y'.repeat(3000) }).data);
  assert.ok(long.length <= 4096);
});
