// Site-wide settings. Contact details here are the only verified channels —
// do not add new ones (corporate email, social profiles) until the owner confirms them.

export const config = {
  // Absolute origin used for canonical / hreflang / sitemap / Open Graph.
  // Override at build time: SITE_URL=https://example.com npm run build
  siteUrl: (process.env.SITE_URL || 'https://theapp.io').replace(/\/+$/, ''),
  siteName: 'TheApp',
  defaultLang: 'en',
  langs: ['en', 'uk'],
  contact: {
    email: 'roman.nikitiuk@gmail.com',
    telegramHandle: 'romannikitiuk',
    telegramUrl: 'https://t.me/romannikitiuk',
  },
  googleFontsHref: 'https://fonts.googleapis.com/css2?family=Inter:wght@400..700&display=swap',
};
