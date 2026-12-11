import { pageHero } from '../partials/page-hero.mjs';

export function render(ctx) {
  const { t, href, route } = ctx;
  const p = (k) => t(`pages.${route.id}.${k}`);

  return pageHero({
    eyebrow: t(`services.${route.service}.name`),
    h1: p('h1'),
    lead: p('lead'),
    actions: [{ href: href('contact'), label: t('common.discussProject'), variant: 'primary', track: `service_${route.id}` }],
  });
}
