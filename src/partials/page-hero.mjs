import { esc, icon } from '../lib/html.mjs';

/**
 * Standard page hero: eyebrow, the page's single H1, lead and optional CTAs.
 * actions: [{ href, label, variant: 'primary'|'secondary', track? }]
 */
export function pageHero({ eyebrow, h1, lead, actions = [], extraClass = '' }) {
  const btns = actions
    .map(
      (a) =>
        `<a class="btn btn-${a.variant || 'primary'}" href="${a.href}"${a.track ? ` data-track="cta_click" data-track-label="${esc(a.track)}"` : ''}>${esc(a.label)}${a.variant === 'secondary' ? '' : icon('arrow', 18)}</a>`,
    )
    .join('');
  return `
<section class="page-hero${extraClass ? ` ${extraClass}` : ''}">
  <div class="container">
    ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}
    <h1 class="h1">${esc(h1)}</h1>
    ${lead ? `<p class="lead">${esc(lead)}</p>` : ''}
    ${btns ? `<div class="btn-row">${btns}</div>` : ''}
  </div>
</section>`;
}
