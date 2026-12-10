// Title case for English headings ("Concrete Calculator for Slab").
// Small words stay lowercase unless first or last; units, numbers and words
// that already contain capitals (C20, PSI, yd³) are left as written.

const SMALL = new Set([
  'a', 'an', 'the', 'and', 'but', 'or', 'nor', 'for', 'so', 'yet',
  'as', 'at', 'by', 'in', 'of', 'off', 'on', 'per', 'to', 'up', 'via', 'vs', 'vs.',
]);
const UNITS = new Set([
  'mm', 'cm', 'm', 'm²', 'm³', 'km', 'ft', 'ft²', 'ft³', 'yd', 'yd²', 'yd³',
  'kg', 'lb', 'lbs', 'psi', 'mpa', 'ml',
]);

const capFirst = (w) => w.replace(/\p{Ll}/u, (c) => c.toUpperCase());

function fixWord(word, force) {
  const m = word.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}³²]*)$/u);
  const [, pre, core, post] = m;
  if (!core) return word;
  if (/[.@]/.test(core)) return word; // emails and domains
  if (!force && SMALL.has(core.toLowerCase())) return word;
  // Each part of a hyphenated word is cased on its own (L-Shape, Water-Cement, 4-Inch).
  const fix = (seg) => {
    const lower = seg.toLowerCase();
    // Leave mixed-case parts, units and numbers alone.
    if (seg !== lower || /^\d/.test(seg) || UNITS.has(lower)) return seg;
    return capFirst(seg);
  };
  return pre + core.split('-').map(fix).join('-') + post;
}

export function titleCase(text) {
  if (!text) return text;
  const parts = text.split(/(\s+)/);
  const words = parts.map((p, i) => ({ p, i })).filter(({ p }) => p.trim());
  const first = words[0]?.i;
  const last = words[words.length - 1]?.i;
  let afterColon = false;
  return parts
    .map((p, i) => {
      if (!p.trim()) return p;
      const out = fixWord(p, i === first || i === last || afterColon);
      afterColon = /[:?!]$/.test(p);
      return out;
    })
    .join('');
}

// Title-case the text inside every <h1>–<h4> of an HTML string, leaving tags untouched.
export function titleCaseHeadings(html) {
  if (!html) return html;
  return html.replace(/(<h([1-4])\b[^>]*>)([\s\S]*?)(<\/h\2>)/gi, (_, open, _l, inner, close) => {
    // Title-case the text between tags as one phrase so first/last-word rules apply to the whole heading.
    const tokens = inner.split(/(<[^>]+>)/);
    const text = tokens.filter((t) => !t.startsWith('<')).join('\u0000');
    const cased = titleCase(text).split('\u0000');
    let k = 0;
    return open + tokens.map((t) => (t.startsWith('<') ? t : cased[k++])).join('') + close;
  });
}

// Title-case the text inside every <a> of an HTML string, leaving tags untouched.
export function titleCaseLinks(html) {
  if (!html) return html;
  return html.replace(/(<a\b[^>]*>)([\s\S]*?)(<\/a>)/gi, (_, open, inner, close) => {
    const tokens = inner.split(/(<[^>]+>)/);
    const cased = titleCase(tokens.filter((t) => !t.startsWith('<')).join('\u0000')).split('\u0000');
    let k = 0;
    return open + tokens.map((t) => (t.startsWith('<') ? t : cased[k++])).join('') + close;
  });
}

// Headings and link text together, for page content stored as HTML.
export const titleCaseHtml = (html) => titleCaseLinks(titleCaseHeadings(html));
