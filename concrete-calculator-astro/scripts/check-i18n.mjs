// Content check: every locale file must match English key for key, stay within meta limits and leave no empty strings.
// Run with:  npm run check
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildGraph, metaDesc } from '../src/lib/schema.js';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/i18n/ui');
const load = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const en = load('en.json');
let errors = 0;
const fail = (msg) => { errors++; console.error('FAIL', msg); };

const compare = (a, b, where) => {
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return fail(`${where}: array length ${b?.length} (expected ${a.length})`);
    a.forEach((x, i) => compare(x, b[i], `${where}[${i}]`));
  } else if (a && typeof a === 'object') {
    for (const k of Object.keys(a)) compare(a[k], b?.[k], `${where}.${k}`);
    for (const k of Object.keys(b || {})) if (!(k in a)) fail(`${where}.${k}: unknown key`);
  } else if (typeof a === 'string') {
    if (typeof b !== 'string' || (!b.trim() && a.trim())) fail(`${where}: missing or empty`);
    const la = (a.match(/<a /g) || []).length, lb = (String(b).match(/<a /g) || []).length;
    if (la !== lb) fail(`${where}: link count ${lb} (expected ${la})`);
  }
};

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
for (const f of files) {
  const code = f.replace('.json', '');
  const d = load(f);
  if (code !== 'en') compare(en, d, code);
  if (d.meta.title.length > 60) fail(`${code}: title ${d.meta.title.length} > 60`);
  if (d.meta.description.length > 160) fail(`${code}: description ${d.meta.description.length} > 160`);
  if (metaDesc(d.meta.description) !== d.meta.description) fail(`${code}: description is trimmed at build`);
  console.log(`ok  ${code}  title ${d.meta.title.length}  description ${d.meta.description.length}  faq ${d.faq.groups.reduce((n, g) => n + g.items.length, 0)}`);
}

// Schema sanity: one graph, unique @id values, every reference resolves.
const site = JSON.parse(fs.readFileSync(path.join(dir, '../../data/site.json'), 'utf8'));
const g = buildGraph({ site, origin: 'https://www.example.com', tag: 'es', url: 'https://www.example.com/es/', path: '/es/', name: 'x', description: 'y',
  nav: [{ name: 'a', url: 'https://www.example.com/' }], faq: [{ q: 'q', a: 'a' }], app: { name: 'x', description: 'y' } });
const ids = g['@graph'].map((n) => n['@id']);
if (new Set(ids).size !== ids.length) fail('schema: duplicate @id');
const defs = new Set();
const refs = [];
(function walk(x) {
  if (Array.isArray(x)) return x.forEach(walk);
  if (x && typeof x === 'object') {
    const keys = Object.keys(x);
    if (keys.length === 1 && keys[0] === '@id') refs.push(x['@id']);
    else if (x['@id']) defs.add(x['@id']);
    Object.values(x).forEach(walk);
  }
})(g);
for (const r of refs) if (!defs.has(r)) fail(`schema: unresolved reference ${r}`);
console.log(`ok  schema  ${ids.length} entities, ${refs.length} references, all resolve`);

if (errors) { console.error(`${errors} problem(s)`); process.exit(1); }
console.log('All checks passed.');
