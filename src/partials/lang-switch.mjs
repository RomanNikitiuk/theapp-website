import { esc } from '../lib/html.mjs';

// EN/UA switch that keeps the visitor on the same page in the other language.
// data-lang-choice lets site.js remember a manual choice (overrides auto-detect).
export function langSwitch(ctx, extraClass = '') {
  const { t, lang, altHref } = ctx;
  const item = (code, label, name) => {
    const active = code === lang;
    const target = active ? ctx.selfHref : altHref;
    return `<a class="lang-link" href="${target}" lang="${code}" hreflang="${code}" data-lang-choice="${code}" aria-label="${esc(name)}"${active ? ' aria-current="true"' : ''}>${label}</a>`;
  };
  return `<div class="lang-switch${extraClass ? ` ${extraClass}` : ''}" role="group" aria-label="${esc(t('a11y.language'))}">${item('en', 'EN', 'English')}${item('uk', 'UA', 'Українська')}</div>`;
}
