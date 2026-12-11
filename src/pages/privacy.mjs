import { esc, each } from '../lib/html.mjs';
import { config } from '../config.mjs';
import { pageHero } from '../partials/page-hero.mjs';

// Draft policy describing the site's actual data flow. It must be reviewed by
// the owner (and a lawyer) before production — see the README checklist.
export function render(ctx) {
  const { t } = ctx;
  const p = (k) => t(`pages.privacy.${k}`);
  const { email } = config.contact;
  // Escape first, then turn the contact address into a mailto link.
  const text = (s) => esc(s).split(email).join(`<a href="mailto:${email}">${email}</a>`);

  return `
${pageHero({ eyebrow: p('eyebrow'), h1: p('h1'), lead: p('lead') })}
<section class="section section--tight" aria-label="${esc(p('h1'))}">
  <div class="container">
    <div class="prose">
      <p class="prose-meta">${esc(p('updated'))}</p>
      ${each(
        p('sections'),
        (s) => `
      <h2>${esc(s.title)}</h2>
      ${each(s.body, (para) => `<p>${text(para)}</p>`)}
      ${s.list ? `<ul>${each(s.list, (li) => `<li>${text(li)}</li>`)}</ul>` : ''}`,
      )}
    </div>
  </div>
</section>`;
}
