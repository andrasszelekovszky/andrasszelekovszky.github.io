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

export function shape(t, size = 14) {
  const w = WT[t] || WT.other, c = w.c;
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
export function typeOf(part) {
  if (part?.t && WT[part.t]) return part.t;
  const g = String(part?.g || '').toLowerCase();
  for (const [re, t] of [[/\bverb|infinitive|participle|modal/, 'verb'], [/pronoun/, 'pronoun'], [/article|\bder\b|\bdie\b|\bdas\b/, 'article'], [/adjective/, 'adjective'], [/adverb/, 'adverb'], [/preposition/, 'preposition'], [/conjunction/, 'conjunction'], [/interjection|greeting|exclamation/, 'interjection'], [/noun/, 'noun']]) if (re.test(g)) return t;
  return 'other';
}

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
export function topicOf(k) {
  if (k.lesson?.topic) return k.lesson.topic;
  const t = `${k.title} ${k.rule}`.toLowerCase();
  if (/question|negat|nicht|kein|\bno\b|\?/.test(t)) return 'questions';
  if (/order|position|second place|at the end/.test(t)) return 'order';
  if (/pronoun|\bdu\b|\bsie\b|\bich\b|possessive|my, your/.test(t)) return 'pronouns';
  if (/case|dativ|akkusativ|accusative|dative|genitive|preposition|with|for/.test(t)) return 'cases';
  if (/article|noun|plural|gender|der, die|diminutive|-li/.test(t)) return 'nouns';
  if (/verb|tense|perfekt|past|future|modal|conjug|imperative|infinitive/.test(t)) return 'verbs';
  return 'other';
}
