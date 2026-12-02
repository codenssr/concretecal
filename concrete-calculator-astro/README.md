# concrete calculator (Astro)

Static Astro site with 34 calculators, 6 policy pages and a home page. Each page has its own address, such as `/for-slab/`.

## Run it

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # writes the site to dist/
npm run preview
```

## Languages

The home page exists in every language that has a file in `src/i18n/ui/`. Today that is `en` (default, no prefix), `es`, `fr`, `de`, `it`, `pt` and `ar` (for example `/de/`).

To add a language:

1. Copy `src/i18n/ui/en.json` to `src/i18n/ui/<code>.json` (for example `de.json`) and translate every value. Keep the keys, the number of list items and the `<a href>` links.
2. Run `npm run check`. It compares the new file with English and checks title and description length.
3. Run `npm run build`. The page, the hreflang tags, the language switcher and the sitemap entries appear on their own.

The other 11 target languages (hi, ru, bn, ja, ko, ms, pl, id, bg, tr, sv) are set up in `src/i18n/locales.js`. They go live when their JSON file exists. Arabic already uses right-to-left layout.

Only the home page is translated. The calculator panel on translated home pages stays in English.

## Before you publish

1. Open `astro.config.mjs` and set `site` to your real domain. Do the same in `public/robots.txt`.
2. Open `src/scripts/calculator.js`, find the `CONTACT` constant and set it to the production email. Then run `npm run gen`.
3. Keep the production domain in `astro.config.mjs`, `public/robots.txt`, and `public/llms.txt` in sync.
4. Add your Google, Bing or Yandex verification codes and social profile links in `src/data/site.json`.
5. For a contact form that sends messages, create a form endpoint (Formspree, Netlify Forms or similar) and put its URL in `FORM_ENDPOINT` in `src/scripts/calculator.js`. Without it, the form opens the visitor's email app.
6. On Netlify or Cloudflare Pages, `public/_redirects` gives real 301 redirects from `/about-us/`, `/contact-us/`, `/terms/` and `/privacy/`.
7. Add `public/ads.txt` after Google AdSense approves the site.

## How it is built

| Path | Purpose |
|---|---|
| `src/layouts/Base.astro` | Page shell: head tags, canonical link, JSON-LD, header, footer |
| `src/components/Header.astro`, `Footer.astro` | Navigation and legal links |
| `src/components/ToolApp.astro` | Calculator panel, preview and result cards |
| `src/pages/index.astro` | Home page |
| `src/pages/[slug].astro` | Every calculator and policy page, from `src/data/pages.json` |
| `src/data/pages.json` | Page text, formulas, charts and FAQs (generated) |
| `src/data/home.html` | Home page text and FAQ section |
| `src/scripts/calculator.js` | The calculator engine that runs in the browser |
| `scripts/generate-data.mjs` | Rebuilds `pages.json` from the engine |
| `scripts/check-i18n.mjs` | Checks translations and the JSON-LD graph (`npm run check`) |
| `src/i18n/` | Locale list, translation files and language helpers |
| `src/lib/schema.js` | Builds one connected JSON-LD graph per page |
| `src/styles/global.css` | All styles |

After you change calculator settings, text or FAQs in `calculator.js`, run `npm run gen` (or `npm run build`, which runs it first).
