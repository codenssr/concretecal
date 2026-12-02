import { LOCALES, DEFAULT_LOCALE } from './locales.js';

const modules = import.meta.glob('./ui/*.json', { eager: true });
const ui = {};
for (const [file, mod] of Object.entries(modules)) {
  ui[file.match(/ui\/([a-z-]+)\.json$/)[1]] = mod.default;
}

// Deep merge. Arrays and strings from the locale replace English. Missing keys fall back to English.
const merge = (base, over) => {
  if (over === undefined || over === null) return base;
  if (Array.isArray(over) || typeof over !== 'object') return over;
  const out = { ...base };
  for (const key of Object.keys(over)) out[key] = merge(base?.[key], over[key]);
  return out;
};

export const enabled = LOCALES.filter((l) => ui[l.code]);
export const translated = enabled.filter((l) => l.code !== DEFAULT_LOCALE);
export const getUi = (code) => merge(ui[DEFAULT_LOCALE], ui[code] || {});
