// The game: builds rounds from phrase cards and plays them.
import { WT, shape, typeOf, colourOf, ROLE_Q } from './shapes.js?v=202612301131';
import { sfx, confetti, kin, IC, countUp, micMode, catchWord } from './fx.js?v=202612301131';

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const words = s => s.replace(/[.!?¿¡,;:«»"“”]/g, ' ').split(/\s+/).filter(Boolean);
const norm = s => words(s).join(' ').toLowerCase();

// Square brackets mark the part of a word a key explains: "Kafi[li]".
export const hl = s => esc(s).replace(/\[([^\]]+)\]/g, '<mark>$1</mark>');
export const strip = s => String(s ?? '').replace(/[\[\]]/g, '');
// The words of a phrase, each with its meaning and grammar.
export function wordsHtml(card, small = false) {
  const w = card?.words;
  if (!w?.parts?.length) return '';
  return `<div class="wds${small ? ' sm' : ''}">${w.parts.map(p => { const t = typeOf(p), c = colourOf(p); return `<span class="wd" style="--wc:${c}" title="${WT[t].name}">${shape(t, small ? 10 : 12, c)}<b>${esc(p.w)}</b><i>${esc(p.m)}</i>${p.g && !small ? `<small>${esc(p.g)}</small>` : ''}</span>`; }).join('')}</div>${w.how && !small ? `<p class="how">${IC.link}${esc(w.how)}</p>` : ''}`;
}


// A new phrase reads in one order: the phrase, its meaning, each word glossed under it, one note.
// A word's grammar opens when you tap it, so nothing competes at first glance.
const firstSentence = t => (String(t || '').match(/^[^.!?]+[.!?]?/) || [''])[0].trim();
function introWords(c) {
  const parts = c.words?.parts;
  if (!parts?.length) return '';
  return `<div class="iw" aria-label="Word by word">${parts.map(p => { const t = typeOf(p), col = colourOf(p); return `<button type="button" class="iwd" style="--wc:${col}"><span class="iws">${shape(t, 8, col)}</span><b>${esc(p.w)}</b><i>${esc(p.m || '')}</i>${p.g ? `<small>${esc(p.g)}</small>` : ''}</button>`; }).join('')}</div>`;
}
function introNote(c) {
  const t = c.note || firstSentence(c.words?.how);
  return t ? `<p class="inote">${esc(t.length > 160 ? `${t.slice(0, 157).trim()}…` : t)}</p>` : '';
}
const GOOD = ['Nice', 'Great', 'Excellent', 'Well done', 'Right', 'Perfect'];
const MISS = ['Not quite', 'Almost', 'Not this time'];
const ROLE_NAME = { verb: 'verb', subject: 'subject', object: 'object' };
/** What a missed answer shows: the right answer under a small label, then what it means. */
function missBody(x, phrase) {
  if (x.kind === 'spot') {
    const right = x.hit.map(j => x.words[j]);
    return `<div class="fbans"><small>The ${ROLE_NAME[x.target] || 'answer'} is</small>
      <div class="pair">${right.map(w => `<span class="fbw">${shape(w.t, 14)}${esc(w.w)}</span>`).join(' ')}</div>
      <p>${esc(x.card.front)} · ${esc(x.card.back)}</p></div>`;
  }
  if (x.kind === 'say') {
    return `<div class="fbans">${x.said ? `<small>You said</small><p class="said">“${esc(x.said)}”</p>` : ''}<small>Say it like this</small><div class="pair">${phrase}</div>
      <p>${x.tip ? esc(x.tip) : esc(x.card.back)}</p></div>`;
  }
  if (x.kind === 'mean' || x.kind === 'hear') {
    return `<div class="fbans"><small>${esc(x.card.front)} means</small><div class="pair">${esc(x.card.back)}</div>${x.card.note ? `<p>${esc(x.card.note)}</p>` : ''}</div>`;
  }
  return `<div class="fbans"><small>Correct answer</small><div class="pair">${phrase}</div>
    <p>${esc(x.card.back)}</p></div>`;
}
const STREAK = n => (n >= 5 ? `${n} in a row` : n >= 3 ? 'On a roll' : null);
const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ß ]+/g, ' ').replace(/\s+/g, ' ').trim();
function similar(a, b) {
  a = flat(a); b = flat(b);
  if (!a || !b) return 0;
  const m = a.length, n = b.length, d = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= n; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
  }
  return 1 - d[n] / Math.max(m, n);
}
const reduceMotion = () => { try { return localStorage.getItem('kl.autonext') === 'off'; } catch { return false; } };
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

function options(answer, pool) {
  const others = shuffle([...new Set(pool.filter(x => x && norm(x) !== norm(answer)))]).slice(0, 3);
  return shuffle([answer, ...others]);
}

