import { esc, each, icon } from '../lib/html.mjs';

// Decorative product composition for the home hero. Synthetic data only,
// labelled "Demo"; nothing in it is interactive. Screen readers get one
// caption instead of the decorative contents.
export function heroDemo(t) {
  const d = (k) => t(`demo.${k}`);
  const flowIcons = ['users', 'layers', 'spark', 'bell'];

  return `
<figure class="hero-demo" aria-labelledby="demo-caption">
  <figcaption id="demo-caption" class="sr-only">${esc(d('caption'))}</figcaption>
  <div class="demo-grid" aria-hidden="true">
    <div class="demo-panel demo-chat">
      <div class="demo-head">
        <span class="demo-avatar">${icon('spark', 16)}</span>
        <span><span class="demo-title">${esc(d('chatTitle'))}</span><span class="demo-sub">${esc(d('chatStatus'))}</span></span>
        <span class="badge badge--demo">${esc(t('common.demoLabel'))}</span>
      </div>
      <div class="demo-messages">
        ${each(d('messages'), (m) => `<p class="msg msg--${m.from}">${esc(m.text)}</p>`)}
        <p class="msg msg--bot msg--typing"><span></span><span></span><span></span></p>
      </div>
    </div>

    <div class="demo-side">
      <div class="demo-panel demo-flow">
        <div class="demo-head"><span class="demo-title">${esc(d('flowTitle'))}</span><span class="demo-live">${esc(d('flowStatus'))}</span></div>
        <ol class="flow">
          ${each(d('flow'), (step, i) => `<li class="flow-step"><span class="flow-icon">${icon(flowIcons[i], 16)}</span><span>${esc(step)}</span></li>`)}
        </ol>
      </div>

      <div class="demo-panel demo-dash">
        <div class="demo-head"><span class="demo-title">${esc(d('dashTitle'))}</span></div>
        <div class="dash-stats">
          ${each(d('stats'), (s) => `<div class="dash-stat"><span class="dash-value">${esc(s.value)}</span><span class="dash-label">${esc(s.label)}</span></div>`)}
        </div>
        <div class="dash-bars">${'<span></span>'.repeat(7)}</div>
      </div>
    </div>
  </div>
</figure>`;
}
