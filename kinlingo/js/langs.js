// Languages a course can target. `tts` is the voice the browser falls back to
// when nobody has recorded a phrase yet. `hello` greets the learner on Today.
export const LANGS = [
  { code: 'de', name: 'German', tts: 'de-DE', hello: 'Hallo' },
  { code: 'gsw', name: 'Swiss German', tts: 'de-CH', hello: 'Grüezi', dialects: ['Zürich', 'Bern', 'Basel', 'St. Gallen', 'Luzern'] },
  { code: 'hu', name: 'Hungarian', tts: 'hu-HU', hello: 'Szia' },
  { code: 'fr', name: 'French', tts: 'fr-FR', hello: 'Salut' },
  { code: 'es', name: 'Spanish', tts: 'es-ES', hello: 'Hola' },
  { code: 'it', name: 'Italian', tts: 'it-IT', hello: 'Ciao' },
  { code: 'pt', name: 'Portuguese', tts: 'pt-PT', hello: 'Olá' },
  { code: 'en', name: 'English', tts: 'en-GB', hello: 'Hi' },
  { code: 'nl', name: 'Dutch', tts: 'nl-NL', hello: 'Hoi' },
  { code: 'pl', name: 'Polish', tts: 'pl-PL', hello: 'Cześć' },
  { code: 'cs', name: 'Czech', tts: 'cs-CZ', hello: 'Ahoj' },
  { code: 'ro', name: 'Romanian', tts: 'ro-RO', hello: 'Salut' },
  { code: 'el', name: 'Greek', tts: 'el-GR', hello: 'Γεια' },
  { code: 'tr', name: 'Turkish', tts: 'tr-TR', hello: 'Merhaba' },
  { code: 'ru', name: 'Russian', tts: 'ru-RU', hello: 'Привет' },
  { code: 'uk', name: 'Ukrainian', tts: 'uk-UA', hello: 'Привіт' },
  { code: 'sv', name: 'Swedish', tts: 'sv-SE', hello: 'Hej' },
  { code: 'da', name: 'Danish', tts: 'da-DK', hello: 'Hej' },
  { code: 'no', name: 'Norwegian', tts: 'nb-NO', hello: 'Hei' },
  { code: 'fi', name: 'Finnish', tts: 'fi-FI', hello: 'Moi' },
  { code: 'ar', name: 'Arabic', tts: 'ar-SA', hello: 'مرحبا' },
  { code: 'he', name: 'Hebrew', tts: 'he-IL', hello: 'שלום' },
  { code: 'hi', name: 'Hindi', tts: 'hi-IN', hello: 'नमस्ते' },
  { code: 'ja', name: 'Japanese', tts: 'ja-JP', hello: 'こんにちは' },
  { code: 'ko', name: 'Korean', tts: 'ko-KR', hello: '안녕' },
  { code: 'zh', name: 'Chinese (Mandarin)', tts: 'zh-CN', hello: '你好' },
  { code: 'tl', name: 'Tagalog', tts: 'fil-PH', hello: 'Kumusta' },
  { code: 'other', name: 'Another language', tts: '', hello: 'Hi' },
];

export const BASE_LANGS = ['en', 'fr', 'de', 'hu', 'es', 'it', 'pt', 'nl'];

export const langByCode = code =>
  LANGS.find(l => l.code === code) || { code, name: code, tts: '', hello: 'Hi' };
