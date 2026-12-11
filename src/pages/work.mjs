import { esc } from '../lib/html.mjs';
import { pageHero } from '../partials/page-hero.mjs';
import { sectionHead, section, featureCards, projects, ctaBand } from '../partials/blocks.mjs';

export function render(ctx) {
  const { t } = ctx;
  const p = (k) => t(`pages.work.${k}`);

  return [
    pageHero({ eyebrow: p('eyebrow'), h1: p('h1'), lead: p('lead') }),
    section({
      headId: 'projects-title',
      body: `
    <h2 id="projects-title" class="sr-only">${esc(p('listTitle'))}</h2>
    ${projects(t)}`,
    }),
    section({
      headId: 'brings-title',
      tone: 'surface',
      body: `
    ${sectionHead({ id: 'brings-title', title: p('bringsTitle') })}
    ${featureCards(p('brings'), { cols: 3 })}`,
    }),
    ctaBand(ctx, { trackLabel: 'work_final' }),
  ].join('\n');
}
