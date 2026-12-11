import { esc, each, icon } from '../lib/html.mjs';
import { pageHero } from '../partials/page-hero.mjs';
import { sectionHead, section, featureCards, checklist, processSteps, faq, projects, ctaBand } from '../partials/blocks.mjs';

// One template for the four service pages; all copy comes from pages.<id>.
export function render(ctx) {
  const { t, href, route } = ctx;
  const p = (k) => t(`pages.${route.id}.${k}`);

  const hero = pageHero({
    eyebrow: t(`services.${route.service}.name`),
    h1: p('h1'),
    lead: p('lead'),
    extraClass: 'page-hero--service',
    actions: [{ href: href('contact'), label: t('common.discussProject'), variant: 'primary', track: `service_${route.id}` }],
  });

  const problems = section({
    headId: 'problems-title',
    body: `
    ${sectionHead({ id: 'problems-title', title: p('problemsTitle') })}
    ${featureCards(p('problems'), { cols: 3, numbered: true })}`,
  });

  const deliverables = section({
    headId: 'deliverables-title',
    tone: 'surface',
    body: `
    <div class="split">
      <div>
        <h2 id="deliverables-title" class="h2">${esc(p('deliverablesTitle'))}</h2>
      </div>
      <div class="panel">${checklist(p('deliverables'))}</div>
    </div>`,
  });

  const approachItems = p('approach');
  const approach = section({
    headId: 'approach-title',
    body: `
    ${sectionHead({ id: 'approach-title', title: p('approachTitle'), lead: p('approachLead') })}
    ${featureCards(approachItems, { cols: approachItems.length === 4 ? 4 : 3 })}`,
  });

  const scenarios = section({
    headId: 'scenarios-title',
    tone: 'surface',
    body: `
    ${sectionHead({ id: 'scenarios-title', title: p('examplesTitle'), lead: t('pages.home.examplesLead') })}
    <ul class="card-grid card-grid--3" role="list">
      ${each(p('examples'), (ex) => `
      <li class="card example">
        <span class="badge">${esc(t('common.exampleLabel'))}</span>
        <h3 class="h3">${esc(ex.title)}</h3>
        <p>${esc(ex.text)}</p>
      </li>`)}
    </ul>`,
  });

  const process = section({
    headId: 'process-title',
    body: `
    ${sectionHead({ id: 'process-title', title: t('process.title'), lead: t('process.lead') })}
    ${processSteps(t)}`,
  });

  const work = route.showWork
    ? section({
        headId: 'work-title',
        tone: 'surface',
        body: `
    <div class="section-head section-head--split">
      <div>
        <h2 id="work-title" class="h2">${esc(p('workTitle'))}</h2>
        <p class="lead">${esc(p('workLead'))}</p>
      </div>
      <a class="btn btn-secondary" href="${href('work')}">${esc(t('common.seeAllWork'))}${icon('arrow', 18)}</a>
    </div>
    ${projects(t)}`,
      })
    : '';

  const faqSection = section({
    headId: 'faq-title',
    body: `
    <div class="split split--faq">
      ${sectionHead({ id: 'faq-title', title: t('common.faqTitle') })}
      ${faq(p('faq'))}
    </div>`,
  });

  return [hero, problems, deliverables, approach, scenarios, process, work, faqSection, ctaBand(ctx, { trackLabel: `service_${route.id}_final` })].join('\n');
}
