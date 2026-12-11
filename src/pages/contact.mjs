import { esc, icon } from '../lib/html.mjs';
import { config } from '../config.mjs';
import { pageHero } from '../partials/page-hero.mjs';

export function render(ctx) {
  const { t } = ctx;
  const p = (k) => t(`pages.contact.${k}`);
  const { email, telegramUrl, telegramHandle } = config.contact;

  return `
${pageHero({ eyebrow: p('eyebrow'), h1: p('h1'), lead: p('lead') })}
<section class="section section--tight" aria-labelledby="direct-title">
  <div class="container">
    <h2 id="direct-title" class="h3">${esc(p('directTitle'))}</h2>
    <ul class="contact-list" role="list">
      <li><a class="contact-item" href="mailto:${email}">${icon('mail')}<span><span class="contact-label">${esc(t('footer.email'))}</span><span class="contact-value">${email}</span></span></a></li>
      <li><a class="contact-item" href="${telegramUrl}" target="_blank" rel="noopener">${icon('telegram')}<span><span class="contact-label">Telegram</span><span class="contact-value">@${telegramHandle}</span></span><span class="sr-only"> (${esc(t('a11y.newTab'))})</span></a></li>
    </ul>
  </div>
</section>`;
}
