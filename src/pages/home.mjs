import { esc, each, icon } from '../lib/html.mjs';
import { serviceIds } from '../routes.mjs';
import { heroDemo } from '../partials/hero-demo.mjs';
import { sectionHead, section, featureCards, processSteps, faq, projects, examples, checklist, ctaBand } from '../partials/blocks.mjs';

// Section ids #services, #work, #process, #about and #contact are kept from
// the previous one-page site so old links still land in the right place.
export function render(ctx) {
  const { t, href } = ctx;
  const p = (k) => t(`pages.home.${k}`);

  const hero = `
<section class="hero" aria-labelledby="hero-title">
  <div class="container">
    <div class="hero-copy">
      <p class="eyebrow">${esc(p('eyebrow'))}</p>
      <h1 id="hero-title" class="h1">${esc(p('h1'))}</h1>
      <p class="lead">${esc(p('lead'))}</p>
      <div class="btn-row">
        <a class="btn btn-primary" href="${href('contact')}" data-track="cta_click" data-track-label="home_hero">${esc(p('ctaPrimary'))}${icon('arrow', 18)}</a>
        <a class="btn btn-secondary" href="#services">${esc(p('ctaSecondary'))}</a>
      </div>
    </div>
    ${heroDemo(t)}
  </div>
</section>

<section class="trust" aria-label="${esc(p('trustLabel'))}">
  <div class="container">
    <ul class="trust-list" role="list">
      ${each(p('trust'), (s) => `<li><span class="trust-value">${esc(s.value)}</span><span class="trust-label">${esc(s.label)}</span></li>`)}
    </ul>
  </div>
</section>`;

  const services = section({
    id: 'services',
    headId: 'services-title',
    body: `
    ${sectionHead({ id: 'services-title', eyebrow: p('servicesEyebrow'), title: p('servicesTitle'), lead: p('servicesLead') })}
    <ul class="card-grid card-grid--4" role="list">
      ${each(serviceIds, (id) => `
      <li class="card card--link service-card">
        <span class="card-icon">${icon(t(`services.${id}.icon`), 22)}</span>
        <h3 class="h3"><a class="card-link" href="${href(id)}" data-track="service_view" data-track-label="${id}">${esc(t(`services.${id}.name`))}</a></h3>
        <p class="card-benefit">${esc(t(`services.${id}.benefit`))}</p>
        <p>${esc(t(`services.${id}.short`))}</p>
        <span class="card-more" aria-hidden="true">${esc(t('common.learnMore'))}${icon('arrow', 16)}</span>
      </li>`)}
    </ul>`,
  });

  const outcomes = section({
    headId: 'outcomes-title',
    tone: 'surface',
    body: `
    ${sectionHead({ id: 'outcomes-title', eyebrow: p('outcomesEyebrow'), title: p('outcomesTitle'), lead: p('outcomesLead') })}
    ${featureCards(p('outcomes'), { cols: 3 })}`,
  });

  const solutions = section({
    headId: 'examples-title',
    body: `
    ${sectionHead({ id: 'examples-title', eyebrow: p('examplesEyebrow'), title: p('examplesTitle'), lead: p('examplesLead') })}
    ${examples(p('examples'), t, href)}`,
  });

  const work = section({
    id: 'work',
    headId: 'work-title',
    tone: 'surface',
    body: `
    <div class="section-head section-head--split">
      <div>
        <p class="eyebrow">${esc(p('workEyebrow'))}</p>
        <h2 id="work-title" class="h2">${esc(p('workTitle'))}</h2>
        <p class="lead">${esc(p('workLead'))}</p>
      </div>
      <a class="btn btn-secondary" href="${href('work')}">${esc(t('common.seeAllWork'))}${icon('arrow', 18)}</a>
    </div>
    ${projects(t)}`,
  });

  const process = section({
    id: 'process',
    headId: 'process-title',
    body: `
    ${sectionHead({ id: 'process-title', eyebrow: t('process.eyebrow'), title: t('process.title'), lead: t('process.lead') })}
    ${processSteps(t)}`,
  });

  const expertise = section({
    id: 'about',
    headId: 'about-title',
    tone: 'surface',
    body: `
    <div class="split">
      <div>
        <p class="eyebrow">${esc(p('expertiseEyebrow'))}</p>
        <h2 id="about-title" class="h2">${esc(p('expertiseTitle'))}</h2>
        ${each(p('expertiseText'), (para) => `<p class="body-lg">${esc(para)}</p>`)}
      </div>
      <div class="panel">
        ${checklist(p('expertiseList'))}
      </div>
    </div>`,
  });

  const faqSection = section({
    id: 'faq',
    headId: 'faq-title',
    body: `
    <div class="split split--faq">
      ${sectionHead({ id: 'faq-title', title: t('common.faqTitle') })}
      ${faq(p('faq'))}
    </div>`,
  });

  return [hero, services, outcomes, solutions, work, process, expertise, faqSection, ctaBand(ctx, { id: 'contact', withContacts: true, trackLabel: 'home_final' })].join('\n');
}
