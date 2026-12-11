import { esc, each } from '../lib/html.mjs';
import { pageHero } from '../partials/page-hero.mjs';
import { sectionHead, section, featureCards, processSteps, ctaBand } from '../partials/blocks.mjs';

// Studio expertise and way of working. Deliberately no personal profile.
export function render(ctx) {
  const { t } = ctx;
  const p = (k) => t(`pages.about.${k}`);

  const stats = `
<section class="trust trust--flush" aria-label="${esc(t('pages.home.trustLabel'))}">
  <div class="container">
    <ul class="trust-list" role="list">
      ${each(t('pages.home.trust'), (s) => `<li><span class="trust-value">${esc(s.value)}</span><span class="trust-label">${esc(s.label)}</span></li>`)}
    </ul>
  </div>
</section>`;

  return [
    pageHero({ eyebrow: p('eyebrow'), h1: p('h1'), lead: p('lead') }),
    stats,
    section({
      headId: 'principles-title',
      body: `
    ${sectionHead({ id: 'principles-title', title: p('principlesTitle') })}
    ${featureCards(p('principles'), { cols: 4 })}`,
    }),
    section({
      headId: 'expertise-title',
      tone: 'surface',
      body: `
    <div class="split">
      <div>
        <h2 id="expertise-title" class="h2">${esc(p('expertiseTitle'))}</h2>
        <p class="body-lg">${esc(p('expertiseLead'))}</p>
      </div>
      <dl class="spec-list">
        ${each(p('expertise'), (row) => `<div><dt>${esc(row.k)}</dt><dd>${esc(row.v)}</dd></div>`)}
      </dl>
    </div>`,
    }),
    section({
      headId: 'domains-title',
      body: `
    ${sectionHead({ id: 'domains-title', title: p('domainsTitle') })}
    <ul class="chips" role="list">${each(p('domains'), (d) => `<li>${esc(d)}</li>`)}</ul>`,
    }),
    section({
      headId: 'process-title',
      tone: 'surface',
      body: `
    ${sectionHead({ id: 'process-title', title: t('process.title'), lead: t('process.lead') })}
    ${processSteps(t)}`,
    }),
    ctaBand(ctx, { trackLabel: 'about_final' }),
  ].join('\n');
}
