import { esc, each, icon } from '../lib/html.mjs';
import { config } from '../config.mjs';

const SERVICES = ['ai', 'automation', 'web', 'mobile', 'other'];
const BUDGETS = ['under-5k', '5k-15k', '15k-50k', 'over-50k', 'not-sure'];

/**
 * Inquiry form. Submitted by site.js with fetch to /api/contact; success is
 * shown only after the server confirms delivery. One form per page.
 */
export function contactForm(ctx) {
  const { t, href, lang } = ctx;
  const f = (k) => t(`form.${k}`);
  const { email } = config.contact;
  const id = (name) => `cf-${name}`;

  const label = (name, text, { required = false, hint = '' } = {}) =>
    `<label class="field-label" for="${id(name)}">${esc(text)}${
      required ? '<span class="req" aria-hidden="true"> *</span>' : ` <span class="opt">(${esc(f('optional'))})</span>`
    }</label>${hint ? `<p class="field-hint" id="${id(name)}-hint">${esc(hint)}</p>` : ''}`;

  const describedBy = (name, hint = false) => `${hint ? `${id(name)}-hint ` : ''}${id(name)}-error`;
  const error = (name) => `<p class="field-error" id="${id(name)}-error" data-error-for="${name}" hidden></p>`;

  const messages = {
    ...t('form.errors'),
    successText: f('successText'),
    sending: f('sending'),
    email,
  };

  const privacy = esc(f('privacy')).replace(
    '{link}',
    `<a href="${href('privacy')}">${esc(f('privacyLink'))}</a>`,
  );

  return `
<div class="form-card" data-form-root>
  <form class="contact-form" action="/api/contact" method="post" novalidate aria-labelledby="form-title" data-contact-form data-lang="${lang}" data-messages="${esc(JSON.stringify(messages))}">
    <div class="form-head">
      <h2 class="h3" id="form-title">${esc(f('title'))}</h2>
      <p class="form-lead">${esc(f('lead'))}</p>
    </div>

    <div class="form-grid">
      <div class="field" data-field="name">
        ${label('name', f('name'), { required: true })}
        <input id="${id('name')}" name="name" type="text" autocomplete="name" required maxlength="100" aria-describedby="${describedBy('name')}">
        ${error('name')}
      </div>
      <div class="field" data-field="email">
        ${label('email', f('email'), { required: true })}
        <input id="${id('email')}" name="email" type="email" inputmode="email" autocomplete="email" spellcheck="false" required maxlength="254" aria-describedby="${describedBy('email')}">
        ${error('email')}
      </div>
      <div class="field" data-field="company">
        ${label('company', f('company'))}
        <input id="${id('company')}" name="company" type="text" autocomplete="organization" maxlength="150" aria-describedby="${describedBy('company')}">
        ${error('company')}
      </div>
      <div class="field" data-field="service">
        ${label('service', f('service'))}
        <div class="select">
          <select id="${id('service')}" name="service" aria-describedby="${describedBy('service')}">
            <option value="">${esc(f('servicePlaceholder'))}</option>
            ${each(SERVICES, (s) => `<option value="${s}">${esc(t(`form.serviceOptions.${s}`))}</option>`)}
          </select>
          ${icon('chevron', 18)}
        </div>
        ${error('service')}
      </div>
      <div class="field field--full" data-field="budget">
        ${label('budget', f('budget'))}
        <div class="select">
          <select id="${id('budget')}" name="budget" aria-describedby="${describedBy('budget')}">
            <option value="">${esc(f('budgetPlaceholder'))}</option>
            ${each(BUDGETS, (b) => `<option value="${b}">${esc(t(`form.budgetOptions.${b}`))}</option>`)}
          </select>
          ${icon('chevron', 18)}
        </div>
        ${error('budget')}
      </div>
      <div class="field field--full" data-field="brief">
        ${label('brief', f('brief'), { required: true, hint: f('briefHint') })}
        <textarea id="${id('brief')}" name="brief" rows="6" required minlength="10" maxlength="3000" aria-describedby="${describedBy('brief', true)}"></textarea>
        ${error('brief')}
      </div>
    </div>

    <div class="hp" aria-hidden="true">
      <label for="${id('hp')}">${esc(f('honeypot'))}</label>
      <input id="${id('hp')}" name="hp_field" type="text" tabindex="-1" autocomplete="off">
    </div>

    <div class="form-status" role="alert" data-form-status hidden></div>

    <div class="form-foot">
      <button class="btn btn-primary" type="submit" data-submit>
        <span data-submit-label>${esc(f('submit'))}</span>${icon('arrow', 18)}
      </button>
      <p class="form-privacy">${privacy}</p>
    </div>
    <noscript><p class="form-noscript">${esc(f('noscript')).replace('{email}', `<a href="mailto:${email}">${email}</a>`)}</p></noscript>
  </form>

  <div class="form-success" data-form-success tabindex="-1" hidden>
    <span class="form-success-icon">${icon('check', 24)}</span>
    <h2 class="h3">${esc(f('successTitle'))}</h2>
    <p data-success-text></p>
  </div>
</div>`;
}
