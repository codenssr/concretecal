// Builds src/data/pages.json from the calculator engine (src/scripts/calculator.js).
// Run with:  npm run gen   (the build script runs it automatically)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(root, 'src/scripts/calculator.js'), 'utf8');

// Minimal browser stand-ins so the engine can run in Node.
const els = {};
const mk = () => new Proxy({ style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } }, addEventListener() {}, querySelectorAll: () => [], setAttribute() {}, insertAdjacentHTML() {} }, {});
globalThis.document = { addEventListener() {}, getElementById: (id) => els[id] || (els[id] = mk()), body: mk(), documentElement: mk(), head: { appendChild() {} }, createElement: () => mk(), querySelector: () => mk() };
globalThis.location = { hash: '', href: 'https://example.com/' };
globalThis.addEventListener = () => {};
globalThis.matchMedia = () => ({ matches: false });
globalThis.requestAnimationFrame = () => 0;
globalThis.cancelAnimationFrame = () => {};
globalThis.scrollTo = () => {};

const E = new Function('"use strict";' + src + ';return { SLUG, MODES, STATIC, GRP, subHtml, cap };')();

const fix = (h) => h.replace(/href="#([a-z0-9-]*)"/g, (m, s) => (s === '' ? 'href="/"' : E.SLUG[s] || E.STATIC[s] ? `href="/${s}/"` : m));
const strip = (h) => h.replace(/<[^>]+>/g, '');
const slugOf = (kw) => kw.replace(/ ?concrete calculator ?/, '').replace(/ /g, '-');

const pages = [];
for (const [slug, k] of Object.entries(E.SLUG)) {
  const m = E.MODES[k];
  const html = fix(E.subHtml(k, m));
  const h1 = E.cap(m.kw);
  pages.push({
    kind: 'tool', slug, h1, title: h1, description: m.d, html,
    ld: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebApplication', name: h1, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', description: m.d, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } },
        { '@type': 'FAQPage', mainEntity: m.qa.map((x) => ({ '@type': 'Question', name: strip(x[0]), acceptedAnswer: { '@type': 'Answer', text: strip(x[1]) } })) },
      ],
    },
  });
}
for (const [slug, sp] of Object.entries(E.STATIC)) {
  pages.push({ kind: 'static', slug, h1: sp.t, title: sp.t + ' | concrete calculator', description: sp.d, html: fix(sp.h) });
}
const groups = E.GRP.map(([title, ks]) => ({ title, links: ks.map((kw) => ({ slug: slugOf(kw), label: E.cap(kw) })) }));

fs.writeFileSync(path.join(root, 'src/data/pages.json'), JSON.stringify({ pages, groups }, null, 1));
console.log(`Wrote ${pages.length} pages and ${groups.length} groups to src/data/pages.json`);
