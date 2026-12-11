// Contact form logic, kept apart from the HTTP handler so it can be tested.
// Files under api/_lib are not deployed as Vercel functions.

export const LIMITS = {
  name: 100,
  email: 254,
  company: 150,
  briefMin: 10,
  briefMax: 3000,
  bodyBytes: 20_000,
  minFillMs: 2500,
};

export const SERVICES = ['ai', 'automation', 'web', 'mobile', 'other'];
export const BUDGETS = ['under-5k', '5k-15k', '15k-50k', 'over-50k', 'not-sure'];
export const LANGS = ['en', 'uk'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const clean = (v) =>
  typeof v === 'string'
    ? v
        .replace(/\r\n?/g, '\n')
        // drop control characters except newline and tab
        .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')
        .trim()
    : '';

/**
 * Validate and normalise a submission.
 * Returns { ok: true, data } or { ok: false, errors: { field: code } }.
 * Codes: required, email, tooShort, tooLong, invalid.
 */
export function validate(input) {
  const src = input && typeof input === 'object' ? input : {};
  const data = {
    name: clean(src.name),
    email: clean(src.email).toLowerCase(),
    company: clean(src.company),
    service: clean(src.service),
    budget: clean(src.budget),
    brief: clean(src.brief),
    lang: LANGS.includes(src.lang) ? src.lang : 'en',
  };
  const errors = {};

  if (!data.name) errors.name = 'required';
  else if (data.name.length > LIMITS.name) errors.name = 'tooLong';

  if (!data.email) errors.email = 'required';
  else if (data.email.length > LIMITS.email) errors.email = 'tooLong';
  else if (!EMAIL_RE.test(data.email)) errors.email = 'email';

  if (data.company.length > LIMITS.company) errors.company = 'tooLong';
  if (data.service && !SERVICES.includes(data.service)) errors.service = 'invalid';
  if (data.budget && !BUDGETS.includes(data.budget)) errors.budget = 'invalid';

  if (!data.brief) errors.brief = 'required';
  else if (data.brief.length < LIMITS.briefMin) errors.brief = 'tooShort';
  else if (data.brief.length > LIMITS.briefMax) errors.brief = 'tooLong';

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}

/** Bot signals: hidden honeypot filled, or the form was submitted implausibly fast. */
export function isSpam(input) {
  const src = input && typeof input === 'object' ? input : {};
  if (typeof src.hp_field === 'string' && src.hp_field.trim() !== '') return true;
  const elapsed = Number(src.elapsed);
  return !Number.isFinite(elapsed) || elapsed < LIMITS.minFillMs;
}

/**
 * In-memory sliding-window rate limiter. Each serverless instance keeps its
 * own counters, so this is best-effort (the owner chose not to add a shared
 * store); the honeypot and timing check do most of the spam filtering.
 */
export function createRateLimiter({ max = 5, windowMs = 10 * 60_000, now = () => Date.now() } = {}) {
  const hits = new Map();
  return {
    check(key) {
      const t = now();
      const recent = (hits.get(key) || []).filter((ts) => t - ts < windowMs);
      if (recent.length >= max) {
        hits.set(key, recent);
        return { allowed: false, retryAfter: Math.ceil((windowMs - (t - recent[0])) / 1000) };
      }
      recent.push(t);
      hits.set(key, recent);
      // keep memory bounded on long-lived instances
      if (hits.size > 5000) for (const k of hits.keys()) { hits.delete(k); if (hits.size <= 4000) break; }
      return { allowed: true };
    },
    reset() {
      hits.clear();
    },
  };
}

const SERVICE_LABELS = { ai: 'AI Solutions', automation: 'Business Automation', web: 'Web Development', mobile: 'Mobile Development', other: 'Other' };
const BUDGET_LABELS = { 'under-5k': 'Under $5,000', '5k-15k': '$5,000–15,000', '15k-50k': '$15,000–50,000', 'over-50k': 'Over $50,000', 'not-sure': 'Not sure yet' };

/** Plain-text Telegram message (no parse_mode, so user text needs no escaping). */
export function formatMessage(d) {
  const lines = [
    'New inquiry — TheApp website',
    '',
    `Name: ${d.name}`,
    `Email: ${d.email}`,
    d.company ? `Company: ${d.company}` : null,
    d.service ? `Service: ${SERVICE_LABELS[d.service]}` : null,
    d.budget ? `Budget: ${BUDGET_LABELS[d.budget]}` : null,
    `Language: ${d.lang.toUpperCase()}`,
    '',
    'Brief:',
    d.brief,
  ].filter((l) => l !== null);
  // Telegram's limit is 4096 characters; fields are capped well below that.
  return lines.join('\n').slice(0, 4096);
}

/** Deliver to Telegram. Resolves true only when Telegram confirms ok: true. */
export async function sendToTelegram(text, { token, chatId, fetchImpl = fetch, timeoutMs = 8000 }) {
  const res = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) return false;
  const json = await res.json().catch(() => null);
  return Boolean(json && json.ok === true);
}
