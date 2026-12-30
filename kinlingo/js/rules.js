// A rule as the AI writes it is one dense line: "Question words go first, then the verb: 'Wo isch de Bahnhof?',
// 'Wänn fahrt s Tram?'; yes/no questions start with the verb: 'Wotsch es Bier?'."
// Here it is taken apart into points: one plain sentence, and under it the examples that show it.
const QUOTE = /(^|[\s(/])(?:"(.+?)"|“(.+?)”|«\s*(.+?)\s*»|'(.+?)')(?=[\s.,;:!?)…/]|$)/gu;
const ENGLISH = /\b(the|is|are|verbs?|means?|with|uses?|takes?|goes|and|but|for|of|people|say|says|after|before)\b/i;
const words = s => s.trim().split(/\s+/).length;
const Q = '\u0001(\\d+)\u0002';

/** → [{ text, ex }] : text may hold ‹…› around words of the language; ex are whole examples */
export function rulePoints(rule) {
  const qs = [], out = [];
  const t = String(rule || '').trim().replace(QUOTE, (_, lead, a, b, c, d) => `${lead}\u0001${qs.push(a || b || c || d) - 1}\u0002`);
  const open = s => s.replace(new RegExp(Q, 'g'), (_, n) => `‹${qs[n]}›`);
  const add = (text, ex = []) => {
    text = text.trim().replace(/^(?:[,;/]\s*|(?:and|but|or)\s+)+/i, '').replace(/[\s,;:]+$/, '');
    ex = ex.map(x => x.trim().replace(/^[,;]\s*|\s*[,;]$/g, '')).filter(Boolean).map(x => (/\?$/.test(x) ? x : x.replace(/\.$/, '')));
    if (!text && !ex.length) return;
    if (!text && out.length) return out[out.length - 1].ex.push(...ex);
    text = open(text).replace(/^\p{Ll}/u, c => c.toUpperCase());
    out.push({ text: ex.length || /[.!?…]$/.test(text) ? text : `${text}.`, ex });
  };
  const list = s => {
    const caps = s.split(/,\s+(?=\p{Lu})/u); if (caps.length > 1) return caps;
    const all = s.split(/,\s+/); return all.length >= 3 || (all.length === 2 && all.every(x => words(x) >= 3)) ? all : [s];
  };
  // where a colon opens the examples; one inside brackets does not count
  const colon = s => { let d = 0; for (let i = 0; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')') d--; else if (s[i] === ':' && !d && /\s/.test(s[i + 1] || '')) return i; } return -1; };
  const clause = s => {
    s = s.trim(); if (!s) return;
    const at = s.search(/:\s*\u0001/), i = at >= 0 ? at : colon(s), prev = out[out.length - 1];
    if (i < 0) {
      if (prev?.ex.length && (new RegExp(`^${Q}[.!?]?$`).test(s) || (!s.includes('\u0001') && !ENGLISH.test(s)))) return add('', [new RegExp(`^${Q}`).test(s) ? qs[s.match(new RegExp(Q))[1]] : s]);
      const m = s.match(new RegExp(`^([^(]+?)\\s*\\(${Q}\\)\\s*`)); // "... with customers ('Chönd Sie mir hälfe?') and ..."
      if (m && words(qs[m[2]]) > 1) { add(m[1], [qs[m[2]]]); return clause(s.slice(m[0].length)); }
      return add(s);
    }
    const head = s.slice(0, i), tail = s.slice(i + 1).trim();
    if (tail.includes('\u0001')) {
      const chain = tail.match(new RegExp(`^(?:(?:,|/|and|or|,\\s*and|,\\s*or)?\\s*${Q}[.!?]?\\s*(?=$|[,;/.]|and\\b|or\\b|but\\b|\u0001))+`));
      if (!chain) return add(s);
      add(head, [...chain[0].matchAll(new RegExp(Q, 'g'))].map(m => qs[m[1]]));
      return clause(tail.slice(chain[0].length).replace(/^[\s,.;]+/, ''));
    }
    const cut = tail.match(/^(.+?),\s+(?:and|but)\s+(.+)$/);
    const ex = cut && words(cut[2]) >= 4 ? cut[1] : tail;
    if (ENGLISH.test(ex)) return add(s);
    add(head, list(ex)); if (ex !== tail) clause(cut[2]);
  };
  t.replace(/\u0002\s+(?=\p{Lu})/gu, "\u0002. ").split(/\.\s+(?=[\p{Lu}\u0001])/u).forEach(s => s.split(/;\s+/).forEach(clause));
  return out;
}
/** what a voice can say of an example: "er/sie/es het" is read "er het" */
export const sayable = s => String(s).replace(/[[\]‹›]/g, '').replace(/(\p{L}+)(?:\s?\/\s?\p{L}+)+/gu, '$1').trim();
