// Word shapes: Montessori grammar symbols, one colour and one shape per word type.
// The verb is the red sun at the heart of the sentence; nouns are black pyramids;
// articles and adjectives are smaller blue triangles that lean on the noun, and so on.
export const WT = {
  verb: { name: 'Verb', c: '#e23b2e', what: 'the action, the heart of the sentence', s: 'sun' },
  noun: { name: 'Noun', c: '#1d1d1f', what: 'a person, place, thing or idea', s: 'pyramid' },
  article: { name: 'Article', c: '#5fb8f0', what: 'the little word that announces a noun', s: 'tri-s' },
  adjective: { name: 'Adjective', c: '#2348c9', what: 'describes a noun', s: 'tri-m' },
  pronoun: { name: 'Pronoun', c: '#8b5cf6', what: 'stands in for a noun: I, you, she', s: 'tri-tall' },
  adverb: { name: 'Adverb', c: '#f28c1b', what: 'tells how, when or where the action happens', s: 'sun-s' },
  preposition: { name: 'Preposition', c: '#22a35a', what: 'links words: in, with, for', s: 'moon' },
  conjunction: { name: 'Conjunction', c: '#ec5fa1', what: 'joins words and sentences: and, but', s: 'bar' },
  interjection: { name: 'Interjection', c: '#d4a017', what: 'a feeling or greeting: oh, hello', s: 'key' },
  other: { name: 'Other', c: '#9aa3b2', what: 'everything else', s: 'dot' },
};
export const ORDER = ['verb', 'noun', 'article', 'adjective', 'pronoun', 'adverb', 'preposition', 'conjunction', 'interjection'];

// The questions of Montessori sentence analysis, asked around the verb.
export const ROLE_Q = { subject: 'Who?', object: 'What? Whom?', time: 'When?', place: 'Where?', manner: 'How?' };

export function shape(t, size = 14, colour) {
  const w = WT[t] || WT.other, c = colour || w.c;
  const p = {
    sun: `<circle cx="7" cy="7" r="6.2" fill="${c}"/>`,
    'sun-s': `<circle cx="7" cy="7" r="4.2" fill="${c}"/>`,
    pyramid: `<path d="M7 .8 13.4 13H.6z" fill="${c}"/>`,
    'tri-s': `<path d="M7 5.5 10.4 12H3.6z" fill="${c}"/>`,
    'tri-m': `<path d="M7 3 11.8 12.6H2.2z" fill="${c}"/>`,
    'tri-tall': `<path d="M7 .4 10.4 13.4H3.6z" fill="${c}"/>`,
    moon: `<path d="M3 3.5a6 6 0 0 0 8 8.4A7.2 7.2 0 0 1 3 3.5z" fill="${c}"/>`,
    bar: `<rect x="1.5" y="5.5" width="11" height="3.2" rx="1" fill="${c}"/>`,
    key: `<path d="M7 1.2 10 7H4z" fill="${c}"/><circle cx="7" cy="10" r="3" fill="${c}"/>`,
    dot: `<circle cx="7" cy="7" r="2.6" fill="${c}"/>`,
  }[w.s];
  return `<svg class="ws" width="${size}" height="${size}" viewBox="0 0 14 14" aria-hidden="true">${p}</svg>`;
}

// A word type from the AI's label when no type was saved (older phrases): "verb · I form" → verb.
// The first part of the label names the type; words like "die" inside it are not the type.
export function typeOf(part) {
  if (part?.t && WT[part.t]) return part.t;
  const g = String(part?.g || '').toLowerCase();
  const head = g.split(/[·,;:(]/)[0];
  const rules = [[/\bverb|infinitive|participle|modal|auxiliary/, 'verb'], [/\bnoun/, 'noun'], [/pronoun/, 'pronoun'], [/\barticle/, 'article'], [/adjective/, 'adjective'], [/adverb/, 'adverb'], [/preposition/, 'preposition'], [/conjunction/, 'conjunction'], [/interjection|greeting|exclamation/, 'interjection']];
  for (const [re, t] of rules) if (re.test(head)) return t;
  for (const [re, t] of rules) if (re.test(g)) return t;
  return 'other';
}

// Noun colours: the triangle of a noun takes the colour of its gender, so the article sticks to the word.
export const GEN = {
  m: { name: 'masculine', c: '#2f6fe0', art: { de: 'der', gsw: 'de', fr: 'le', es: 'el', it: 'il', pt: 'o' } },
  f: { name: 'feminine', c: '#e8457f', art: { de: 'die', gsw: 'd', fr: 'la', es: 'la', it: 'la', pt: 'a' } },
  n: { name: 'neuter', c: '#1fa556', art: { de: 'das', gsw: 's', fr: '', es: '', it: '', pt: '' } },
  pl: { name: 'plural', c: '#f28c1b', art: { de: 'die', gsw: 'd', fr: 'les', es: 'los / las', it: 'i / le', pt: 'os / as' } },
};
export function genderOf(part) {
  if (part?.gen && GEN[part.gen]) return part.gen;
  const g = String(part?.g || '').toLowerCase();
  if (/plural|\bpl\b/.test(g)) return 'pl';
  if (/masc|\(m\)|\bder\b/.test(g)) return 'm';
  if (/fem|\(f\)/.test(g)) return 'f';
  if (/neut|\(n\)|\bdas\b/.test(g)) return 'n';
  return null;
}
// The colour a word is drawn in: its type, or for nouns, its gender when known.
export const colourOf = part => { const t = typeOf(part); const gn = t === 'noun' ? genderOf(part) : null; return gn ? GEN[gn].c : WT[t].c; };

// Persons of a verb, to draw conjugations as a sun with the persons as rays.
export const PERSON = /^(ich|i|du|er|sie|si|es|är|mir|wir|ihr|me|you|he|she|it|we|they|je|j'|tu|il|elle|on|nous|vous|ils|elles|én|te|ő|mi|ti|ők|maga|ön|yo|tú|él|ella|usted|nosotros|vosotros|ellos|io|lui|lei|noi|voi|loro)\b/i;

export const GUIDE = [
  ['verbs', 'Verbs and tenses'],
  ['order', 'Word order'],
  ['nouns', 'Nouns and articles'],
  ['pronouns', 'Pronouns'],
  ['cases', 'Cases and prepositions'],
  ['questions', 'Questions and negation'],
  ['other', 'More'],
];
// A chapter for steps planned before chapters existed.
// The title says it best; the rule is only asked when the title does not tell.
const CHAPTER = [
  ['questions', /question|negat|saying no|\bnöd\b|\bkei\b|\bnicht\b|\bkein\b|\?\s*$/],
  ['order', /word order|\border\b|\bposition|second|clause|separable|at the end|linking/],
  ['cases', /\bcase|dativ|akkusativ|accusativ|genitiv|preposition/],
  ['nouns', /article|noun|plural|gender|adjective|diminutive|small things|\bder, die\b/],
  ['pronouns', /pronoun|possessive|\bsie for\b|\bdu or\b|vous|\bmy, your\b/],
  ['verbs', /verb|tense|perfe[ck]t|past|future|modal|conjug|imperative|command|infinitive|konjunktiv|conditional|subjunctive|reflexive|present|to be\b|to have\b|going to/],
];
export function topicOf(k) {
  if (k.lesson?.topic) return k.lesson.topic;
  const of = t => CHAPTER.find(([, re]) => re.test(t.toLowerCase()))?.[0];
  return of(k.title || '') || of((k.rule || '').replace(/\?/g, '')) || 'other';
}
