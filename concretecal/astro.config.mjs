import fs from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { LOCALES, DEFAULT_LOCALE } from './src/i18n/locales.js';

// A locale is live when src/i18n/ui/<code>.json exists.
const live = LOCALES.filter((l) => fs.existsSync(new URL(`./src/i18n/ui/${l.code}.json`, import.meta.url)));

// Replace with your real domain before building. Also update public/robots.txt, public/llms.txt.
export default defineConfig({
  site: 'https://www.concretecal.com',
  output: 'static',
  trailingSlash: 'always',
  // Fallback redirects. Use public/_redirects for real 301 responses on Netlify or Cloudflare Pages.
  redirects: {
    '/about-us': '/about/',
    '/contact-us': '/contact/',
    '/terms': '/terms-and-conditions/',
    '/privacy': '/privacy-policy/',
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
      i18n: {
        defaultLocale: DEFAULT_LOCALE,
        locales: Object.fromEntries(live.map((l) => [l.code, l.code])),
      },
    }),
  ],
});
