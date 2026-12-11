import { esc, each } from '../lib/html.mjs';
import { pageHero } from '../partials/page-hero.mjs';
import { directContacts } from '../partials/blocks.mjs';
import { contactForm } from '../partials/contact-form.mjs';

export function render(ctx) {
  const { t } = ctx;
  const p = (k) => t(`pages.contact.${k}`);

  return `
${pageHero({ eyebrow: p('eyebrow'), h1: p('h1'), lead: p('lead') })}
<section class="section section--tight" aria-labelledby="form-title">
  <div class="container">
    <div class="contact-layout">
      <div class="contact-main">
        ${contactForm(ctx)}
      </div>
      <aside class="contact-aside">
        <div class="panel">
          <h2 id="direct-title" class="h3">${esc(p('directTitle'))}</h2>
          ${directContacts(t)}
        </div>
        <div class="panel">
          <h2 id="next-title" class="h3">${esc(p('nextTitle'))}</h2>
          <ol class="next-steps" role="list">
            ${each(p('next'), (s, i) => `<li><span class="step-num" aria-hidden="true">${i + 1}</span><div><h3 class="next-title">${esc(s.title)}</h3><p>${esc(s.text)}</p></div></li>`)}
          </ol>
        </div>
      </aside>
    </div>
  </div>
</section>`;
}
