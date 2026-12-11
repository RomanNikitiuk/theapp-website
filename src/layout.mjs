import { esc } from './lib/html.mjs';
import { config } from './config.mjs';
import { header } from './partials/header.mjs';
import { footer } from './partials/footer.mjs';

/**
 * Full HTML document around a page's <main> content.
 * ctx.meta: { title, description } — localized and unique per page.
 */
export function layout(ctx, mainHtml) {
  const { lang, t, meta, canonical, alternates, assets, isRoot, jsonLd } = ctx;
  const ogLocale = t('lang.ogLocale');
  const ogAlt = lang === 'en' ? 'uk_UA' : 'en_US';

  const hreflang = alternates
    ? `
<link rel="alternate" hreflang="en" href="${alternates.en}">
<link rel="alternate" hreflang="uk" href="${alternates.uk}">
<link rel="alternate" hreflang="x-default" href="${alternates.en}">`
    : '';

  return `<!doctype html>
<html lang="${lang}" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
${meta.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">`}${hreflang}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${config.siteName}">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
${canonical ? `<meta property="og:url" content="${canonical}">` : ''}
<meta property="og:locale" content="${ogLocale}">
<meta property="og:locale:alternate" content="${ogAlt}">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${isRoot ? `<script src="${assets.langRedirect}"></script>` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${config.googleFontsHref}">
<link rel="stylesheet" href="${assets.css}">
<script src="${assets.js}" defer></script>
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
${header(ctx)}
<main id="main" tabindex="-1">
${mainHtml}
</main>
${footer(ctx)}
</body>
</html>
`;
}
