import { esc, each, icon } from '../lib/html.mjs';
import { serviceIds } from '../routes.mjs';
import { config } from '../config.mjs';
import { langSwitch } from './lang-switch.mjs';

export function footer(ctx) {
  const { t, href, year } = ctx;
  const { email, telegramUrl, telegramHandle } = config.contact;

  return `
<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <a class="brand" href="${href('home')}" aria-label="${esc(t('a11y.home'))}">TheApp<span class="brand-dot" aria-hidden="true"></span></a>
        <p class="footer-tagline">${esc(t('footer.tagline'))}</p>
      </div>
      <nav class="footer-col" aria-label="${esc(t('footer.servicesTitle'))}">
        <h2 class="footer-title">${esc(t('footer.servicesTitle'))}</h2>
        <ul>${each(serviceIds, (id) => `<li><a href="${href(id)}">${esc(t(`services.${id}.name`))}</a></li>`)}</ul>
      </nav>
      <nav class="footer-col" aria-label="${esc(t('footer.companyTitle'))}">
        <h2 class="footer-title">${esc(t('footer.companyTitle'))}</h2>
        <ul>
          <li><a href="${href('work')}">${esc(t('nav.work'))}</a></li>
          <li><a href="${href('about')}">${esc(t('nav.about'))}</a></li>
          <li><a href="${href('contact')}">${esc(t('nav.contact'))}</a></li>
          <li><a href="${href('privacy')}">${esc(t('nav.privacy'))}</a></li>
        </ul>
      </nav>
      <div class="footer-col">
        <h2 class="footer-title">${esc(t('footer.contactTitle'))}</h2>
        <ul>
          <li><a class="footer-contact" href="mailto:${email}">${icon('mail', 16)}<span>${email}</span></a></li>
          <li><a class="footer-contact" href="${telegramUrl}" target="_blank" rel="noopener">${icon('telegram', 16)}<span>@${telegramHandle}</span><span class="sr-only"> (${esc(t('a11y.newTab'))})</span></a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <p>© <span data-year>${year}</span> TheApp. ${esc(t('footer.rights'))}</p>
      ${langSwitch(ctx, 'lang-switch--footer')}
    </div>
  </div>
</footer>`;
}
