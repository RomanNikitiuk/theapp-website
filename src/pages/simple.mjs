import { pageHero } from '../partials/page-hero.mjs';

// Work, About and Privacy share this hero-only template until phase B fills them in.
export function render(ctx) {
  const { t, route } = ctx;
  const p = (k) => t(`pages.${route.id}.${k}`);
  return pageHero({ eyebrow: p('eyebrow'), h1: p('h1'), lead: p('lead') });
}
