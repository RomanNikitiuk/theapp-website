// Every page of the site. `path` is the English URL; the Ukrainian URL is the
// same path under /uk. `page` is the module in src/pages that renders <main>.

export const routes = [
  { id: 'home', path: '/', page: 'home' },
  { id: 'ai', path: '/services/ai-solutions', page: 'service', service: 'ai' },
  { id: 'automation', path: '/services/automation', page: 'service', service: 'automation' },
  { id: 'web', path: '/services/web-development', page: 'service', service: 'web' },
  { id: 'mobile', path: '/services/mobile-development', page: 'service', service: 'mobile', showWork: true },
  { id: 'work', path: '/work', page: 'work' },
  { id: 'about', path: '/about', page: 'about' },
  { id: 'contact', path: '/contact', page: 'contact' },
  { id: 'privacy', path: '/privacy', page: 'privacy' },
];

export const serviceIds = ['ai', 'automation', 'web', 'mobile'];

/** Public URL path of a route in a language: '/', '/uk', '/work', '/uk/work' … */
export function routePath(route, lang) {
  if (lang === 'en') return route.path;
  return route.path === '/' ? '/uk' : `/uk${route.path}`;
}

/** File inside dist/ that serves a URL path (Vercel cleanUrls). */
export function outputFile(urlPath) {
  if (urlPath === '/') return 'index.html';
  if (urlPath === '/uk') return 'uk/index.html';
  return `${urlPath.slice(1)}.html`;
}

export function findRoute(id) {
  const r = routes.find((x) => x.id === id);
  if (!r) throw new Error(`Unknown route id: ${id}`);
  return r;
}
