import { esc, each, icon } from '../lib/html.mjs';
import { serviceIds } from '../routes.mjs';
import { langSwitch } from './lang-switch.mjs';

export function header(ctx) {
  const { t, href, route } = ctx;
  const current = (id) => (route.id === id ? ' aria-current="page"' : '');
  const inServices = serviceIds.includes(route.id);

  return `
<a class="skip-link" href="#main">${esc(t('a11y.skip'))}</a>
<header class="site-header" data-header>
  <div class="container header-inner">
    <a class="brand" href="${href('home')}" aria-label="${esc(t('a11y.home'))}">TheApp<span class="brand-dot" aria-hidden="true"></span></a>

    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" data-nav-toggle
      data-label-open="${esc(t('a11y.openMenu'))}" data-label-close="${esc(t('a11y.closeMenu'))}">
      <span class="sr-only" data-nav-toggle-label>${esc(t('a11y.openMenu'))}</span>
      <span class="nav-toggle-bars" aria-hidden="true"></span>
    </button>

    <nav id="site-nav" class="site-nav" aria-label="${esc(t('a11y.mainNav'))}" data-nav>
      <ul class="nav-list">
        <li class="nav-item has-dropdown" data-dropdown>
          <button class="nav-link dropdown-toggle${inServices ? ' is-active' : ''}" type="button" aria-expanded="false" aria-controls="services-menu" data-dropdown-toggle>
            ${esc(t('nav.services'))}${icon('chevron', 16)}
          </button>
          <ul id="services-menu" class="dropdown" data-dropdown-menu>
            ${each(serviceIds, (id) => `
            <li>
              <a class="dropdown-link" href="${href(id)}"${current(id)}>
                <span class="dropdown-icon">${icon(t(`services.${id}.icon`))}</span>
                <span class="dropdown-text">
                  <span class="dropdown-title">${esc(t(`services.${id}.name`))}</span>
                  <span class="dropdown-desc">${esc(t(`services.${id}.short`))}</span>
                </span>
              </a>
            </li>`)}
          </ul>
        </li>
        <li class="nav-item"><a class="nav-link" href="${href('work')}"${current('work')}>${esc(t('nav.work'))}</a></li>
        <li class="nav-item"><a class="nav-link" href="${href('about')}"${current('about')}>${esc(t('nav.about'))}</a></li>
      </ul>
      <div class="nav-actions">
        ${langSwitch(ctx)}
        <a class="btn btn-primary btn-sm" href="${href('contact')}" data-track="cta_click" data-track-label="header">${esc(t('nav.cta'))}</a>
      </div>
    </nav>
  </div>
</header>`;
}
