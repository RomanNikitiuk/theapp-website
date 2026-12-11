// POST /api/contact — Vercel Node.js serverless function.
// Env: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID (required); ALLOWED_ORIGINS
// (optional, comma-separated; defaults to the request's own host).
// Message bodies are never logged.
import { LIMITS, validate, isSpam, createRateLimiter, formatMessage, sendToTelegram } from './_lib/contact-core.js';

export const rateLimiter = createRateLimiter();

function send(res, status, payload, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  // Vercel pre-parses JSON into req.body; plain Node (dev server, tests) does not.
  if (req.body !== undefined) {
    if (typeof req.body === 'string') return JSON.parse(req.body);
    if (Buffer.isBuffer(req.body)) return JSON.parse(req.body.toString('utf8'));
    return req.body;
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > LIMITS.bodyBytes) throw Object.assign(new Error('too large'), { code: 'too_large' });
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  return req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown';
}

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // same-origin fetches may omit it; CSP form-action/connect-src cover the rest
  const allowed = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (allowed.length) return allowed.includes(origin);
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'method_not_allowed' }, { Allow: 'POST' });
  if (!originAllowed(req)) return send(res, 403, { ok: false, error: 'forbidden' });
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) {
    return send(res, 415, { ok: false, error: 'unsupported_media_type' });
  }
  if (Number(req.headers['content-length'] || 0) > LIMITS.bodyBytes) {
    return send(res, 413, { ok: false, error: 'too_large' });
  }

  let body;
  try {
    body = await readBody(req);
  } catch (err) {
    return send(res, err.code === 'too_large' ? 413 : 400, { ok: false, error: err.code === 'too_large' ? 'too_large' : 'bad_json' });
  }

  // Bots get a normal-looking reply and nothing is delivered.
  if (isSpam(body)) return send(res, 200, { ok: true });

  const result = validate(body);
  if (!result.ok) return send(res, 400, { ok: false, error: 'invalid', fields: result.errors });

  // Counted only for submissions that would be delivered, so a person fixing
  // validation errors is never locked out.
  const limit = rateLimiter.check(clientIp(req));
  if (!limit.allowed) return send(res, 429, { ok: false, error: 'rate_limited' }, { 'Retry-After': String(limit.retryAfter) });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error('[contact] delivery not configured: TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID missing');
    return send(res, 503, { ok: false, error: 'not_configured' });
  }

  try {
    const delivered = await sendToTelegram(formatMessage(result.data), { token, chatId });
    if (!delivered) {
      console.error('[contact] Telegram rejected the message');
      return send(res, 502, { ok: false, error: 'delivery_failed' });
    }
  } catch (err) {
    console.error(`[contact] Telegram request failed: ${err.name}`);
    return send(res, 502, { ok: false, error: 'delivery_failed' });
  }

  return send(res, 200, { ok: true });
}
