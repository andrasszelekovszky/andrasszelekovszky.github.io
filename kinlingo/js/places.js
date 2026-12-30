// Which city a course is painted in. The pictures are finished files in img/cities (briefs in src/cities/brief.py),
// so showing one costs nothing: no writing, no tokens.
const V = 1;
const NAMES = { zurich: 'Zürich', bern: 'Bern', basel: 'Basel', luzern: 'Lucerne', stgallen: 'St. Gallen', geneva: 'Geneva', berlin: 'Berlin', munich: 'Munich', vienna: 'Vienna', budapest: 'Budapest', paris: 'Paris', marseille: 'Marseille', toulouse: 'Toulouse', quebec: 'Québec', madrid: 'Madrid', barcelona: 'Barcelona', seville: 'Seville', mexico: 'Yucatán', buenosaires: 'Buenos Aires', rome: 'Rome', venice: 'Venice', florence: 'Florence', lisbon: 'Lisbon', rio: 'Rio de Janeiro', london: 'London', newyork: 'New York', amsterdam: 'Amsterdam', copenhagen: 'Copenhagen', warsaw: 'Warsaw', krakow: 'Kraków', prague: 'Prague', bucharest: 'Bucharest', athens: 'Athens', istanbul: 'Istanbul', moscow: 'Moscow', kyiv: 'Kyiv', stockholm: 'Stockholm', oslo: 'Norway', helsinki: 'Helsinki', cairo: 'Giza', dubai: 'Dubai', morocco: 'Fez', telaviv: 'Tel Aviv', delhi: 'Agra', tokyo: 'Tokyo', kyoto: 'Kyoto', seoul: 'Seoul', beijing: 'Beijing', shanghai: 'Shanghai', hongkong: 'Hong Kong', taipei: 'Taipei', manila: 'Manila', world: '' };
// The place each language starts with, then the regions that have a picture of their own.
// A region we have no picture for gets the neutral town rather than the wrong country.
const SWISS = [[/bern|b[äa]rn/, 'bern'], [/basel|b[âa]le/, 'basel'], [/lu[zc]ern/, 'luzern'], [/gall/, 'stgallen'], [/gen[eèé]v|genf|lausanne|romand/, 'geneva']];
const MAP = {
  gsw: ['zurich', ...SWISS],
  de: ['berlin', [/m[uü]nch|munich|bavaria|bayer|bairisch/, 'munich'], [/vienna|wien|austria|[öo]sterreich|tyrol|tirol|salzburg|graz/, 'vienna'], ...SWISS, [/swiss|switzerland|schweiz|suisse|z[uü]ri/, 'zurich']],
  hu: ['budapest'],
  fr: ['paris', [/toulous|occitan|gascon|sud.?ouest|south.?west/, 'toulouse'], [/marseil|proven[cç]|midi|\bsud\b|south|nice|c[ôo]te d.azur|montpellier/, 'marseille'], [/qu[eé]b|montr[eé]al|canad/, 'quebec'], [/swiss|switzerland|suisse|gen[eèé]v|lausanne|romand/, 'geneva'], [/belg|brux|brussel|wallon|afri|s[eé]n[eé]gal|ivoir|camer|congo|maroc|tunis|alg[eé]r|ha[iï]ti|r[eé]union|antill/, 'world']],
  es: ['madrid', [/barcel|catal/, 'barcelona'], [/sevil|andal|granad|c[aá]diz|m[aá]laga|c[oó]rdoba/, 'seville'], [/mexic|m[eé]xico/, 'mexico'], [/argentin|buenos|rioplat|porte[nñ]/, 'buenosaires'], [/colomb|per[uú]|chile|cuba|venez|ecuad|boliv|urugu|paragu|guatem|salvad|hondur|nicarag|costa rica|panam|dominic|puerto|latin|south america|central america|carib/, 'world']],
  it: ['rome', [/veni[cs]|venez|venet/, 'venice'], [/floren|firenz|tosc|tusc/, 'florence']],
  pt: ['lisbon', [/bra[sz]il|rio|carioc|paul|bahia|minas/, 'rio'], [/angol|mo[cç]amb|mozamb|cabo|cape verde/, 'world']],
  en: ['london', [/new york|nyc|brookl|americ|\busa?\b|states|texas|californ|southern|boston|chicago/, 'newyork'], [/austral|ireland|irish|canad|scot|glasg|edinb|india|zealand|kiwi|afric|singap|jamaic|nigeri|wales|welsh|dublin/, 'world']],
  nl: ['amsterdam', [/belg|flem|vlaa|antwerp|gent|surinam/, 'world']],
  pl: ['warsaw', [/krak|cracow/, 'krakow']], cs: ['prague'], ro: ['bucharest'], el: ['athens'], tr: ['istanbul'], ru: ['moscow'], uk: ['kyiv'], sv: ['stockholm'], da: ['copenhagen'], no: ['oslo'], fi: ['helsinki'],
  ar: ['cairo', [/moroc|maroc|darija|marrak|casabl|f[eè]s/, 'morocco'], [/dubai|emirat|abu dhabi|\buae\b/, 'dubai'], [/saudi|gulf|khalee|kuwait|qatar|oman|bahrain|leban|liban|levant|syria|jordan|palest|iraq|tunis|alger|libya|sudan|yemen/, 'world']],
  he: ['telaviv'], hi: ['delhi'], ja: ['tokyo', [/kyoto|osaka|kansai|nara|kobe/, 'kyoto']], ko: ['seoul', [/north|pyong/, 'world']],
  zh: ['beijing', [/hong ?kong|canton|guang|macau/, 'hongkong'], [/shang/, 'shanghai'], [/tai(wan|pei)/, 'taipei'], [/singap|malays/, 'world']], tl: ['manila'],
};
export function placeOf(lang, dialect = '') {
  const [home, ...more] = MAP[lang] || ['world'], d = (dialect || '').toLowerCase();
  return (d && more.find(([re]) => re.test(d))?.[1]) || home;
}
// Every city has its painting (img/cities). The light in it, so that Kin and his branch stand in the same light.
const LIGHT = { gold: 'athens berlin buenosaires cairo copenhagen florence madrid manila morocco newyork quebec rome seoul toulouse', dusk: 'bucharest budapest istanbul paris rio stockholm taipei tokyo', night: 'dubai hongkong oslo seville shanghai', snow: 'amsterdam bern krakow moscow vienna', mist: 'delhi luzern mexico prague venice', rain: 'kyoto london' };
const lightOf = id => Object.keys(LIGHT).find(l => LIGHT[l].split(' ').includes(id)) || 'day';
/** The course's city, seen from Kin's branch. `kin` is the living chameleon, drawn by the app over the painting. */
export function sceneHTML(c, kin = '') {
  const id = placeOf(c?.target_lang, c?.dialect);
  return `<div class="xcity ${lightOf(id)}"><img src="img/cities/${id}.webp?v=${V}" width="1062" height="456" decoding="async" alt="${id === 'world' ? 'A small town' : NAMES[id]}, seen from Kin's branch"><i></i>${kin}<i class="tw"></i></div>`;
}
