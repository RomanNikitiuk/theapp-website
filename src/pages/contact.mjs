import { esc, each } from '../lib/html.mjs';
import { pageHero } from '../partials/page-hero.mjs';
import { directContacts } from '../partials/blocks.mjs';

// The inquiry form is added in phase C; until then the verified direct
// channels are the way to get in touch.
export function render(ctx) {
  const { t } = ctx;
  const p = (k) => t(`pages.contact.${k}`);

  return `
${pageHero({ eyebrow: p('eyebrow'), h1: p('h1'), lead: p('lead') })}
<section class="section section--tight" aria-labelledby="direct-title">
  <div class="container">
    <div class="contact-layout">
      <div class="contact-main" id="contact-form-slot">
        <h2 id="direct-title" class="h3">${esc(p('directTitle'))}</h2>
        ${directContacts(t)}
      </div>
      <aside class="panel contact-aside" aria-labelledby="next-title">
        <h2 id="next-title" class="h3">${esc(p('nextTitle'))}</h2>
        <ol class="next-steps" role="list">
          ${each(p('next'), (s, i) => `<li><span class="step-num" aria-hidden="true">${i + 1}</span><div><h3 class="next-title">${esc(s.title)}</h3><p>${esc(s.text)}</p></div></li>`)}
        </ol>
      </aside>
    </div>
  </div>
</section>`;
}
