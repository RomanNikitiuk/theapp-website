// Reusable content blocks. Every block takes already-translated data and
// returns HTML; headings get ids so sections can be labelled.
import { esc, each, icon } from '../lib/html.mjs';
import { config } from '../config.mjs';
import { contactForm } from './contact-form.mjs';

/** Section heading group. `level` lets nested blocks use h3. */
export function sectionHead({ id, eyebrow, title, lead, center = false }) {
  return `
    <div class="section-head${center ? ' section-head--center' : ''}">
      ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}
      <h2 id="${id}" class="h2">${esc(title)}</h2>
      ${lead ? `<p class="lead">${esc(lead)}</p>` : ''}
    </div>`;
}

/** Section wrapper with an accessible name from its heading. */
export function section({ id, headId, tone = '', body }) {
  return `
<section${id ? ` id="${id}"` : ''} class="section${tone ? ` section--${tone}` : ''}" aria-labelledby="${headId}">
  <div class="container">${body}
  </div>
</section>`;
}

/** Simple cards: [{ title, text, icon? }] */
export function featureCards(items, { cols = 3, numbered = false } = {}) {
  return `
    <ul class="card-grid card-grid--${cols}" role="list">
      ${each(
        items,
        (it, i) => `
      <li class="card">
        ${it.icon ? `<span class="card-icon">${icon(it.icon, 22)}</span>` : ''}
        ${numbered ? `<span class="card-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>` : ''}
        <h3 class="h3">${esc(it.title)}</h3>
        <p>${esc(it.text)}</p>
      </li>`,
      )}
    </ul>`;
}

/** Checklist: ['…', '…'] */
export function checklist(items) {
  return `
    <ul class="checklist" role="list">
      ${each(items, (it) => `<li>${icon('check', 18)}<span>${esc(it)}</span></li>`)}
    </ul>`;
}

/** Four-step process from the shared dictionary. */
export function processSteps(t) {
  const steps = t('process.steps');
  return `
    <ol class="steps" role="list">
      ${each(
        steps,
        (s, i) => `
      <li class="step">
        <span class="step-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <h3 class="h3">${esc(s.title)}</h3>
        <p>${esc(s.text)}</p>
      </li>`,
      )}
    </ol>`;
}

/** FAQ as native disclosure widgets (keyboard and screen-reader friendly). */
export function faq(items) {
  return `
    <div class="faq">
      ${each(
        items,
        (q) => `
      <details class="faq-item">
        <summary><span>${esc(q.q)}</span>${icon('plus', 20)}</summary>
        <div class="faq-answer"><p>${esc(q.a)}</p></div>
      </details>`,
      )}
    </div>`;
}

/** Engineering experience cards. Project names are not translated. */
export function projects(t, { limit } = {}) {
  const list = t('work.projects');
  const shown = limit ? list.slice(0, limit) : list;
  return `
    <ul class="project-grid" role="list">
      ${each(
        shown,
        (p) => `
      <li class="project project--${p.tone}">
        <p class="project-tag">${esc(p.tag)}</p>
        <h3 class="project-name">${esc(p.name)}</h3>
        <p class="project-text">${esc(p.text)}</p>
      </li>`,
      )}
    </ul>
    <p class="note">${esc(t('work.note'))}</p>`;
}

/** Illustrative solution scenarios, clearly labelled as examples. */
export function examples(items, t, href) {
  return `
    <ul class="card-grid card-grid--3" role="list">
      ${each(
        items,
        (ex) => `
      <li class="card example${ex.service ? ' card--link' : ''}">
        <span class="badge">${esc(t('common.exampleLabel'))}</span>
        <h3 class="h3">${ex.service ? `<a class="card-link" href="${href(ex.service)}">${esc(ex.title)}</a>` : esc(ex.title)}</h3>
        <p>${esc(ex.text)}</p>
        ${ex.flow ? `<ol class="mini-flow" role="list">${each(ex.flow, (f) => `<li>${esc(f)}</li>`)}</ol>` : ''}
        ${ex.service ? `<span class="card-more" aria-hidden="true">${esc(t(`services.${ex.service}.name`))}${icon('arrow', 16)}</span>` : ''}
      </li>`,
      )}
    </ul>`;
}

/** Direct, verified contact channels. */
export function directContacts(t, { dark = false } = {}) {
  const { email, telegramUrl, telegramHandle } = config.contact;
  return `
    <ul class="contact-list${dark ? ' contact-list--dark' : ''}" role="list">
      <li><a class="contact-item" href="mailto:${email}" data-track="cta_click" data-track-label="email">${icon('mail')}<span><span class="contact-label">${esc(t('footer.email'))}</span><span class="contact-value">${email}</span></span></a></li>
      <li><a class="contact-item" href="${telegramUrl}" target="_blank" rel="noopener" data-track="cta_click" data-track-label="telegram">${icon('telegram')}<span><span class="contact-label">Telegram</span><span class="contact-value">@${telegramHandle}</span></span><span class="sr-only"> (${esc(t('a11y.newTab'))})</span></a></li>
    </ul>`;
}

/** Dark closing call to action, used at the end of most pages. */
export function ctaBand(ctx, { id = 'cta', withForm = false, trackLabel = 'cta_band' } = {}) {
  const { t, href } = ctx;
  const headId = `${id}-title`;
  return `
<section id="${id}" class="section section--cta" aria-labelledby="${headId}">
  <div class="container">
    <div class="cta-band${withForm ? ' cta-band--form' : ''}">
      <div class="cta-copy">
        <h2 id="${headId}" class="h2">${esc(t('cta.title'))}</h2>
        <p class="lead">${esc(t('cta.lead'))}</p>
        ${
          withForm
            ? `<div class="cta-contacts"><p class="cta-contacts-title">${esc(t('cta.direct'))}</p>${directContacts(t, { dark: true })}</div>`
            : `<div class="btn-row"><a class="btn btn-primary" href="${href('contact')}" data-track="cta_click" data-track-label="${esc(trackLabel)}">${esc(t('common.discussProject'))}${icon('arrow', 18)}</a></div>`
        }
      </div>
      ${withForm ? contactForm(ctx) : ''}
    </div>
  </div>
</section>`;
}
