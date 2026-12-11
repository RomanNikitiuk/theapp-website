import { esc, each, icon } from '../lib/html.mjs';
import { serviceIds } from '../routes.mjs';
import { pageHero } from '../partials/page-hero.mjs';

export function render(ctx) {
  const { t, href } = ctx;
  const p = (k) => t(`pages.home.${k}`);

  return `
${pageHero({
  eyebrow: p('eyebrow'),
  h1: p('h1'),
  lead: p('lead'),
  extraClass: 'page-hero--home',
  actions: [
    { href: href('contact'), label: p('ctaPrimary'), variant: 'primary', track: 'home_hero' },
    { href: '#services', label: p('ctaSecondary'), variant: 'secondary' },
  ],
})}

<section id="services" class="section" aria-labelledby="services-title">
  <div class="container">
    <div class="section-head">
      <h2 id="services-title" class="h2">${esc(p('servicesTitle'))}</h2>
    </div>
    <ul class="card-grid card-grid--4" role="list">
      ${each(serviceIds, (id) => `
      <li class="card card--link">
        <span class="card-icon">${icon(t(`services.${id}.icon`), 22)}</span>
        <h3 class="h3"><a class="card-link" href="${href(id)}">${esc(t(`services.${id}.name`))}</a></h3>
        <p>${esc(t(`services.${id}.short`))}</p>
        <span class="card-more" aria-hidden="true">${esc(t('common.learnMore'))}${icon('arrow', 16)}</span>
      </li>`)}
    </ul>
  </div>
</section>`;
}