function q(kind, card, all) {
  const fronts = all.map(c => c.front), backs = all.map(c => c.back).filter(Boolean);
  if (kind === 'intro') return { kind, card };
  if (kind === 'mean' && card.back) return { kind, card, answer: card.back, options: options(card.back, backs) };
  if (kind === 'listen') return { kind, card, answer: card.front, options: options(card.front, fronts) };
  if (kind === 'build') {
    const w = words(card.front);
    if (w.length >= 2 && w.length <= 10 && card.back) {
      const extra = shuffle(all.filter(c => c.id !== card.id).flatMap(c => words(c.front)).filter(x => !w.includes(x))).slice(0, 2);
      return { kind, card, answer: card.front, tiles: shuffle([...w, ...extra]) };
    }
  }
  if (!card.back) return { kind: 'listen', card, answer: card.front, options: options(card.front, fronts) };
  return { kind: 'rev', card, answer: card.front, options: options(card.front, fronts) };
}

// A lesson: new phrases are introduced, then practised two ways; a few due ones are mixed in.
export function buildLesson(fresh, due, all) {
  const out = [];
  fresh.forEach(c => { out.push(q('intro', c, all)); out.push(q('mean', c, all)); });
  const practice = shuffle([...fresh.map(c => q(pick(['rev', 'listen', 'build']), c, all)), ...due.map(c => q(pick(['rev', 'listen', 'build', 'mean']), c, all))]);
  return [...out, ...practice];
}
export const buildReview = (cards, all) => shuffle(cards.map(c => q(pick(['rev', 'listen', 'build', 'mean']), c, all)));
// Ear training: the same phrases heard slowly, at normal speed, fast, then with real-life noise.
export const EAR = {
  slow: { label: 'Slow', rate: 0.78, icon: IC.slow },
  normal: { label: 'Normal speed', rate: 1, icon: IC.ear },
  fast: { label: 'Fast, like real life', rate: 1.22, icon: IC.bolt },
  cafe: { label: 'With real-life noise', rate: 1.08, noise: true, icon: IC.spk },
};
function earQ(stage, kind, card, all) {
  const e = { ...EAR[stage], stage };
  if (kind === 'dict') return { kind: 'dict', card, answer: card.front, ear: e };
  if (kind === 'hear' && card.back) return { kind: 'hear', card, answer: card.back, options: options(card.back, all.map(c => c.back).filter(Boolean)), ear: e };
  return { kind: 'listen', card, answer: card.front, options: options(card.front, all.map(c => c.front)), ear: e };
}
// The speed climbs through the round however many phrases there are: slow, normal, fast, then with noise.
export function buildEar(cards, all, n = 10) {
  let c = shuffle(cards).slice(0, n);
  while (c.length && c.length < Math.min(n, 8)) c = c.concat(shuffle(cards).slice(0, Math.min(n, 8) - c.length));
  const stages = ['slow', 'normal', 'fast', 'cafe'], kinds = { slow: ['hear', 'listen'], normal: ['listen', 'hear', 'dict'], fast: ['listen', 'dict'], cafe: ['hear', 'dict'] };
  return c.map((card, i) => { const st = stages[Math.min(3, Math.floor((i * 4) / c.length))]; const k = kinds[st]; return earQ(st, k[i % k.length], card, all); });
}
// Two listening questions for the daily session: one easy, one real.
export const earPair = (cards, all) => { const c = shuffle(cards).slice(0, 2); return c.length < 2 ? [] : [earQ('normal', 'hear', c[0], all), earQ(c[1].front.split(' ').length <= 6 ? 'fast' : 'cafe', 'dict', c[1], all)]; };
// Speak up climbs with each phrase: repeat it after Kin while you see it, then say it from its
// meaning with the first letters as a hint, and only phrases you know well come from memory against
// the clock. A round goes from easy to hard, short phrases first.
const wordList = t => String(t || '').trim().split(/\s+/).filter(Boolean);
function sayStep(st) {
  const reps = st?.reps ?? 0, lapses = st?.lapses ?? 0;
  if (reps <= 1 || (lapses >= 2 && reps < 3)) return 'echo';
  if (reps <= 3) return 'hint';
  return 'free';
}
export function hintOf(front) {
  return wordList(front).map(w => { const m = w.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}])([\p{L}\p{N}'’-]*)(.*)$/u); return m ? `${m[1]}${m[2]}${m[3].replace(/./g, '_')}${m[4]}` : w; }).join(' ');
}
const RANK = { echo: 0, hint: 1, free: 2 };
export function buildRush(cards, stateOf = () => null) {
  const all = shuffle(cards).map(card => {
    let step = sayStep(stateOf(card.id));
    // long sentences wait until they are well known
    if (wordList(card.front).length > 6 && step === 'free' && (stateOf(card.id)?.reps ?? 0) < 6) step = 'hint';
    if (wordList(card.front).length > 8 && step === 'hint') step = 'echo';
    return { kind: 'say', card, answer: card.front, step };
  });
  const pick = [...all.filter(x => x.step === 'echo').slice(0, 4), ...all.filter(x => x.step === 'hint').slice(0, 3), ...all.filter(x => x.step === 'free').slice(0, 3)];
  const round = (pick.length >= 5 ? pick : all).slice(0, 8);
  return round.sort((a, b) => RANK[a.step] - RANK[b.step] || wordList(a.card.front).length - wordList(b.card.front).length);
}
// A key round. Passage keys (bridge): decode the new word back to one you know, then build it with the key.
// Other keys: find the form the key makes, then say what it means.
export function buildKey(key) {
  const pairs = (key.pairs || []).filter(p => p.to);
  const cards = pairs.map((p, i) => ({ id: `k:${key.id}:${i}`, front: strip(p.to), back: p.meaning, note: p.via ? `Standard: ${strip(p.via)}` : '', from: p.from, via: p.via, to: p.to }));
  const tos = cards.map(c => c.front), froms = cards.map(c => strip(c.from)), means = cards.map(c => c.back).filter(Boolean);
  const out = [];
  cards.forEach(c => {
    if (key.kind === 'bridge') {
      out.push({ kind: 'kdecode', card: c, lang: key.lang, answer: strip(c.from), options: options(strip(c.from), froms) });
      out.push({ kind: 'kform', card: c, from: c.from, rule: key.rule, answer: c.front, options: options(c.front, tos) });
    } else {
      out.push({ kind: 'kform', card: c, from: c.from, rule: key.rule, answer: c.front, options: options(c.front, tos) });
      if (c.back) out.push({ kind: 'mean', card: c, answer: c.back, options: options(c.back, means) });
    }
  });
  const a = shuffle(out.filter((x, i) => i % 2 === 0)), b = shuffle(out.filter((x, i) => i % 2 === 1));
  return [...a.slice(0, 7), ...b.slice(0, 5)];
}
// A grammar step: gap-fill drills, then the forms the rule makes.
export const gapQuestions = (key, n = 99) => (key.drills || []).slice(0, n).map((d, i) => ({
  kind: 'gap', gtitle: key.title,
  card: { id: `k:${key.id}:g${i}`, front: d.sentence.replace('___', d.answer), back: d.meaning, note: d.why, to: d.sentence.replace('___', `[${d.answer}]`) },
  sentence: d.sentence, answer: d.answer, options: shuffle(d.options),
}));
// Montessori sentence analysis: find the verb (the heart), then ask "who?" and "what?" around it.
export function spotQuestions(key) {
  const out = [];
  (key.lesson?.analysis || []).forEach((a, i) => {
    const sentence = a.words.map(w => w.w).join(' ');
    const card = { id: `k:${key.id}:a${i}`, front: sentence, back: a.meaning, note: '' };
    const asks = [['role', 'verb', 'Tap the verb: the action, the heart of the sentence'], ['role', 'subject', 'Who does it? Tap the subject'], ['role', 'object', 'What or whom? Tap the object']];
    asks.forEach(([by, v, prompt]) => {
      const hit = a.words.map((w, j) => (w[by] === v ? j : -1)).filter(j => j >= 0);
      if (hit.length && hit.length < a.words.length) out.push({ kind: 'spot', gtitle: key.title, card, words: a.words, hit, target: v, prompt });
    });
  });
  return out;
}
// Montessori grammar box: build the sentence with word tiles coloured by word type.
export function boxQuestions(key) {
  return (key.lesson?.builds || []).map((b, i) => {
    const order = shuffle(b.words.map((w, j) => j));
    return { kind: 'build', gtitle: key.title, card: { id: `k:${key.id}:b${i}`, front: b.words.map(w => w.w).join(' '), back: b.meaning, note: '' },
      answer: b.words.map(w => w.w).join(' '), tiles: order.map(j => b.words[j].w), ttypes: order.map(j => b.words[j].t) };
  });
}
export function buildGrammar(key) {
  const spots = spotQuestions(key).slice(0, 3);
  const box = shuffle(boxQuestions(key)).slice(0, 3);
  const gaps = shuffle(gapQuestions(key)).slice(0, 6);
  const forms = shuffle(buildKey({ ...key, kind: 'grammar' }).filter(x => x.kind === 'kform')).slice(0, 2);
  return [...spots, ...shuffle([...gaps, ...box]), ...forms].slice(0, 14);
}
export function buildBlitz(cards, all) {
  let qs = [];
  while (qs.length < 60 && cards.length) qs = qs.concat(shuffle(cards).map(c => q(pick(['mean', 'rev']), c, all)));
  return qs.slice(0, 60);
}

/* ---------- the player ---------- */
// opts: { mode: 'lesson'|'review'|'blitz', title, color, questions, speak(card), hasVoice(card), onAnswer(card, ok), onDone(result), onQuit() }
export function play(root, opts) {
  const R = { qs: [...opts.questions], i: 0, combo: 0, best: 0, ok: 0, n: 0, xp: 0, wrong: new Set(), retries: new Map(), done: false, t0: Date.now(), qt: 0, sel: [] };
  const blitz = opts.mode === 'blitz';
  const rush = opts.mode === 'rush';
  let timer = null, qTimer = null, recog = null;
  if (!blitz && !rush) {
    const pickable = R.qs.map((x, i) => (x.kind !== 'intro' && x.kind !== 'teach' ? i : -1)).filter(i => i >= 0);
    if (pickable.length > 3) R.qs[pickable[Math.floor(Math.random() * pickable.length)]].gold = true;
  }
  document.body.classList.add('playing');

  root.innerHTML = `
    <div id="play" class="${blitz ? 'blitzing' : ''}" style="--path:${opts.color || 'var(--brand)'}">
      <div class="pbar-row${opts.peek ? ' peeks' : ''}">
        <button class="ib" id="quit" aria-label="End">${IC.x}</button>
        <div class="pr"><i id="pbar"></i></div>
        <span id="combo" class="combo" aria-live="polite"></span>
        ${opts.peek ? `<button class="ib peek" id="peek" aria-label="See the rule">${IC.book}</button>` : ''}
        <span id="pk" class="pk">${kin('idle')}</span>
      </div>
      <div id="q"></div>
    </div>`;
  $('#quit').onclick = () => { stop(); opts.onQuit(); };
  if (opts.peek) $('#peek').onclick = () => { sfx('tap'); opts.peek(); };

  if (blitz) {
    const end = Date.now() + 60e3;
    timer = setInterval(() => {
      const left = Math.max(0, end - Date.now());
      $('#pbar').style.width = `${(left / 60e3) * 100}%`;
      if (!left) finish();
    }, 100);
  }

  function stop() { clearTimeout(R.auto); document.body.classList.remove('fbopen'); clearInterval(timer); clearInterval(qTimer); try { recog?.abort(); } catch { /* none */ } document.body.classList.remove('playing'); }

  // Kin in the corner: reacts to every answer, listens when you speak.
  function setKin(mood) {
    const el = $('#pk .kin');
    if (!el) return;
    el.setAttribute('class', 'kin');
    void el.getBoundingClientRect();
    el.setAttribute('class', `kin ${mood}`);
  }
  function flyXp(from, pts) {
    if (!from || !pts) return;
    const r = from.getBoundingClientRect(), f = document.createElement('span');
    f.className = 'xpfly';
    f.textContent = `+${pts} XP`;
    f.style.left = `${r.left + r.width / 2}px`;
    f.style.top = `${r.top}px`;
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 900);
  }
  function comboUI() {
    const c = $('#combo');
    c.innerHTML = R.combo >= 2 ? `${IC.fire}${R.combo}` : '';
    c.classList.remove('pulse'); void c.offsetWidth;
    if (R.combo >= 2) c.classList.add('pulse');
  }

  const say = (c, x) => opts.speak(c, x?.ear);
  const earChip = x => `<span class="qk ear">${x.ear.icon} Ear training · ${esc(x.ear.label)}</span>`;
  function ask() {
    const x = R.qs[R.i];
    if (!x) return finish();
    R.done = false; R.qt = Date.now(); R.sel = [];
    clearTimeout(R.auto);
    document.body.classList.remove('fbopen');
    if (R.i > 0 && !blitz) sfx('soft');
    setKin(R.combo >= 3 ? 'fire' : x.kind === 'intro' ? 'wave' : 'idle');
    const qel = $('#q'); qel.classList.remove('qin'); void qel.offsetWidth; qel.classList.add('qin');
    if (!blitz) $('#pbar').style.width = `${(R.i / R.qs.length) * 100}%`;
    comboUI();
    clearInterval(qTimer);
    const chip = x.gold ? `<span class="qk gold">Golden phrase · double XP</span>` : `<span class="qk">${esc(opts.title)}</span>`;
    const voiceBtn = `<button class="ib say" data-say aria-label="Play">${IC.spk}</button>`;
    const optsH = `<div class="opts">${(x.options || []).map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div><div id="fb"></div>`;
    const c = x.card;
    if (x.kind === 'teach') {
      // A lesson page: one idea per screen, then Continue.
      $('#q').innerHTML = `<span class="qk gram">${esc(x.label)}</span><div class="teach">${x.html}</div><button class="btn big" id="got">${esc(x.cta || 'Continue')}</button>`;
      setKin(x.mood || 'wave');
      $$('#q [data-sayt]').forEach(b => (b.onclick = () => opts.speak({ id: `k:t:${b.dataset.sayt}`, front: b.dataset.text })));
      $('#got').onclick = () => { sfx('tap'); R.i++; ask(); };
    } else if (x.kind === 'intro') {
      $('#q').innerHTML = `${chip}<p class="qs new">New phrase</p>
        <div class="intro"><div class="qp"><h2 class="${c.front.length > 22 ? 'long' : ''}">${esc(c.front)}</h2>${voiceBtn}</div>
        <p class="mean">${esc(c.back)}</p>${introWords(c)}${introNote(c)}
        ${c.gtitle || opts.voiceName?.(c) ? `<p class="imeta">${c.gtitle ? `<span>Grammar: ${esc(c.gtitle)}</span>` : ''}${opts.voiceName?.(c) ? `<span>${IC.heart} ${esc(opts.voiceName(c))}'s voice</span>` : ''}</p>` : ''}</div>
        <button class="btn" id="got">Got it</button>`;
      $$('#q .iwd').forEach(b => (b.onclick = () => b.classList.toggle('open')));
      opts.speak(c);
      $('#got').onclick = () => { sfx('tap'); R.i++; ask(); };
    } else if (x.kind === 'mean') {
      $('#q').innerHTML = `${chip}<div class="qp"><h2 class="${c.front.length > 22 ? 'long' : ''}">${esc(c.front)}</h2>${voiceBtn}</div><p class="qs">What does it mean?</p>${optsH}`;
      if (!blitz) opts.speak(c);
    } else if (x.kind === 'gap') {
      const parts = esc(x.sentence).split('___');
      $('#q').innerHTML = `<span class="qk gram">Grammar · ${esc(x.gtitle || opts.title)}</span><p class="qs">Fill the gap</p>
        <div class="qp"><h2 class="long">${parts[0]}<span class="gap">?</span>${parts.slice(1).join('___')}</h2></div><p class="mean small">${esc(c.back)}</p>${optsH}`;
    } else if (x.kind === 'kdecode') {
      $('#q').innerHTML = `${chip}<p class="qs">Decode it with the key</p><div class="qp"><h2 class="long">${hl(c.to)}</h2>${voiceBtn}</div>
        <p class="qs">${c.via ? 'What does it mean?' : `Which ${esc(x.lang || 'word')} word is it?`}</p>${optsH}`;
      opts.speak(c);
    } else if (x.kind === 'kform') {
      $('#q').innerHTML = `${chip}<p class="qs">${esc(x.rule)}</p><div class="qp"><h2 class="long">${hl(x.from)}</h2></div><p class="qs">Which one follows the key?</p>${optsH}`;
    } else if (x.kind === 'rev') {
      $('#q').innerHTML = `${chip}<div class="qp"><h2 class="long">${esc(c.back)}</h2></div><p class="qs">How do you say it?</p>${optsH}`;
    } else if (x.kind === 'hear') {
      $('#q').innerHTML = `${earChip(x)}<p class="qs">What does it mean?</p>
        <button class="listen" data-say aria-label="Play again">${IC.spk}<span>Tap to hear it again</span></button>${optsH}`;
      say(c, x);
    } else if (x.kind === 'dict') {
      $('#q').innerHTML = `${earChip(x)}<p class="qs">Write what you hear</p>
        <button class="listen" data-say aria-label="Play again">${IC.spk}<span>Tap to hear it again</span></button>
        <input id="dict" class="dict" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type it the way you hear it" aria-label="What you hear">
        <button class="btn" id="chk">Check</button><div id="fb"></div>`;
      say(c, x);
      const go = () => { const v = $('#dict').value.trim(); if (!v || R.done) return; resolve(similar(v, x.answer) >= 0.8, -1); };
      $('#chk').onclick = go;
      $('#dict').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
    } else if (x.kind === 'listen') {
      $('#q').innerHTML = `${x.ear ? earChip(x) : chip}<p class="qs">What did you hear?</p>
        <button class="listen" data-say aria-label="Play again">${IC.spk}<span>Tap to hear it again</span></button>${optsH}`;
      say(c, x);
    } else if (x.kind === 'build') {
      $('#q').innerHTML = `${x.gtitle ? `<span class="qk gram">Grammar box · ${esc(x.gtitle)}</span>` : chip}<div class="qp"><h2 class="long">${esc(c.back)}</h2></div><p class="qs">${x.ttypes ? 'Build it: the shapes show each word type' : 'Build it with the tiles'}</p>
        <div id="ans" class="ans"></div><div id="pool" class="pool"></div>
        <button class="btn" id="chk" disabled>Check</button><div id="fb"></div>`;
      tiles();
      $('#chk').onclick = () => resolve(norm(R.sel.map(i => x.tiles[i]).join(' ')) === norm(x.answer), -1);
    }
    if (x.kind === 'spot') {
      $('#q').innerHTML = `<span class="qk gram">Sentence analysis · ${esc(x.gtitle || opts.title)}</span><p class="qs">${esc(x.prompt)}</p>
        <div class="spot">${x.words.map((w, j) => `<button class="sw" data-j="${j}" style="--wc:${WT[w.t]?.c || WT.other.c}">${shape(w.t, 12)}<b>${esc(w.w)}</b></button>`).join('')}</div>
        <p class="mean small">${esc(c.back)}</p><div id="fb"></div>`;
      $$('.spot .sw').forEach(b => (b.onclick = () => resolve(x.hit.includes(+b.dataset.j), +b.dataset.j)));
    }
    if (x.kind === 'say') sayQuestion(x, chip);
    $$('[data-say]').forEach(b => (b.onclick = () => say(c, x)));
    $$('.opt').forEach(b => (b.onclick = () => resolve(norm(x.options[+b.dataset.i]) === norm(x.answer), +b.dataset.i)));
  }
  const $$ = s => [...root.querySelectorAll(s)];

  // Speak it out loud: the phone listens, and the app decides. A close match counts at once; anything
  // else is checked by a patient judge that knows the dialect is written as the standard language.
  function sayQuestion(x, chip) {
    const c = x.card;
    let tries = 0, busy = false;
    const step = x.step || 'free', timed = rush && step !== 'echo';
    const ask = step === 'echo' ? 'Listen, then say it after Kin:' : step === 'hint' ? 'Say it. The first letters help:' : rush ? 'A customer is waiting. Say it out loud:' : 'Say it out loud:';
    $('#q').innerHTML = `${chip}<p class="qs">${ask}</p>
      ${step === 'echo'
        ? `<div class="qp"><h2 class="long">${esc(c.front)}</h2><button class="ib say" id="again" aria-label="Listen again">${IC.spk}</button></div><p class="mean">${esc(c.back)}</p>`
        : `<div class="qp"><h2 class="long">${esc(c.back)}</h2></div>${step === 'hint' ? `<p class="sayhint" aria-label="First letters">${esc(hintOf(c.front))}</p>` : ''}`}
      ${timed ? '<div class="tbar"><i id="tb"></i></div>' : ''}
      <div class="saybox">
        ${SR ? `<button class="mic-btn" id="mic">${IC.mic}<span>Tap and speak</span></button>` : '<p class="mut small">Say it out loud, then check the answer.</p>'}
        <p id="heard" class="heard" aria-live="polite"></p>
      </div>
      <div id="judge"><button class="link" id="reveal">${SR ? 'I can’t say it yet' : 'Show the answer'}</button></div><div id="fb"></div>`;
    if (step === 'echo') { opts.speak(c); const ag = $('#again'); if (ag) ag.onclick = () => opts.speak(c); }
    if (timed) {
      const t0 = Date.now(), T = step === 'hint' ? 25000 : 15000;
      qTimer = setInterval(() => {
        const left = Math.max(0, T - (Date.now() - t0));
        const tb = $('#tb'); if (tb) tb.style.width = `${(left / T) * 100}%`;
        if (!left && !busy) { clearInterval(qTimer); if (!R.done) resolve(false, -1); }
      }, 100);
    }
    const heard = $('#heard');
    // No microphone in this browser: the only case where the learner checks themselves.
    if (!SR) {
      $('#reveal').onclick = () => {
        clearInterval(qTimer);
        opts.speak(c);
        $('#judge').innerHTML = `<p class="pair big">${esc(c.front)}</p><div class="row2"><button class="btn" id="yes">I said it right</button><button class="btn alt" id="no">Not yet</button></div>`;
        $('#yes').onclick = () => resolve(true, -1);
        $('#no').onclick = () => resolve(false, -1);
      };
      return;
    }
    $('#reveal').onclick = () => { try { recog?.abort(); } catch { /* none */ } x.said = ''; resolve(false, -1); };
    const verdict = async alts => {
      const best = Math.max(...alts.map(a => similar(a, c.front)));
      if (best >= 0.8) return { verdict: 'right', tip: '' };
      busy = true;
      heard.innerHTML = `“${esc(alts[0])}” <span class="chk">Checking…</span>`;
      try {
        const v = await Promise.race([opts.judge ? opts.judge(c, alts) : Promise.reject(new Error('none')), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 6000))]);
        return v && v.verdict ? v : { verdict: best >= 0.6 ? 'right' : 'wrong', tip: '' };
      } catch { return { verdict: best >= 0.6 ? 'right' : 'wrong', tip: '' }; } finally { busy = false; }
    };
    $('#mic').onclick = () => {
      if (R.done || busy) return;
      try { recog?.abort(); } catch { /* none */ }
      recog = new SR();
      recog.lang = opts.srLang || 'en-GB';
      recog.interimResults = true;
      recog.maxAlternatives = 3;
      const mic = $('#mic');
      mic.classList.add('on');
      mic.querySelector('span').textContent = 'Listening…';
      setKin('hear');
      // iPhone often never marks a result as final: judge the last words heard once you pause
      // (1.2 s of silence) or when listening ends, whichever comes first.
      let last = [], judged = false, hush = null;
      const finish = async () => {
        if (judged || !last.length || R.done) return;
        judged = true; clearTimeout(hush);
        try { recog.stop(); } catch { /* already stopped */ }
        const alts = last;
        const v = await verdict(alts);
        if (R.done) return;
        x.said = alts[0]; x.tip = v.tip;
        heard.textContent = `“${alts[0]}”`;
        if (v.verdict === 'right') return resolve(true, -1);
        tries += 1;
        if (tries >= 2 || (rush && step === 'free' && v.verdict === 'wrong')) return resolve(false, -1);
        heard.innerHTML = `“${esc(alts[0])}”<span class="tip">${v.verdict === 'close' ? 'Almost.' : 'Not quite.'} ${esc(v.tip || 'Listen and try once more.')}</span>`;
        opts.speak(c);
      };
      recog.continuous = false;
      recog.onresult = ev => {
        const res = ev.results[ev.results.length - 1];
        const alts = [...res].map(a => a.transcript).filter(Boolean);
        if (!alts.length) return;
        last = alts;
        heard.textContent = `“${alts[0]}”`;
        clearTimeout(hush);
        if (res.isFinal) finish(); else hush = setTimeout(finish, 1200);
      };
      recog.onerror = e => { if (last.length) return finish(); heard.textContent = e?.error === 'not-allowed' ? 'Allow the microphone for this site, then tap again.' : 'I could not hear you. Tap and try again.'; };
      recog.onend = () => { micMode(false); const m = $('#mic'); if (m) { m.classList.remove('on'); m.querySelector('span').textContent = tries ? 'Try again' : 'Tap and speak'; } if (!judged && last.length) finish(); };
      micMode(true);
      try { recog.start(); } catch { micMode(false); heard.textContent = 'The microphone could not start. Tap again.'; }
    };
  }

  function tiles() {
    const x = R.qs[R.i];
    const tt = i => (x.ttypes ? ` style="--wc:${WT[x.ttypes[i]]?.c || WT.other.c}"` : '');
    const ts = i => (x.ttypes ? shape(x.ttypes[i], 11) : '');
    $('#ans').innerHTML = R.sel.map((i, k) => `<button class="tile${x.ttypes ? ' wt' : ''}" data-k="${k}"${tt(i)}>${ts(i)}${esc(x.tiles[i])}</button>`).join('');
    $('#pool').innerHTML = x.tiles.map((w, i) => `<button class="tile${x.ttypes ? ' wt' : ''}${R.sel.includes(i) ? ' used' : ''}" data-t="${i}"${tt(i)}>${ts(i)}${esc(w)}</button>`).join('');
    $('#chk').disabled = !R.sel.length || R.done;
    $$('#pool .tile').forEach(b => (b.onclick = () => { if (R.done) return; sfx('tap'); R.sel.push(+b.dataset.t); tiles(); }));
    $$('#ans .tile').forEach(b => (b.onclick = () => { if (R.done) return; R.sel.splice(+b.dataset.k, 1); tiles(); }));
  }

  function resolve(ok, i) {
    if (R.done) return;
    R.done = true;
    const x = R.qs[R.i];
    if (x.options) $$('.opt').forEach((b, j) => { b.disabled = true; if (norm(x.options[j]) === norm(x.answer)) b.classList.add('ok'); else if (j === i) b.classList.add('no'); });
    if (x.kind === 'spot') { $$('.spot .sw').forEach((b, j) => { b.disabled = true; if (x.hit.includes(j)) b.classList.add('ok'); else if (j === i) b.classList.add('no'); }); $('.spot').classList.add('shown'); }
    if (x.kind === 'build') { $('#ans').classList.add(ok ? 'ok' : 'no'); $('#chk').hidden = true; $$('.tile').forEach(b => (b.disabled = true)); }
    if (x.kind === 'say') { clearInterval(qTimer); try { recog?.abort(); } catch { /* none */ } const j = $('#judge'); if (j) j.innerHTML = ''; const m = $('#mic'); if (m) m.disabled = true; }
    R.n++;
    let pts = 0;
    if (ok) {
      R.ok++; R.combo++; R.best = Math.max(R.best, R.combo);
      pts = blitz ? 2 + Math.min(3, R.combo - 1) : 5 + Math.min(5, R.combo - 1) + (Date.now() - R.qt < 6000 && x.kind !== 'build' ? 2 : 0) + (x.kind === 'say' ? 3 : 0);
      if (x.gold) pts *= 2;
      R.xp += pts;
      sfx(R.combo > 0 && R.combo % 5 === 0 ? 'combo' : 'ok');
    } else {
      R.combo = 0; R.wrong.add(x.card.id);
      sfx('bad');
      // A missed phrase comes back: three questions later, then once more at the end if it is missed again.
      const n = R.retries.get(x.card.id) || 0;
      if (!blitz && !rush && n < 2) {
        R.retries.set(x.card.id, n + 1);
        R.qs.splice(n === 0 ? Math.min(R.qs.length, R.i + 4) : R.qs.length, 0, { ...x, retry: true, gold: false });
      }
    }
    comboUI();
    setKin(ok ? (R.combo >= 3 ? 'fire happy' : 'happy') : 'sad');
    // a right answer: Kin catches a word of it with his tongue
    if (ok && !blitz && x.card?.front) {
      const words = String(x.card.front).replace(/[.,!?;:«»"]/g, '').split(/\s+/).filter(w => w.length > 2);
      const w = x.card.front.length <= 16 ? x.card.front : words.sort((a, b) => b.length - a.length)[0];
      setTimeout(() => catchWord($('#pk .kin'), w, { quiet: true }), 120);
    }
    const picked = x.kind === 'spot' ? $$('.spot .sw')[i] : i >= 0 ? $$('.opt')[i] : x.kind === 'build' ? $('#ans') : null;
    if (picked) { picked.classList.add(ok ? 'pop' : 'shake'); }
    if (ok && blitz) flyXp(picked || $('#pk'), pts);
    const given = x.kind === 'build' ? R.sel.map(k => x.tiles[k]).join(' ')
      : x.kind === 'dict' ? ($('#dict')?.value || '').trim()
      : x.kind === 'say' ? (x.said || '')
      : x.kind === 'spot' ? (i >= 0 ? String(x.words?.[i]?.w ?? x.words?.[i] ?? '') : '')
      : x.options && i >= 0 ? x.options[i] : '';
    opts.onAnswer(x.card, ok, { kind: x.kind, given, expected: x.kind === 'spot' ? (x.hit || []).map(j => x.words?.[j]?.w ?? x.words?.[j]).join(' ') : x.answer || x.card.front, retry: !!x.retry });
    if (blitz) { setTimeout(() => { R.i++; ask(); }, ok ? 260 : 700); return; }
    if (x.kind === 'dict') { const d = $('#dict'); d.disabled = true; d.classList.add(ok ? 'ok' : 'no'); $('#chk').hidden = true; }
    if (x.kind !== 'mean' && x.kind !== 'hear') opts.speak(x.card, x.ear ? { ...(x.ear.noise ? { noise: true } : {}), ...(ok ? {} : { rate: 0.85 }) } : null);
    // Like Duolingo: the verdict lands the instant you answer, right under your thumb.
    const phrase = x.card.to ? `${x.card.from ? `<span class="kfrom">${hl(x.card.from)} → </span>` : ''}${hl(x.card.to)}` : esc(x.card.front);
    $('#fb').innerHTML = ok
      ? `<div class="fb good">
      <div class="fbh"><span class="fbi">${IC.check || '✓'}</span><h3>${STREAK(R.combo) || pick(GOOD)}</h3>${pts ? `<b class="fbxp">+${pts} XP</b>` : ''}</div>
      <div class="pair sm">${phrase}</div>
      <button class="btn bt" id="next">Continue</button></div>`
      : `<div class="fb bad">
      <div class="fbh"><span class="fbi">${IC.x || '✕'}</span><h3>${pick(MISS)}</h3></div>
      ${missBody(x, phrase)}
      <button class="btn bt" id="next">Got it</button></div>`;
    document.body.classList.add('fbopen');
    const nextQ = () => { if (R.advanced === R.i) return; R.advanced = R.i; clearTimeout(R.auto); document.removeEventListener('pointerdown', R.skip, true); R.i++; ask(); };
    $('#next').onclick = nextQ;
    // A right answer stays long enough to enjoy (about 2 s), then moves on; a tap anywhere skips the wait.
    if (ok) {
      R.skip = e => {
        if (e.target.closest('#quit')) return;
        e.preventDefault(); e.stopPropagation();
        // swallow the click that follows this tap, so it cannot answer the next question
        const eat = ev => { ev.preventDefault(); ev.stopPropagation(); };
        document.addEventListener('click', eat, { capture: true, once: true });
        setTimeout(() => document.removeEventListener('click', eat, true), 450);
        nextQ();
      };
      setTimeout(() => { if (R.advanced !== R.i) document.addEventListener('pointerdown', R.skip, true); }, 120);
      if (!reduceMotion()) {
        const bar = $('#fb .fb');
        const ms = x.kind === 'build' || x.kind === 'say' || x.kind === 'gap' ? 2600 : 1900;
        bar.style.setProperty('--t', `${ms}ms`);
        bar.classList.add('auto');
        R.auto = setTimeout(nextQ, ms);
      }
    }
  }

  function finish() {
    if (R.finished) return;
    R.finished = true;
    stop();
    const perfect = !blitz && R.n > 0 && R.wrong.size === 0;
    if (perfect) R.xp += 10;
    opts.onDone({ xp: R.xp, ok: R.ok, n: R.n, best: R.best, perfect, secs: Math.round((Date.now() - R.t0) / 1000), wrong: R.wrong });
  }

  document.onkeydown = e => {
    if (!document.body.classList.contains('playing')) return;
    const x = R.qs[R.i];
    if (!x) return;
    if (R.done && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); $('#next')?.click(); }
    else if (!R.done && x.options && ['1', '2', '3', '4'].includes(e.key)) $$('.opt')[+e.key - 1]?.click();
    else if (x.kind === 'intro' && e.key === 'Enter') $('#got')?.click();
  };
  ask();
}

export { confetti };
