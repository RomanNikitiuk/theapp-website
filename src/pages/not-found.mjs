import { esc } from '../lib/html.mjs';

// Rendered once as dist/404.html. Vercel serves it for any language, so the
// message is shown in both English and Ukrainian.
export function render(ctx) {
  const { dicts } = ctx;
  const en = dicts.en.pages.notFound;
  const uk = dicts.uk.pages.notFound;
  return `
<section class="page-hero page-hero--center">
  <div class="container">
    <p class="eyebrow">404</p>
    <h1 class="h1">${esc(en.h1)}</h1>
    <p class="lead">${esc(en.lead)}</p>
    <p class="lead" lang="uk">${esc(uk.lead)}</p>
    <div class="btn-row btn-row--center">
      <a class="btn btn-primary" href="/">${esc(en.back)}</a>
      <a class="btn btn-secondary" href="/uk" lang="uk">${esc(uk.back)}</a>
    </div>
  </div>
</section>`;
}
