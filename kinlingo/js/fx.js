// Sounds, haptics, confetti and Kin, the mascot.
let AC = null;
export const prefs = {
  get fx() { return localStorage.getItem('kl.fx') !== '0'; },
  set fx(v) { localStorage.setItem('kl.fx', v ? '1' : '0'); },
};

export function sfx(kind) {
  // every happy sound is also a happy Kin
  if (kind === 'coin' || kind === 'lvl' || kind === 'combo') cheer();
  if (!prefs.fx) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const seq = {
      ok: [[784, 0, .09], [1175, .08, .16]],
      bad: [[220, 0, .14], [165, .12, .22]],
      combo: [[659, 0, .08], [784, .07, .08], [988, .14, .08], [1319, .21, .2]],
      lvl: [[523, 0, .12], [659, .12, .12], [784, .24, .12], [1047, .36, .35], [1319, .5, .4]],
      tap: [[1400, 0, .03]],
      soft: [[660, 0, .05]],
      coin: [[988, 0, .07], [1319, .07, .22]],
      open: [[392, 0, .1], [523, .1, .1], [659, .2, .1], [784, .3, .1], [1047, .4, .3]],
    }[kind];
    const now = AC.currentTime;
    seq.forEach(([f, t, d]) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(.0001, now + t);
      g.gain.exponentialRampToValueAtTime(kind === 'bad' ? .04 : kind === 'soft' ? .025 : .1, now + t + .012);
      g.gain.exponentialRampToValueAtTime(.0001, now + t + d);
      o.connect(g).connect(AC.destination);
      o.start(now + t);
      o.stop(now + t + d + .05);
    });
  } catch { /* no audio */ }
  try {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    if (kind === 'soft') return;
    if (navigator.vibrate) navigator.vibrate(kind === 'bad' ? [25, 30, 25] : kind === 'tap' ? 5 : 12);
  } catch { /* no vibration */ }
}

// Confetti on a full-screen canvas.
let cv, cx, parts = [], raf = 0;
export function confetti(n = 120) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!cv) {
    cv = document.createElement('canvas');
    cv.className = 'fx';
    document.body.appendChild(cv);
    cx = cv.getContext('2d');
  }
  cv.width = innerWidth * devicePixelRatio;
  cv.height = innerHeight * devicePixelRatio;
  const C = ['#1a7fe8', '#ff8a1f', '#2fcf6b', '#8b5cf6', '#ffc531', '#ff4fa0', '#ffffff'];
  for (let i = 0; i < n; i++) parts.push({
    x: innerWidth / 2 + (Math.random() - .5) * 80, y: innerHeight * .35,
    vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 4,
    c: C[Math.floor(Math.random() * C.length)], a: Math.random() * 6, va: (Math.random() - .5) * .4, life: 0,
  });
  if (!raf) raf = requestAnimationFrame(tick);
}
function tick() {
  const d = devicePixelRatio;
  cx.clearRect(0, 0, cv.width, cv.height);
  parts = parts.filter(p => p.life < 140 && p.y < innerHeight + 20);
  for (const p of parts) {
    p.life++; p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va;
    cx.save(); cx.translate(p.x * d, p.y * d); cx.rotate(p.a); cx.fillStyle = p.c;
    cx.fillRect(-p.r * d / 2, -p.r * d / 4, p.r * d, p.r * d / 2); cx.restore();
  }
  raf = parts.length ? requestAnimationFrame(tick) : 0;
  if (!raf) cx.clearRect(0, 0, cv.width, cv.height);
}

// Kin's colours: combinations inspired by real chameleon varieties. Each language gets its own
// by default; the learner can pick another on the You page. kc is his body, band the stripes
// across him, stripe the light line along his side and lips, belly his underside.
export const KIN_SCHEMES = [
  { id: 'jade', name: 'Jade', kc: '#2fcf6b', band: '#0f6f78', stripe: '#fff1b0', belly: '#eaf8dc' },
  { id: 'nosybe', name: 'Nosy Be blue', kc: '#2f8fe6', band: '#0d3b8c', stripe: '#c8ecff', belly: '#e2f2ff' },
  { id: 'ambilobe', name: 'Ambilobe red', kc: '#e8473a', band: '#2752c4', stripe: '#ffd84a', belly: '#ffe4cc' },
  { id: 'ambanja', name: 'Ambanja turquoise', kc: '#18b6ae', band: '#0b4a78', stripe: '#ffe25c', belly: '#d9f6f1' },
  { id: 'panther', name: 'Panther', kc: '#2fbf8f', band: '#e83a7a', stripe: '#ffd23a', belly: '#eafff5' },
  { id: 'lagoon', name: 'Lagoon and mango', kc: '#14b4c9', band: '#f07a1a', stripe: '#ffe27a', belly: '#fff0d4' },
  { id: 'sunset', name: 'Sunset', kc: '#ff8a1f', band: '#c0341b', stripe: '#fff0a0', belly: '#ffe9cc' },
  { id: 'violet', name: 'Violet', kc: '#8b5cf0', band: '#36288c', stripe: '#f7c6ff', belly: '#efe7ff' },
  { id: 'rose', name: 'Rose', kc: '#ff5fa2', band: '#8c1f6c', stripe: '#ffe1f1', belly: '#ffe9f3' },
  { id: 'lime', name: 'Lime', kc: '#9bd71f', band: '#19897a', stripe: '#f4ff9c', belly: '#f4ffd9' },
  { id: 'gold', name: 'Gold', kc: '#f2c11f', band: '#b5560f', stripe: '#fff7c2', belly: '#fff7de' },
  { id: 'emerald', name: 'Emerald night', kc: '#1e9a5b', band: '#0a3b3b', stripe: '#7ff0c2', belly: '#daf3e6' },
  { id: 'coral', name: 'Coral reef', kc: '#ff7a5c', band: '#189ab0', stripe: '#ffe7a2', belly: '#ffeae2' },
  { id: 'sky', name: 'Sky', kc: '#5cc6ff', band: '#2a69d8', stripe: '#ffffff', belly: '#e7f7ff' },
  { id: 'forest', name: 'Forest', kc: '#4b8b2a', band: '#23441a', stripe: '#dbe96c', belly: '#e9f1d2' },
  { id: 'ruby', name: 'Ruby and emerald', kc: '#d81f4a', band: '#1f9a5a', stripe: '#ffd1a2', belly: '#ffe1e5' },
  { id: 'midnight', name: 'Midnight', kc: '#3b4bd8', band: '#121a5c', stripe: '#8be1ff', belly: '#e1e7ff' },
  { id: 'peach', name: 'Peach', kc: '#ffb18a', band: '#e05a6b', stripe: '#fff1d9', belly: '#fff3eb' },
  { id: 'mint', name: 'Mint candy', kc: '#5be0b8', band: '#ff6fa1', stripe: '#ffffff', belly: '#e9fff7' },
  { id: 'lava', name: 'Lava', kc: '#3a3a46', band: '#ff5a1f', stripe: '#ffb02e', belly: '#d9d9e0' },
];
if (typeof window !== 'undefined') window.KIN_SCHEMES = KIN_SCHEMES;
const hashOf = s => [...String(s || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export function kinSchemeFor(lang) {
  const id = localStorage.getItem(`kl.kin.${lang || 'any'}`);
  return KIN_SCHEMES.find(k => k.id === id) || (lang ? KIN_SCHEMES[hashOf(lang) % KIN_SCHEMES.length] : KIN_SCHEMES[0]);
}
export function setKinScheme(lang, id) { localStorage.setItem(`kl.kin.${lang || 'any'}`, id); applyKinScheme(lang); }
let kinLang = null;
export function applyKinScheme(lang) {
  kinLang = lang;
  const k = kinSchemeFor(lang), st = document.documentElement.style;
  if (st.getPropertyValue('--kc') === k.kc && st.getPropertyValue('--kband') === k.band) return k;
  st.setProperty('--kc', k.kc); st.setProperty('--kband', k.band); st.setProperty('--kstripe', k.stripe); st.setProperty('--kbelly', k.belly);
  return k;
}

// Kin: a chameleon. Like the learner, it changes colour with every language.
// Moods: idle, happy, sad, fire, wave, think, hear.
// Kin, drawn like a naturalist's plate: a veiled chameleon in profile, gripping his branch.
// Every Kin gets its own ids for its gradients, so each one can wear its own colours.
let kinSeq = 0;
export function kin(cls = 'idle') { return kinPhoto(cls); }
// Kin traced from a photo of a real panther chameleon: same outline, his own colours.
function kinPhoto(cls = 'idle') {
  const id = `p${++kinSeq}`;
  return `<svg class="kin ${cls}" viewBox="0 0 120 120" aria-hidden="true" data-eye="18.14 56.53" data-mouth="3.54 61.63" data-gaze="2.4">
  <defs><clipPath id="kc${id}"><path d="M3.3 60.8C2.8 61.3 3.1 61.4 3.3 61.8C3.4 62.1 4.1 62.4 4.3 63.1C4.6 63.8 4.3 64.8 4.9 65.8C5.5 66.7 7.2 68.5 8.1 68.9C8.9 69.3 9.4 68.3 10.0 68.2C10.5 68.1 10.5 67.9 11.3 68.2C12.1 68.4 13.8 69.5 14.7 69.7C15.5 69.8 15.4 69.1 16.5 69.3C17.7 69.4 20.1 70.5 21.5 70.7C22.9 71.0 24.0 70.9 24.7 70.9C25.4 70.8 25.1 70.4 25.6 70.3C26.2 70.3 27.2 70.7 27.9 70.7C28.7 70.8 29.4 70.9 30.1 70.7C30.7 70.6 31.3 70.0 31.8 69.8C32.3 69.6 32.6 69.7 32.9 69.8C33.2 69.9 33.3 70.0 33.4 70.3C33.6 70.6 33.0 71.1 33.7 71.5C34.4 72.0 36.8 72.6 37.7 73.0C38.6 73.4 38.7 73.7 39.0 74.1C39.4 74.5 39.3 75.0 39.9 75.3C40.4 75.6 41.9 75.7 42.4 76.0C42.9 76.2 42.9 76.2 42.9 76.6C43.0 77.1 43.0 78.0 42.8 78.5C42.6 79.0 42.3 79.5 42.0 79.9C41.7 80.2 41.7 80.5 41.2 80.5C40.7 80.5 39.6 79.9 39.2 80.0C38.7 80.1 38.8 80.9 38.5 81.2C38.2 81.5 37.5 81.5 37.2 82.0C36.8 82.5 36.7 83.8 36.4 84.4C36.0 85.0 35.5 85.0 35.0 85.5C34.6 85.9 34.0 86.5 33.8 87.1C33.6 87.6 33.7 88.5 33.7 88.8C33.7 89.2 33.7 89.1 34.0 89.1C34.2 89.1 35.1 88.8 35.4 89.0C35.8 89.1 35.8 89.8 36.1 89.9C36.4 90.0 36.7 90.1 37.0 89.8C37.3 89.5 37.6 88.6 38.0 88.2C38.3 87.7 38.8 87.3 39.2 87.0C39.6 86.6 40.3 86.5 40.5 86.1C40.8 85.8 40.6 85.1 40.8 84.7C41.0 84.2 41.5 83.8 41.9 83.6C42.2 83.4 42.0 83.4 42.7 83.3C43.3 83.3 44.3 84.1 45.9 83.3C47.5 82.6 50.9 79.4 52.2 78.6C53.4 77.9 52.0 78.3 53.4 78.6C54.8 79.0 58.6 80.5 60.6 80.9C62.6 81.4 64.3 81.2 65.3 81.5C66.4 81.7 66.2 82.0 66.9 82.3C67.6 82.5 68.7 82.8 69.5 82.9C70.2 83.0 71.0 82.9 71.3 82.9C71.7 83.0 71.7 83.2 71.7 83.3C71.8 83.5 71.8 83.7 71.7 83.9C71.7 84.0 71.6 84.2 71.3 84.3C71.1 84.4 70.6 84.1 70.3 84.4C70.0 84.7 69.9 85.7 69.6 86.0C69.3 86.3 68.9 85.9 68.4 86.3C67.9 86.6 67.3 87.6 66.8 88.0C66.3 88.4 65.7 88.3 65.3 88.6C64.9 88.8 64.6 89.1 64.4 89.4C64.2 89.6 64.2 89.9 64.2 90.2C64.3 90.5 64.4 90.8 64.6 91.1C64.9 91.4 65.0 91.7 65.7 91.8C66.4 91.9 67.8 92.0 68.8 91.8C69.8 91.6 71.2 90.9 71.9 90.6C72.6 90.2 72.9 89.7 73.1 89.5C73.3 89.3 73.0 89.3 73.1 89.1C73.2 88.9 73.4 88.7 73.6 88.6C73.9 88.4 74.3 88.4 74.6 88.4C74.8 88.5 74.9 88.8 75.2 88.8C75.6 88.9 76.2 88.7 76.6 88.6C77.0 88.4 77.4 88.1 77.6 87.9C77.9 87.6 78.1 87.4 78.2 87.1C78.3 86.8 78.3 86.6 78.2 86.3C78.1 86.0 77.7 85.6 77.6 85.3C77.5 85.1 77.6 85.0 77.6 84.8C77.7 84.7 77.7 84.5 78.0 84.4C78.4 84.3 79.0 84.3 79.6 84.0C80.3 83.7 80.8 82.7 81.7 82.4C82.5 82.1 83.8 82.1 84.7 82.1C85.7 82.2 86.0 82.0 87.4 82.7C88.8 83.3 92.2 85.5 93.0 86.1C93.9 86.8 93.4 86.5 92.8 86.7C92.2 86.9 90.4 87.2 89.6 87.5C88.8 87.8 88.4 88.1 88.0 88.7C87.5 89.3 87.2 90.3 87.0 91.1C86.9 91.9 87.0 92.8 87.2 93.4C87.3 93.9 87.8 94.2 88.0 94.5C88.1 94.7 87.9 94.9 88.1 95.1C88.3 95.4 89.0 95.5 89.2 96.1C89.4 96.6 89.2 97.9 89.3 98.3C89.4 98.8 89.5 98.8 89.7 99.0C89.9 99.2 90.1 99.5 90.4 99.5C90.7 99.6 91.3 99.5 91.6 99.5C91.9 99.6 92.0 99.6 92.1 99.9C92.2 100.3 92.1 100.9 92.4 101.4C92.6 102.0 93.2 102.9 93.6 103.3C94.0 103.7 94.2 103.7 94.7 103.8C95.1 103.9 95.8 103.8 96.1 103.8C96.5 103.9 96.6 103.9 96.7 104.2C96.8 104.6 96.7 105.5 96.8 106.0C96.9 106.4 96.7 106.7 97.5 106.9C98.3 107.1 100.5 106.9 101.6 107.2C102.8 107.5 103.7 108.5 104.3 108.8C104.9 109.1 104.6 109.2 105.4 108.9C106.2 108.7 107.9 108.0 109.1 107.2C110.3 106.3 111.7 104.8 112.5 103.8C113.2 102.9 113.2 102.7 113.6 101.6C113.9 100.4 114.5 98.2 114.6 96.9C114.8 95.5 114.9 95.1 114.5 93.4C114.1 91.6 113.3 88.4 112.3 86.3C111.4 84.2 110.5 82.8 109.0 80.7C107.5 78.5 104.8 75.4 103.4 73.4C101.9 71.4 100.8 69.7 100.2 68.7C99.5 67.7 100.6 68.9 99.6 67.5C98.6 66.1 95.6 62.1 94.1 60.3C92.7 58.5 92.4 58.2 90.9 56.8C89.4 55.4 87.2 53.4 85.0 51.8C82.8 50.3 79.7 48.7 77.8 47.7C75.9 46.7 75.2 46.5 73.6 45.9C72.1 45.4 70.4 45.0 68.5 44.6C66.7 44.2 64.1 43.8 62.6 43.7C61.1 43.5 60.3 43.7 59.5 43.7C58.8 43.6 58.6 43.3 58.1 43.3C57.6 43.2 57.0 43.5 56.5 43.5C56.0 43.5 55.4 43.3 55.0 43.3C54.6 43.3 54.4 43.6 54.1 43.5C53.7 43.5 53.4 43.1 53.0 43.1C52.6 43.2 52.1 43.7 51.8 43.8C51.4 43.9 51.1 43.4 50.8 43.5C50.5 43.6 50.4 44.2 50.0 44.3C49.7 44.5 49.2 44.4 48.8 44.6C48.5 44.8 48.4 45.5 48.0 45.7C47.6 45.8 47.0 45.7 46.5 45.5C46.1 45.4 46.2 44.7 45.6 44.6C45.1 44.5 43.7 44.7 43.2 44.9C42.7 45.1 42.9 45.4 42.4 45.7C41.9 45.9 40.9 46.2 40.4 46.5C39.9 46.8 40.1 47.0 39.6 47.3C39.1 47.5 37.9 47.9 37.4 48.0C37.0 48.0 37.2 48.0 37.0 47.6C36.9 47.1 36.6 45.7 36.4 45.1C36.1 44.5 35.9 44.2 35.6 43.9C35.2 43.6 34.8 43.5 34.2 43.4C33.6 43.3 32.9 43.1 32.1 43.1C31.3 43.2 30.1 43.4 29.5 43.5C28.9 43.7 28.9 44.0 28.5 44.2C28.0 44.4 27.3 44.3 26.9 44.5C26.4 44.7 26.0 45.1 25.6 45.3C25.3 45.5 24.9 45.3 24.6 45.5C24.2 45.8 23.9 46.5 23.5 46.8C23.1 47.0 22.6 47.0 22.2 47.3C21.7 47.6 21.5 48.2 20.8 48.4C20.1 48.5 18.9 48.3 18.0 48.4C17.1 48.4 16.1 48.5 15.2 48.9C14.3 49.3 13.5 49.9 12.6 50.8C11.8 51.6 10.7 53.2 10.1 53.9C9.5 54.5 9.3 54.3 9.2 54.5C9.0 54.7 9.5 54.6 9.0 55.1C8.6 55.6 7.0 56.9 6.5 57.5C6.0 58.1 6.5 58.1 5.9 58.7C5.4 59.2 3.7 60.3 3.3 60.8Z"/></clipPath>
    <linearGradient id="kb${id}" gradientUnits="userSpaceOnUse" x1="0" y1="43" x2="0" y2="82"><stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 66%, #000)"/><stop offset=".3" style="stop-color:var(--kc)"/><stop offset=".62" style="stop-color:color-mix(in srgb, var(--kc) 78%, var(--kbelly))"/><stop offset=".8" style="stop-color:color-mix(in srgb, var(--kc) 90%, var(--kbelly))"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--kc) 84%, #000)"/></linearGradient>
    <radialGradient id="ke${id}" cx=".38" cy=".32" r=".75"><stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 60%, #fff)"/><stop offset=".55" style="stop-color:var(--kc)"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--kc) 55%, #000)"/></radialGradient>
    <pattern id="kg${id}" width="1.9" height="1.65" patternUnits="userSpaceOnUse" patternTransform="rotate(8)"><circle cx=".5" cy=".5" r=".6" fill="#fff" fill-opacity=".16"/><circle cx="1.45" cy="1.3" r=".6" fill="#fff" fill-opacity=".12"/><circle cx=".55" cy=".62" r=".65" fill="none" stroke="#000" stroke-opacity=".1" stroke-width=".22"/><circle cx="1.5" cy="1.42" r=".65" fill="none" stroke="#000" stroke-opacity=".08" stroke-width=".22"/></pattern></defs>
  <g class="waves" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M6 20h10M11 15v10"/><path d="M104 14h10M109 9v10"/></g>
  <g class="bd">
    <ellipse cx="60" cy="114" rx="46" ry="3.5" fill="var(--line)" opacity=".7"/>
    <g class="branch3"><path class="branch" d="M6 100Q60 92 118 98" fill="none" stroke="#7a5636" stroke-width="11"/><path d="M6 100Q60 92 118 98" transform="translate(0 3.6)" fill="none" stroke="#4f331f" stroke-width="3.4" opacity=".75"/><path d="M6 100Q60 92 118 98" transform="translate(0 -3.1)" fill="none" stroke="#a47a52" stroke-width="4.4"/><path d="M6 100Q60 92 118 98" transform="translate(0 -4.4)" fill="none" stroke="#d4ae84" stroke-width="1" opacity=".8"/><path class="bark" d="M24 97.5q5-.6 10-1.6M40 95.4q6-.9 9-1.1M70 94.7q7 .1 11 .5M98 96.2q5 .4 9 .9M30 100q4-.8 7-1M84 98.4q5 .2 8 .7" fill="none" stroke="#5a3b24" stroke-width=".9" stroke-linecap="round" opacity=".75"/><ellipse cx="6" cy="100" rx="2.4" ry="5.5" fill="#cfa36c" stroke="#7a5636" stroke-width="1"/><ellipse cx="6" cy="100" rx="1.1" ry="2.6" fill="none" stroke="#a8783f" stroke-width=".7"/><path d="M118 98q2 .2 2 0" fill="none" stroke="#7a5636" stroke-width="7" stroke-linecap="round"/></g>
    <g class="leaves"><path class="twig" d="M17 93q-3-6 0-11" fill="none" stroke="#8a6a4a" stroke-width="2.4" stroke-linecap="round"/>
      <g class="leaf l1"><path d="M17 82q-10-3-12-13 10 1 12 13z" fill="#4f9e35"/><path d="M17 82q-5-6-10-11" fill="none" stroke="#b6dc84" stroke-width=".9"/></g>
      <g class="leaf l2"><path d="M17 86q7-7 16-6-6 9-16 6z" fill="#6cb843"/><path d="M17 86q8-4 14-5" fill="none" stroke="#d2ec9c" stroke-width=".9"/></g>
      <g class="leaf l3"><path d="M14 104q-7 3-8 11 8-2 8-11z" fill="#3f8a2e"/></g>
      <g class="leaf l4"><path d="M113 101q6 5 6 13-7-4-6-13z" fill="#5aa63a"/></g></g>
    <ellipse class="bshadow" cx="56" cy="91.2" rx="30" ry="2.3"/>
    <g class="sway">
      <path class="ph" d="M3.3 60.8C2.8 61.3 3.1 61.4 3.3 61.8C3.4 62.1 4.1 62.4 4.3 63.1C4.6 63.8 4.3 64.8 4.9 65.8C5.5 66.7 7.2 68.5 8.1 68.9C8.9 69.3 9.4 68.3 10.0 68.2C10.5 68.1 10.5 67.9 11.3 68.2C12.1 68.4 13.8 69.5 14.7 69.7C15.5 69.8 15.4 69.1 16.5 69.3C17.7 69.4 20.1 70.5 21.5 70.7C22.9 71.0 24.0 70.9 24.7 70.9C25.4 70.8 25.1 70.4 25.6 70.3C26.2 70.3 27.2 70.7 27.9 70.7C28.7 70.8 29.4 70.9 30.1 70.7C30.7 70.6 31.3 70.0 31.8 69.8C32.3 69.6 32.6 69.7 32.9 69.8C33.2 69.9 33.3 70.0 33.4 70.3C33.6 70.6 33.0 71.1 33.7 71.5C34.4 72.0 36.8 72.6 37.7 73.0C38.6 73.4 38.7 73.7 39.0 74.1C39.4 74.5 39.3 75.0 39.9 75.3C40.4 75.6 41.9 75.7 42.4 76.0C42.9 76.2 42.9 76.2 42.9 76.6C43.0 77.1 43.0 78.0 42.8 78.5C42.6 79.0 42.3 79.5 42.0 79.9C41.7 80.2 41.7 80.5 41.2 80.5C40.7 80.5 39.6 79.9 39.2 80.0C38.7 80.1 38.8 80.9 38.5 81.2C38.2 81.5 37.5 81.5 37.2 82.0C36.8 82.5 36.7 83.8 36.4 84.4C36.0 85.0 35.5 85.0 35.0 85.5C34.6 85.9 34.0 86.5 33.8 87.1C33.6 87.6 33.7 88.5 33.7 88.8C33.7 89.2 33.7 89.1 34.0 89.1C34.2 89.1 35.1 88.8 35.4 89.0C35.8 89.1 35.8 89.8 36.1 89.9C36.4 90.0 36.7 90.1 37.0 89.8C37.3 89.5 37.6 88.6 38.0 88.2C38.3 87.7 38.8 87.3 39.2 87.0C39.6 86.6 40.3 86.5 40.5 86.1C40.8 85.8 40.6 85.1 40.8 84.7C41.0 84.2 41.5 83.8 41.9 83.6C42.2 83.4 42.0 83.4 42.7 83.3C43.3 83.3 44.3 84.1 45.9 83.3C47.5 82.6 50.9 79.4 52.2 78.6C53.4 77.9 52.0 78.3 53.4 78.6C54.8 79.0 58.6 80.5 60.6 80.9C62.6 81.4 64.3 81.2 65.3 81.5C66.4 81.7 66.2 82.0 66.9 82.3C67.6 82.5 68.7 82.8 69.5 82.9C70.2 83.0 71.0 82.9 71.3 82.9C71.7 83.0 71.7 83.2 71.7 83.3C71.8 83.5 71.8 83.7 71.7 83.9C71.7 84.0 71.6 84.2 71.3 84.3C71.1 84.4 70.6 84.1 70.3 84.4C70.0 84.7 69.9 85.7 69.6 86.0C69.3 86.3 68.9 85.9 68.4 86.3C67.9 86.6 67.3 87.6 66.8 88.0C66.3 88.4 65.7 88.3 65.3 88.6C64.9 88.8 64.6 89.1 64.4 89.4C64.2 89.6 64.2 89.9 64.2 90.2C64.3 90.5 64.4 90.8 64.6 91.1C64.9 91.4 65.0 91.7 65.7 91.8C66.4 91.9 67.8 92.0 68.8 91.8C69.8 91.6 71.2 90.9 71.9 90.6C72.6 90.2 72.9 89.7 73.1 89.5C73.3 89.3 73.0 89.3 73.1 89.1C73.2 88.9 73.4 88.7 73.6 88.6C73.9 88.4 74.3 88.4 74.6 88.4C74.8 88.5 74.9 88.8 75.2 88.8C75.6 88.9 76.2 88.7 76.6 88.6C77.0 88.4 77.4 88.1 77.6 87.9C77.9 87.6 78.1 87.4 78.2 87.1C78.3 86.8 78.3 86.6 78.2 86.3C78.1 86.0 77.7 85.6 77.6 85.3C77.5 85.1 77.6 85.0 77.6 84.8C77.7 84.7 77.7 84.5 78.0 84.4C78.4 84.3 79.0 84.3 79.6 84.0C80.3 83.7 80.8 82.7 81.7 82.4C82.5 82.1 83.8 82.1 84.7 82.1C85.7 82.2 86.0 82.0 87.4 82.7C88.8 83.3 92.2 85.5 93.0 86.1C93.9 86.8 93.4 86.5 92.8 86.7C92.2 86.9 90.4 87.2 89.6 87.5C88.8 87.8 88.4 88.1 88.0 88.7C87.5 89.3 87.2 90.3 87.0 91.1C86.9 91.9 87.0 92.8 87.2 93.4C87.3 93.9 87.8 94.2 88.0 94.5C88.1 94.7 87.9 94.9 88.1 95.1C88.3 95.4 89.0 95.5 89.2 96.1C89.4 96.6 89.2 97.9 89.3 98.3C89.4 98.8 89.5 98.8 89.7 99.0C89.9 99.2 90.1 99.5 90.4 99.5C90.7 99.6 91.3 99.5 91.6 99.5C91.9 99.6 92.0 99.6 92.1 99.9C92.2 100.3 92.1 100.9 92.4 101.4C92.6 102.0 93.2 102.9 93.6 103.3C94.0 103.7 94.2 103.7 94.7 103.8C95.1 103.9 95.8 103.8 96.1 103.8C96.5 103.9 96.6 103.9 96.7 104.2C96.8 104.6 96.7 105.5 96.8 106.0C96.9 106.4 96.7 106.7 97.5 106.9C98.3 107.1 100.5 106.9 101.6 107.2C102.8 107.5 103.7 108.5 104.3 108.8C104.9 109.1 104.6 109.2 105.4 108.9C106.2 108.7 107.9 108.0 109.1 107.2C110.3 106.3 111.7 104.8 112.5 103.8C113.2 102.9 113.2 102.7 113.6 101.6C113.9 100.4 114.5 98.2 114.6 96.9C114.8 95.5 114.9 95.1 114.5 93.4C114.1 91.6 113.3 88.4 112.3 86.3C111.4 84.2 110.5 82.8 109.0 80.7C107.5 78.5 104.8 75.4 103.4 73.4C101.9 71.4 100.8 69.7 100.2 68.7C99.5 67.7 100.6 68.9 99.6 67.5C98.6 66.1 95.6 62.1 94.1 60.3C92.7 58.5 92.4 58.2 90.9 56.8C89.4 55.4 87.2 53.4 85.0 51.8C82.8 50.3 79.7 48.7 77.8 47.7C75.9 46.7 75.2 46.5 73.6 45.9C72.1 45.4 70.4 45.0 68.5 44.6C66.7 44.2 64.1 43.8 62.6 43.7C61.1 43.5 60.3 43.7 59.5 43.7C58.8 43.6 58.6 43.3 58.1 43.3C57.6 43.2 57.0 43.5 56.5 43.5C56.0 43.5 55.4 43.3 55.0 43.3C54.6 43.3 54.4 43.6 54.1 43.5C53.7 43.5 53.4 43.1 53.0 43.1C52.6 43.2 52.1 43.7 51.8 43.8C51.4 43.9 51.1 43.4 50.8 43.5C50.5 43.6 50.4 44.2 50.0 44.3C49.7 44.5 49.2 44.4 48.8 44.6C48.5 44.8 48.4 45.5 48.0 45.7C47.6 45.8 47.0 45.7 46.5 45.5C46.1 45.4 46.2 44.7 45.6 44.6C45.1 44.5 43.7 44.7 43.2 44.9C42.7 45.1 42.9 45.4 42.4 45.7C41.9 45.9 40.9 46.2 40.4 46.5C39.9 46.8 40.1 47.0 39.6 47.3C39.1 47.5 37.9 47.9 37.4 48.0C37.0 48.0 37.2 48.0 37.0 47.6C36.9 47.1 36.6 45.7 36.4 45.1C36.1 44.5 35.9 44.2 35.6 43.9C35.2 43.6 34.8 43.5 34.2 43.4C33.6 43.3 32.9 43.1 32.1 43.1C31.3 43.2 30.1 43.4 29.5 43.5C28.9 43.7 28.9 44.0 28.5 44.2C28.0 44.4 27.3 44.3 26.9 44.5C26.4 44.7 26.0 45.1 25.6 45.3C25.3 45.5 24.9 45.3 24.6 45.5C24.2 45.8 23.9 46.5 23.5 46.8C23.1 47.0 22.6 47.0 22.2 47.3C21.7 47.6 21.5 48.2 20.8 48.4C20.1 48.5 18.9 48.3 18.0 48.4C17.1 48.4 16.1 48.5 15.2 48.9C14.3 49.3 13.5 49.9 12.6 50.8C11.8 51.6 10.7 53.2 10.1 53.9C9.5 54.5 9.3 54.3 9.2 54.5C9.0 54.7 9.5 54.6 9.0 55.1C8.6 55.6 7.0 56.9 6.5 57.5C6.0 58.1 6.5 58.1 5.9 58.7C5.4 59.2 3.7 60.3 3.3 60.8Z" fill="url(#kb${id})"/>
      <g clip-path="url(#kc${id})">
        <path class="kbands" d="M38.58 47.02C39.58 55.02 40.39 66.89 41.19 74.89L43.2 74.89C42.8 66.89 43.6 55.02 44.6 47.02ZM51.98 44.61C52.98 52.61 53.89 69.3 54.72 77.3L57 77.3C56.63 69.3 57.54 52.61 58.54 44.61ZM65.38 45.68C66.38 53.68 67.19 69.84 67.99 77.84L70 77.84C69.6 69.84 70.4 53.68 71.4 45.68ZM77.98 50.5C78.98 58.5 79.67 69.57 80.45 77.57L82.19 77.57C81.77 69.57 82.46 58.5 83.46 50.5ZM88.43 57.47C89.43 65.47 89.97 66.89 90.7 74.89L92.04 74.89C91.57 66.89 92.11 65.47 93.11 57.47Z"/>
        <path class="kflank" d="M35.43 58.54C37.17 58.16 42.57 56.76 45.88 56.27C49.19 55.77 52.13 55.48 55.26 55.6C58.39 55.71 61.74 56.38 64.64 56.94C67.54 57.49 69.96 58.16 72.68 58.95C75.4 59.73 78.26 60.62 80.99 61.63C83.71 62.63 86.48 63.7 89.03 64.98C91.57 66.25 95.06 68.55 96.26 69.26" stroke-width="3.6" pathLength="100" stroke-dasharray="7 4 9 5 5 4 11 5 7 4 6 4 8 30"/>
        <path class="klip" d="M7.29 64.71C9.25 65.02 15.06 66.05 19.08 66.58C23.1 67.12 29.35 67.7 31.41 67.92" fill="none" stroke-width="2"/>
        <g class="kspots"><circle cx="48.56" cy="50.77" r="0.9"/><circle cx="64.64" cy="49.43" r="0.8"/><circle cx="78.04" cy="53.45" r="0.8"/><circle cx="52.58" cy="72.21" r="0.8"/><circle cx="72.68" cy="73.55" r="0.8"/><circle cx="86.08" cy="68.19" r="0.7"/><circle cx="43.2" cy="66.85" r="0.7"/></g>
        <path class="kcoil" d="M97.45 95 L97.35 94.95 L97.24 94.87 L97.15 94.77 L97.06 94.65 L96.99 94.52 L96.94 94.37 L96.91 94.21 L96.9 94.03 L96.92 93.85 L96.96 93.67 L97.03 93.48 L97.13 93.3 L97.25 93.13 L97.4 92.97 L97.58 92.83 L97.79 92.7 L98.01 92.6 L98.25 92.53 L98.51 92.49 L98.78 92.49 L99.06 92.51 L99.34 92.58 L99.61 92.68 L99.88 92.82 L100.13 93 L100.37 93.22 L100.58 93.46 L100.77 93.74 L100.92 94.05 L101.03 94.39 L101.11 94.74 L101.14 95.11 L101.12 95.48 L101.05 95.86 L100.94 96.24 L100.78 96.61 L100.57 96.96 L100.31 97.29 L100.01 97.59 L99.66 97.85 L99.28 98.08 L98.87 98.26 L98.43 98.39 L97.97 98.47 L97.49 98.49 L97.01 98.45 L96.52 98.35 L96.05 98.19 L95.59 97.97 L95.15 97.68 L94.75 97.35 L94.38 96.96 L94.06 96.52 L93.79 96.04 L93.58 95.52 L93.44 94.97 L93.35 94.4 L93.34 93.82 L93.4 93.23 L93.54 92.64 L93.74 92.07 L94.02 91.51 L94.37 90.99 L94.79 90.51 L95.26 90.08 L95.8 89.7 L96.38 89.39 L97 89.15 L97.66 88.98 L98.34 88.89 L99.03 88.89 L99.73 88.97 L100.42 89.14 L101.09 89.39 L101.74 89.72 L102.34 90.14 L102.9 90.63 L103.4 91.2 L103.83 91.82 L104.19 92.5 L104.47 93.23 L104.65 93.99 L104.75 94.78 L104.75 95.59 L104.65 96.39 L104.45 97.19 L104.15 97.96 L103.76 98.7 L103.28 99.39 L102.71 100.03 L102.06 100.59 L101.34 101.08 L100.56 101.49 L99.73 101.8 L98.86 102.01 L97.96 102.11 L97.05 102.1 L96.14 101.98 L95.24 101.75 L94.36 101.41 L93.53 100.97 L92.75 100.42 L92.03 99.77 L91.4 99.04 L90.85 98.23 L90.4 97.35 L90.05 96.42 L89.82 95.44 L89.71 94.43 L89.72 93.41 L89.86 92.39 L90.12 91.39 L90.5 90.41 L91 89.48 L91.61 88.61 L92.33 87.82 L93.15 87.11 L94.05 86.51 L95.03 86.01 L96.07 85.63"/>
        <path d="M3.3 60.8C2.8 61.3 3.1 61.4 3.3 61.8C3.4 62.1 4.1 62.4 4.3 63.1C4.6 63.8 4.3 64.8 4.9 65.8C5.5 66.7 7.2 68.5 8.1 68.9C8.9 69.3 9.4 68.3 10.0 68.2C10.5 68.1 10.5 67.9 11.3 68.2C12.1 68.4 13.8 69.5 14.7 69.7C15.5 69.8 15.4 69.1 16.5 69.3C17.7 69.4 20.1 70.5 21.5 70.7C22.9 71.0 24.0 70.9 24.7 70.9C25.4 70.8 25.1 70.4 25.6 70.3C26.2 70.3 27.2 70.7 27.9 70.7C28.7 70.8 29.4 70.9 30.1 70.7C30.7 70.6 31.3 70.0 31.8 69.8C32.3 69.6 32.6 69.7 32.9 69.8C33.2 69.9 33.3 70.0 33.4 70.3C33.6 70.6 33.0 71.1 33.7 71.5C34.4 72.0 36.8 72.6 37.7 73.0C38.6 73.4 38.7 73.7 39.0 74.1C39.4 74.5 39.3 75.0 39.9 75.3C40.4 75.6 41.9 75.7 42.4 76.0C42.9 76.2 42.9 76.2 42.9 76.6C43.0 77.1 43.0 78.0 42.8 78.5C42.6 79.0 42.3 79.5 42.0 79.9C41.7 80.2 41.7 80.5 41.2 80.5C40.7 80.5 39.6 79.9 39.2 80.0C38.7 80.1 38.8 80.9 38.5 81.2C38.2 81.5 37.5 81.5 37.2 82.0C36.8 82.5 36.7 83.8 36.4 84.4C36.0 85.0 35.5 85.0 35.0 85.5C34.6 85.9 34.0 86.5 33.8 87.1C33.6 87.6 33.7 88.5 33.7 88.8C33.7 89.2 33.7 89.1 34.0 89.1C34.2 89.1 35.1 88.8 35.4 89.0C35.8 89.1 35.8 89.8 36.1 89.9C36.4 90.0 36.7 90.1 37.0 89.8C37.3 89.5 37.6 88.6 38.0 88.2C38.3 87.7 38.8 87.3 39.2 87.0C39.6 86.6 40.3 86.5 40.5 86.1C40.8 85.8 40.6 85.1 40.8 84.7C41.0 84.2 41.5 83.8 41.9 83.6C42.2 83.4 42.0 83.4 42.7 83.3C43.3 83.3 44.3 84.1 45.9 83.3C47.5 82.6 50.9 79.4 52.2 78.6C53.4 77.9 52.0 78.3 53.4 78.6C54.8 79.0 58.6 80.5 60.6 80.9C62.6 81.4 64.3 81.2 65.3 81.5C66.4 81.7 66.2 82.0 66.9 82.3C67.6 82.5 68.7 82.8 69.5 82.9C70.2 83.0 71.0 82.9 71.3 82.9C71.7 83.0 71.7 83.2 71.7 83.3C71.8 83.5 71.8 83.7 71.7 83.9C71.7 84.0 71.6 84.2 71.3 84.3C71.1 84.4 70.6 84.1 70.3 84.4C70.0 84.7 69.9 85.7 69.6 86.0C69.3 86.3 68.9 85.9 68.4 86.3C67.9 86.6 67.3 87.6 66.8 88.0C66.3 88.4 65.7 88.3 65.3 88.6C64.9 88.8 64.6 89.1 64.4 89.4C64.2 89.6 64.2 89.9 64.2 90.2C64.3 90.5 64.4 90.8 64.6 91.1C64.9 91.4 65.0 91.7 65.7 91.8C66.4 91.9 67.8 92.0 68.8 91.8C69.8 91.6 71.2 90.9 71.9 90.6C72.6 90.2 72.9 89.7 73.1 89.5C73.3 89.3 73.0 89.3 73.1 89.1C73.2 88.9 73.4 88.7 73.6 88.6C73.9 88.4 74.3 88.4 74.6 88.4C74.8 88.5 74.9 88.8 75.2 88.8C75.6 88.9 76.2 88.7 76.6 88.6C77.0 88.4 77.4 88.1 77.6 87.9C77.9 87.6 78.1 87.4 78.2 87.1C78.3 86.8 78.3 86.6 78.2 86.3C78.1 86.0 77.7 85.6 77.6 85.3C77.5 85.1 77.6 85.0 77.6 84.8C77.7 84.7 77.7 84.5 78.0 84.4C78.4 84.3 79.0 84.3 79.6 84.0C80.3 83.7 80.8 82.7 81.7 82.4C82.5 82.1 83.8 82.1 84.7 82.1C85.7 82.2 86.0 82.0 87.4 82.7C88.8 83.3 92.2 85.5 93.0 86.1C93.9 86.8 93.4 86.5 92.8 86.7C92.2 86.9 90.4 87.2 89.6 87.5C88.8 87.8 88.4 88.1 88.0 88.7C87.5 89.3 87.2 90.3 87.0 91.1C86.9 91.9 87.0 92.8 87.2 93.4C87.3 93.9 87.8 94.2 88.0 94.5C88.1 94.7 87.9 94.9 88.1 95.1C88.3 95.4 89.0 95.5 89.2 96.1C89.4 96.6 89.2 97.9 89.3 98.3C89.4 98.8 89.5 98.8 89.7 99.0C89.9 99.2 90.1 99.5 90.4 99.5C90.7 99.6 91.3 99.5 91.6 99.5C91.9 99.6 92.0 99.6 92.1 99.9C92.2 100.3 92.1 100.9 92.4 101.4C92.6 102.0 93.2 102.9 93.6 103.3C94.0 103.7 94.2 103.7 94.7 103.8C95.1 103.9 95.8 103.8 96.1 103.8C96.5 103.9 96.6 103.9 96.7 104.2C96.8 104.6 96.7 105.5 96.8 106.0C96.9 106.4 96.7 106.7 97.5 106.9C98.3 107.1 100.5 106.9 101.6 107.2C102.8 107.5 103.7 108.5 104.3 108.8C104.9 109.1 104.6 109.2 105.4 108.9C106.2 108.7 107.9 108.0 109.1 107.2C110.3 106.3 111.7 104.8 112.5 103.8C113.2 102.9 113.2 102.7 113.6 101.6C113.9 100.4 114.5 98.2 114.6 96.9C114.8 95.5 114.9 95.1 114.5 93.4C114.1 91.6 113.3 88.4 112.3 86.3C111.4 84.2 110.5 82.8 109.0 80.7C107.5 78.5 104.8 75.4 103.4 73.4C101.9 71.4 100.8 69.7 100.2 68.7C99.5 67.7 100.6 68.9 99.6 67.5C98.6 66.1 95.6 62.1 94.1 60.3C92.7 58.5 92.4 58.2 90.9 56.8C89.4 55.4 87.2 53.4 85.0 51.8C82.8 50.3 79.7 48.7 77.8 47.7C75.9 46.7 75.2 46.5 73.6 45.9C72.1 45.4 70.4 45.0 68.5 44.6C66.7 44.2 64.1 43.8 62.6 43.7C61.1 43.5 60.3 43.7 59.5 43.7C58.8 43.6 58.6 43.3 58.1 43.3C57.6 43.2 57.0 43.5 56.5 43.5C56.0 43.5 55.4 43.3 55.0 43.3C54.6 43.3 54.4 43.6 54.1 43.5C53.7 43.5 53.4 43.1 53.0 43.1C52.6 43.2 52.1 43.7 51.8 43.8C51.4 43.9 51.1 43.4 50.8 43.5C50.5 43.6 50.4 44.2 50.0 44.3C49.7 44.5 49.2 44.4 48.8 44.6C48.5 44.8 48.4 45.5 48.0 45.7C47.6 45.8 47.0 45.7 46.5 45.5C46.1 45.4 46.2 44.7 45.6 44.6C45.1 44.5 43.7 44.7 43.2 44.9C42.7 45.1 42.9 45.4 42.4 45.7C41.9 45.9 40.9 46.2 40.4 46.5C39.9 46.8 40.1 47.0 39.6 47.3C39.1 47.5 37.9 47.9 37.4 48.0C37.0 48.0 37.2 48.0 37.0 47.6C36.9 47.1 36.6 45.7 36.4 45.1C36.1 44.5 35.9 44.2 35.6 43.9C35.2 43.6 34.8 43.5 34.2 43.4C33.6 43.3 32.9 43.1 32.1 43.1C31.3 43.2 30.1 43.4 29.5 43.5C28.9 43.7 28.9 44.0 28.5 44.2C28.0 44.4 27.3 44.3 26.9 44.5C26.4 44.7 26.0 45.1 25.6 45.3C25.3 45.5 24.9 45.3 24.6 45.5C24.2 45.8 23.9 46.5 23.5 46.8C23.1 47.0 22.6 47.0 22.2 47.3C21.7 47.6 21.5 48.2 20.8 48.4C20.1 48.5 18.9 48.3 18.0 48.4C17.1 48.4 16.1 48.5 15.2 48.9C14.3 49.3 13.5 49.9 12.6 50.8C11.8 51.6 10.7 53.2 10.1 53.9C9.5 54.5 9.3 54.3 9.2 54.5C9.0 54.7 9.5 54.6 9.0 55.1C8.6 55.6 7.0 56.9 6.5 57.5C6.0 58.1 6.5 58.1 5.9 58.7C5.4 59.2 3.7 60.3 3.3 60.8Z" fill="url(#kg${id})"/>
        <path class="krim2" d="M10.37 49.83C11.38 49.23 14.23 47.18 16.4 46.22C18.57 45.26 20.91 44.38 23.37 44.07C25.82 43.76 29.04 43.89 31.14 44.34C33.24 44.79 35.16 46.35 35.96 46.75" stroke-width="1.2"/>
        <path class="krim2" d="M37.17 47.82 L48.56 44.61 L61.96 44.61 L75.36 47.82" stroke-width="1.3"/>
      </g>
      <path class="kcrest2" d="M36.45 48.03L36.74 46.28L37.89 47.62M38.35 47.49L38.63 45.75L39.79 47.08M40.24 46.96L40.53 45.21L41.69 46.55M42.14 46.42L42.43 44.68L43.59 46.01M44.04 45.88L44.33 44.14L45.49 45.48M45.94 45.35L46.23 43.6L47.38 44.94M47.81 44.61L48.56 43.01L49.31 44.61M49.72 44.61L50.47 43.01L51.22 44.61M51.64 44.61L52.39 43.01L53.14 44.61M53.55 44.61L54.3 43.01L55.05 44.61M55.47 44.61L56.22 43.01L56.97 44.61M57.38 44.61L58.13 43.01L58.88 44.61M59.3 44.61L60.05 43.01L60.8 44.61M61.23 44.43L62.33 43.05L62.69 44.78M62.91 44.83L64.01 43.45L64.36 45.19M64.58 45.24L65.68 43.86L66.04 45.59M66.26 45.64L67.36 44.26L67.71 45.99M67.93 46.04L69.03 44.66L69.39 46.39M69.61 46.44L70.71 45.06L71.06 46.79M71.28 46.84L72.38 45.46L72.74 47.2M72.96 47.25L74.06 45.87L74.41 47.6M74.69 47.49L76.08 46.39L76.03 48.16M76.22 48.25L77.61 47.16L77.56 48.93M77.75 49.02L79.14 47.92L79.09 49.69M79.28 49.79L80.67 48.69L80.63 50.46M80.81 50.55L82.2 49.46L82.16 51.22M82.35 51.32L83.73 50.22L83.69 51.99M83.88 52.08L85.26 50.99L85.22 52.75M85.49 52.73L86.75 52.31L86.67 53.64M86.98 53.88L88.24 53.46L88.17 54.79M88.47 55.02L89.74 54.61L89.66 55.94M89.96 56.17L91.23 55.76L91.15 57.09M91.46 57.32L92.72 56.91L92.65 58.24M92.95 58.47L94.22 58.05L94.14 59.38M94.44 59.62L95.71 59.2L95.63 60.53M96.02 60.68L97.33 60.47L97.04 61.77M97.36 62.11L98.67 61.9L98.38 63.2M98.7 63.54L100.01 63.33L99.72 64.63M100.04 64.96L101.35 64.76L101.06 66.06M101.38 66.39L102.69 66.19L102.4 67.49M102.72 67.82L104.03 67.62L103.74 68.92"/>
      <path class="kgul2" d="M7.83 68.09L8.53 69.89L9.43 68.39M11.01 68.49L11.71 70.23L12.61 68.79M14.19 68.9L14.89 70.57L15.79 69.2M17.38 69.3L18.08 70.91L18.98 69.6M20.56 69.7L21.26 71.25L22.16 70M23.74 70.1L24.44 71.59L25.34 70.4M26.92 70.5L27.62 71.93L28.52 70.8M30.11 70.91L30.81 72.27L31.71 71.21M33.29 71.31L33.99 72.61L34.89 71.61"/>
      <path class="kmouth" d="M3.8 61.89C5.23 62.14 9.39 62.85 12.38 63.37C15.37 63.88 19.08 64.53 21.76 64.98C24.44 65.42 26.76 65.96 28.46 66.05C30.16 66.14 31.36 65.6 31.94 65.51" fill="none" stroke-width="1.1" stroke-linecap="round"/>
      <ellipse class="knos" cx="5.81" cy="60.29" rx=".7" ry=".5"/>
      <g class="eyeT" transform="translate(18.14 56.53)">
        <circle class="ktur" r="6.4" fill="url(#ke${id})"/>
        <g class="kring" fill="none"><circle r="5.2" stroke-width=".45" stroke-dasharray=".6 .45"/><circle r="4" stroke-width=".45" stroke-dasharray=".55 .4"/></g>
        <g class="apt"><circle class="kapr" r="2.6"/><circle class="kpup" r="1.75"/><circle class="kgl" cx="-.6" cy="-.7" r=".55"/><circle class="klid" r="2.75" transform="scale(0)"/></g>
      </g>
      <g class="nearfeet"><g class="foot4"><path class="toe-o" d="M35.6 92.79L33.7 91.49" stroke-width="3.4"/><path class="toe tb" d="M35.6 92.79L33.7 91.49" stroke-width="2"/><path class="toe-o" d="M35.6 92.79L36.7 91.49" stroke-width="3.4"/><path class="toe tb" d="M35.6 92.79L36.7 91.49" stroke-width="2"/><ellipse class="cshadow" cx="36.8" cy="97.49" rx="4" ry="4.9"/><path class="toe-o" d="M34.45 92.79C35.05 94.69 35.85 98.19 35.35 101.39" stroke-width="3.5"/><path class="toe" d="M34.45 92.79C35.05 94.69 35.85 98.19 35.35 101.39" stroke-width="2.2"/><path class="nail" d="M35.15 101.89q-.3 1.3-1.5 1.4"/><path class="toe-o" d="M36.75 92.79C37.35 94.69 38.15 98.19 37.65 101.39" stroke-width="3.5"/><path class="toe" d="M36.75 92.79C37.35 94.69 38.15 98.19 37.65 101.39" stroke-width="2.2"/><path class="nail" d="M37.45 101.89q-.3 1.3-1.5 1.4"/><ellipse class="palm" cx="35.6" cy="92.79" rx="2.8" ry="1.7"/></g><g class="foot4"><path class="toe-o" d="M66.4 91.54L64.5 90.24" stroke-width="3.4"/><path class="toe tb" d="M66.4 91.54L64.5 90.24" stroke-width="2"/><path class="toe-o" d="M66.4 91.54L67.5 90.24" stroke-width="3.4"/><path class="toe tb" d="M66.4 91.54L67.5 90.24" stroke-width="2"/><ellipse class="cshadow" cx="67.6" cy="96.24" rx="4" ry="4.9"/><path class="toe-o" d="M65.25 91.54C65.85 93.44 66.65 96.94 66.15 100.14" stroke-width="3.5"/><path class="toe" d="M65.25 91.54C65.85 93.44 66.65 96.94 66.15 100.14" stroke-width="2.2"/><path class="nail" d="M65.95 100.64q-.3 1.3-1.5 1.4"/><path class="toe-o" d="M67.55 91.54C68.15 93.44 68.95 96.94 68.45 100.14" stroke-width="3.5"/><path class="toe" d="M67.55 91.54C68.15 93.44 68.95 96.94 68.45 100.14" stroke-width="2.2"/><path class="nail" d="M68.25 100.64q-.3 1.3-1.5 1.4"/><ellipse class="palm" cx="66.4" cy="91.54" rx="2.8" ry="1.7"/></g></g>
    </g>
  </g>
  <g class="spark" fill="#ffc531" stroke="#161616" stroke-width="2"><path d="M14 10l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M104 6l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M112 54l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></g>
  <g class="dots" fill="var(--brand)"><circle cx="96" cy="12" r="4"/><circle cx="106" cy="12" r="4"/><circle cx="116" cy="12" r="4"/></g>
</svg>`;
}

// The naturalist plate, kept aside.
export function kinPlate(cls = 'idle') {
  const id = `k${++kinSeq}`;
  return `<svg class="kin ${cls}" viewBox="0 0 120 120" aria-hidden="true">
  <defs>
    <linearGradient id="kb${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 62%, #000)"/><stop offset=".32" style="stop-color:var(--kc)"/>
      <stop offset=".7" style="stop-color:color-mix(in srgb, var(--kc) 78%, var(--kbelly))"/><stop offset="1" style="stop-color:var(--kbelly)"/></linearGradient>
    <linearGradient id="kh${id}" x1="0" y1="0" x2=".25" y2="1">
      <stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 70%, #000)"/><stop offset=".45" style="stop-color:var(--kc)"/>
      <stop offset=".78" style="stop-color:color-mix(in srgb, var(--kc) 70%, var(--kbelly))"/><stop offset="1" style="stop-color:var(--kbelly)"/></linearGradient>
    <radialGradient id="ke${id}" cx=".38" cy=".32" r=".75">
      <stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 60%, #fff)"/><stop offset=".55" style="stop-color:var(--kc)"/>
      <stop offset="1" style="stop-color:color-mix(in srgb, var(--kc) 55%, #000)"/></radialGradient>
    <linearGradient id="kw${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b48a5e"/><stop offset=".28" stop-color="#8d6440"/><stop offset=".7" stop-color="#6b4a2e"/><stop offset="1" stop-color="#3f2a19"/></linearGradient>
    <pattern id="kg${id}" width="1.9" height="1.65" patternUnits="userSpaceOnUse" patternTransform="rotate(8)">
      <circle cx=".5" cy=".5" r=".55" fill="#fff" fill-opacity=".16"/><circle cx="1.45" cy="1.3" r=".55" fill="#fff" fill-opacity=".12"/>
      <circle cx=".55" cy=".62" r=".6" fill="none" stroke="#000" stroke-opacity=".1" stroke-width=".22"/><circle cx="1.5" cy="1.42" r=".6" fill="none" stroke="#000" stroke-opacity=".08" stroke-width=".22"/></pattern>
    <clipPath id="kt${id}"><path d="M43 59C47 50 56 45 68 44C80 43 91 47 97 56C100.5 61.5 99.4 67.6 95.4 71.6C90 76.6 80 79.8 70 80.6C61.6 81.2 53.6 80.4 48.8 77.8C44.2 75.2 42 68 43 59Z"/></clipPath>
    <clipPath id="kc${id}"><path d="M11.5 63.2C11.4 59.6 15.6 56.6 22.5 53.6C28.4 51 32.6 47.6 36.6 43.6C39.8 40.2 43 36.2 46.4 32.4C49.6 37.6 52.2 45.4 52.6 53.4C51.4 61 50.6 67.4 48.4 72.6C42.4 75.8 32 75.4 24 72.4C17.6 70.2 12.6 67 11.5 63.2Z"/></clipPath>
    <linearGradient id="kf${id}" x1="45" y1="0" x2="52.6" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
    <mask id="km${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120"><rect width="120" height="50" fill="#fff"/><rect y="49.2" width="120" height="71" fill="url(#kf${id})"/></mask>
  </defs>
  <g class="spark" fill="#ffc531" stroke="#161616" stroke-width="2"><path d="M14 10l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M104 6l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M112 54l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></g>
  <g class="bd2">
    <ellipse cx="60" cy="114" rx="46" ry="3.5" fill="var(--line)" opacity=".7"/>
    <g class="branch3"><path class="branch" d="M6 100Q60 92 118 98" fill="none" stroke="url(#kw${id})" stroke-width="11"/>
      <path d="M6 100Q60 92 118 98" fill="none" stroke="#7a5636" stroke-width="11" opacity=".0"/>
      <path d="M6 100Q60 92 118 98" transform="translate(0 -4.3)" fill="none" stroke="#d9b48a" stroke-width=".9" opacity=".7"/>
      <path class="bark" d="M24 97.5q5-.6 10-1.6M40 95.4q6-.9 9-1.1M70 94.7q7 .1 11 .5M98 96.2q5 .4 9 .9M30 100q4-.8 7-1M84 98.4q5 .2 8 .7M52 97.6q4-.3 7-.4" fill="none" stroke="#4a3020" stroke-width=".8" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="6" cy="100" rx="2.4" ry="5.5" fill="#d2a86f" stroke="#6b4a2e" stroke-width=".9"/><ellipse cx="6" cy="100" rx="1.2" ry="2.8" fill="none" stroke="#a8783f" stroke-width=".6"/><ellipse cx="6" cy="100" rx=".4" ry="1" fill="#a8783f"/>
      <path d="M118 98q2 .2 2 0" fill="none" stroke="#6b4a2e" stroke-width="7" stroke-linecap="round"/></g>
    <g class="leaves"><path class="twig" d="M17 93q-3-6 0-11" fill="none" stroke="#7a5636" stroke-width="2.2" stroke-linecap="round"/>
      <g class="leaf l1"><path d="M17 82q-10-3-12-13 10 1 12 13z" fill="#4f9e35"/><path d="M17 82q-5-6-10-11" fill="none" stroke="#b6dc84" stroke-width=".8"/></g>
      <g class="leaf l2"><path d="M17 86q7-7 16-6-6 9-16 6z" fill="#6cb843"/><path d="M17 86q8-4 14-5" fill="none" stroke="#d2ec9c" stroke-width=".8"/></g>
      <g class="leaf l3"><path d="M14 104q-7 3-8 11 8-2 8-11z" fill="#3f8a2e"/></g>
      <g class="leaf l4"><path d="M113 101q6 5 6 13-7-4-6-13z" fill="#5aa63a"/></g></g>
    <ellipse class="bshadow" cx="70" cy="92.6" rx="27" ry="2.4"/>
    <g class="leg2 far"><path class="lgo" d="M61 75.5Q64.47 79.56 66.5 84.5" stroke-width="4.7"/><path class="lgo" d="M66.5 84.5Q63.4 87.12 61 90.4" stroke-width="3.6"/><path class="lgi" d="M61 75.5Q64.47 79.56 66.5 84.5" stroke-width="3.6"/><path class="lgi" d="M66.5 84.5Q63.4 87.12 61 90.4" stroke-width="2.5"/><circle class="lgk" cx="66.5" cy="84.5" r="1.55"/><g class="foot4 far"><path class="toe-o" d="M61 90.4L59.28 90.3" stroke-width="2.99"/><path class="toe tb" d="M61 90.4L59.28 90.3" stroke-width="1.76"/><path class="toe-o" d="M61 90.4L61.92 90.3" stroke-width="2.99"/><path class="toe tb" d="M61 90.4L61.92 90.3" stroke-width="1.76"/><ellipse class="cshadow" cx="62.2" cy="96.3" rx="3.52" ry="4.9"/><path class="toe-o" d="M59.99 90.4C60.59 93.5 61.28 97 60.78 100.2" stroke-width="3.08"/><path class="toe" d="M59.99 90.4C60.59 93.5 61.28 97 60.78 100.2" stroke-width="1.94"/><path class="nail" d="M60.58 100.7q-.3 1.3-1.5 1.4"/><path class="toe-o" d="M62.01 90.4C62.61 93.5 63.3 97 62.8 100.2" stroke-width="3.08"/><path class="toe" d="M62.01 90.4C62.61 93.5 63.3 97 62.8 100.2" stroke-width="1.94"/><path class="nail" d="M62.6 100.7q-.3 1.3-1.5 1.4"/><ellipse class="palm" cx="61" cy="90.4" rx="2.46" ry="1.5"/></g></g><g class="leg2 far"><path class="lgo" d="M82 75Q80.01 80.19 76.5 84.5" stroke-width="5.1"/><path class="lgo" d="M76.5 84.5Q77.39 87.62 79 90.44" stroke-width="3.7"/><path class="lgi" d="M82 75Q80.01 80.19 76.5 84.5" stroke-width="4"/><path class="lgi" d="M76.5 84.5Q77.39 87.62 79 90.44" stroke-width="2.6"/><circle class="lgk" cx="76.5" cy="84.5" r="1.61"/><g class="foot4 far"><path class="toe-o" d="M79 90.44L77.28 90.34" stroke-width="2.99"/><path class="toe tb" d="M79 90.44L77.28 90.34" stroke-width="1.76"/><path class="toe-o" d="M79 90.44L79.92 90.34" stroke-width="2.99"/><path class="toe tb" d="M79 90.44L79.92 90.34" stroke-width="1.76"/><ellipse class="cshadow" cx="80.2" cy="96.34" rx="3.52" ry="4.9"/><path class="toe-o" d="M77.99 90.44C78.59 93.54 79.28 97.04 78.78 100.24" stroke-width="3.08"/><path class="toe" d="M77.99 90.44C78.59 93.54 79.28 97.04 78.78 100.24" stroke-width="1.94"/><path class="nail" d="M78.58 100.74q-.3 1.3-1.5 1.4"/><path class="toe-o" d="M80.01 90.44C80.61 93.54 81.3 97.04 80.8 100.24" stroke-width="3.08"/><path class="toe" d="M80.01 90.44C80.61 93.54 81.3 97.04 80.8 100.24" stroke-width="1.94"/><path class="nail" d="M80.6 100.74q-.3 1.3-1.5 1.4"/><ellipse class="palm" cx="79" cy="90.44" rx="2.46" ry="1.5"/></g></g>
    <g class="tailg"><ellipse class="cshadow" cx="111.8" cy="98.2" rx="3.2" ry="4.8"/><path class="tl" d="M95 62C102 62.4 108.6 66 110.6 72.4C112.2 77.8 111 85 110.3 92" stroke-width="7.2"/><path class="tl" d="M110.3 92C111.8 95 111.8 99.6 109.9 103.3" stroke-width="5"/><path class="tl" d="M109.7 103.4C109 107 105.2 108.2 102.8 106.2" stroke-width="4"/><path class="tlb" d="M95 62C102 62.4 108.6 66 110.6 72.4C112.2 77.8 111 85 110.3 92" stroke-width="7.2" pathLength="24" stroke-dasharray=".9 1.5"/><path class="tlb" d="M110.3 92C111.8 95 111.8 99.6 109.9 103.3" stroke-width="5" pathLength="24" stroke-dasharray=".9 1.5"/><path class="tlb" d="M109.7 103.4C109 107 105.2 108.2 102.8 106.2" stroke-width="4" pathLength="24" stroke-dasharray=".9 1.5"/><path class="tlh" d="M95 62C102 62.4 108.6 66 110.6 72.4C112.2 77.8 111 85 110.3 92" stroke-width="1.2"/></g>
    <g class="torso">
      <path class="ksk" d="M43 59C47 50 56 45 68 44C80 43 91 47 97 56C100.5 61.5 99.4 67.6 95.4 71.6C90 76.6 80 79.8 70 80.6C61.6 81.2 53.6 80.4 48.8 77.8C44.2 75.2 42 68 43 59Z" fill="url(#kb${id})"/>
      <g clip-path="url(#kt${id})">
        <path class="kbands" d="M54 42C55.6 56 56.6 68 57.8 84L60 84C59.6 68 59.6 56 60.4 42ZM65.4 40C66.4 55 67 68 68.4 84L70.2 84C70.4 68 70.8 55 71.8 40ZM77 40C77.6 54 78.4 66 79.6 82L81.4 82C81.6 66 82.2 54 83.2 41ZM88 44C88.8 55 89.6 64 90.8 76L92.4 75C92.4 64 92.8 55 93.6 46Z"/>
        <path class="kstripe" d="M45.5 66.6C58 63.4 76 62.8 99 64.2" fill="none" stroke-width="2.4" pathLength="100" stroke-dasharray="17 3 9 2.5 22 3.5 13 2 30"/>
        <path class="kstripe" d="M50 73.2C62 71.8 78 72.2 94 70.8" fill="none" stroke-width=".9" opacity=".5" pathLength="100" stroke-dasharray="8 4 14 5 10 3 20"/>
        <g class="kspots"><circle cx="60" cy="55" r="1.6"/><circle cx="74" cy="52" r="1.3"/><circle cx="86" cy="56" r="1.5"/><circle cx="66" cy="76" r="1.1"/><circle cx="80" cy="75" r="1.2"/><circle cx="53" cy="60" r="1"/><circle cx="92" cy="66" r="1"/></g>
        <path d="M43 59C47 50 56 45 68 44C80 43 91 47 97 56C100.5 61.5 99.4 67.6 95.4 71.6C90 76.6 80 79.8 70 80.6C61.6 81.2 53.6 80.4 48.8 77.8C44.2 75.2 42 68 43 59Z" fill="url(#kg${id})"/>
        <path class="krim" d="M46 54C54 47 62 45.4 70 45.2C80 45 90 48.6 96 56" fill="none" stroke-width="1.4"/>
      </g>
      <path class="kcrest" d="M46.94 52.94L46.32 51.47L48.28 51.59M48.38 51.5L47.85 49.94L49.84 50.28M49.96 50.18L49.53 48.53L51.52 49.09M51.68 48.98L51.35 47.24L53.32 48.02M53.53 47.91L53.3 46.07L55.24 47.07M55.5 46.96L55.38 45.04L57.26 46.25M57.59 46.13L57.57 44.12L59.4 45.54M59.8 45.43L59.88 43.34L61.64 44.96M62.11 44.85L62.31 42.68L63.98 44.49M64.53 44.4L64.83 42.15L66.42 44.15M67.05 44.08L67.46 41.74L68.95 43.92M69.6 43.89L70.15 41.68L71.5 43.84M72.12 43.84L72.8 41.77L74.02 43.91M74.59 43.95L75.39 42.03L76.48 44.14M77.01 44.21L77.92 42.44L78.88 44.52M79.37 44.62L80.37 43.01L81.22 45.06M81.66 45.18L82.74 43.73L83.47 45.76M83.87 45.9L85.03 44.62L85.63 46.6M85.99 46.76L87.21 45.65L87.7 47.6M88.03 47.78L89.29 46.84L89.66 48.76M89.96 48.96L91.25 48.19L91.5 50.07M91.77 50.28L93.08 49.69L93.21 51.52M93.47 51.77L94.78 51.34L94.8 53.13"/>
      <path class="kout" d="M43 59C47 50 56 45 68 44C80 43 91 47 97 56C100.5 61.5 99.4 67.6 95.4 71.6C90 76.6 80 79.8 70 80.6C61.6 81.2 53.6 80.4 48.8 77.8C44.2 75.2 42 68 43 59Z" fill="none" stroke-width=".8"/>
    </g>
    <g class="leg2 "><path class="lgo" d="M89 70.5Q87 77.23 83 83" stroke-width="6.5"/><path class="lgo" d="M83 83Q85.96 87.92 90 92.01" stroke-width="4.2"/><path class="lgi" d="M89 70.5Q87 77.23 83 83" stroke-width="5.4"/><path class="lgi" d="M83 83Q85.96 87.92 90 92.01" stroke-width="3.1"/><circle class="lgk" cx="83" cy="83" r="1.92"/><path class="lgh" d="M89 70.5Q87 77.23 83 83" stroke-width="1.51" transform="translate(-.5 -.5)"/><path class="lgh" d="M83 83Q85.96 87.92 90 92.01" stroke-width="0.81" transform="translate(-.45 -.3)"/><g class="foot4"><path class="toe-o" d="M90 92.01L88.1 90.71" stroke-width="3.4"/><path class="toe tb" d="M90 92.01L88.1 90.71" stroke-width="2"/><path class="toe-o" d="M90 92.01L91.1 90.71" stroke-width="3.4"/><path class="toe tb" d="M90 92.01L91.1 90.71" stroke-width="2"/><ellipse class="cshadow" cx="91.2" cy="96.71" rx="4" ry="4.9"/><path class="toe-o" d="M88.85 92.01C89.45 93.91 90.25 97.41 89.75 100.61" stroke-width="3.5"/><path class="toe" d="M88.85 92.01C89.45 93.91 90.25 97.41 89.75 100.61" stroke-width="2.2"/><path class="nail" d="M89.55 101.11q-.3 1.3-1.5 1.4"/><path class="toe-o" d="M91.15 92.01C91.75 93.91 92.55 97.41 92.05 100.61" stroke-width="3.5"/><path class="toe" d="M91.15 92.01C91.75 93.91 92.55 97.41 92.05 100.61" stroke-width="2.2"/><path class="nail" d="M91.85 101.11q-.3 1.3-1.5 1.4"/><ellipse class="palm" cx="90" cy="92.01" rx="2.8" ry="1.7"/></g></g>
    <g class="hd2">
      <g mask="url(#km${id})"><path class="ksk" d="M11.5 63.2C11.4 59.6 15.6 56.6 22.5 53.6C28.4 51 32.6 47.6 36.6 43.6C39.8 40.2 43 36.2 46.4 32.4C49.6 37.6 52.2 45.4 52.6 53.4C51.4 61 50.6 67.4 48.4 72.6C42.4 75.8 32 75.4 24 72.4C17.6 70.2 12.6 67 11.5 63.2Z" fill="url(#kh${id})"/>
      <g clip-path="url(#kc${id})">
        <path class="kband2" d="M44 34q3 18 0 40" fill="none" stroke-width="5"/>
        <path class="klip" d="M15.5 66.4C22 68.8 31 69.6 41 69.4" fill="none" stroke-width="1.9"/>
        <path d="M11.5 63.2C11.4 59.6 15.6 56.6 22.5 53.6C28.4 51 32.6 47.6 36.6 43.6C39.8 40.2 43 36.2 46.4 32.4C49.6 37.6 52.2 45.4 52.6 53.4C51.4 61 50.6 67.4 48.4 72.6C42.4 75.8 32 75.4 24 72.4C17.6 70.2 12.6 67 11.5 63.2Z" fill="url(#kg${id})"/>
        <path class="krim" d="M16 57.6C24 53.4 31 50 37.4 43.6C41 39.8 43.6 36.6 46.2 33.6" fill="none" stroke-width="1.1"/>
      </g></g>
      <path class="kcas" d="M38.2 44.6C41.6 40.8 44 37.4 46.4 33.4M41 47.6C44 44.6 46.6 41.6 48.4 38.6M44.6 51C46.8 48.6 48.6 46.6 50 44.4" fill="none" stroke-width=".6"/>
      <path class="kgul" d="M16.1 68.33L16.8 70.13L17.9 68.63M18.8 69.08L19.5 70.8L20.6 69.38M21.5 69.81L22.2 71.45L23.3 70.11M24.2 70.49L24.9 72.05L26 70.79M26.9 71.13L27.6 72.61L28.7 71.43M29.6 71.71L30.3 73.11L31.4 72.01M32.3 72.23L33 73.55L34.1 72.53M35 72.68L35.7 73.92L36.8 72.98M37.7 73.05L38.4 74.21L39.5 73.35"/>
      <path class="kout" d="M48.4 72.6C42.4 75.8 32 75.4 24 72.4C17.6 70.2 12.6 67 11.5 63.2C11.4 59.6 15.6 56.6 22.5 53.6C28.4 51 32.6 47.6 36.6 43.6C39.8 40.2 43 36.2 46.4 32.4C49.4 37.4 51.2 42.6 52 48" fill="none" stroke-width=".8" stroke-linecap="round"/>
      <path class="kmouth" d="M12.3 63.6C18.6 65.2 26 66.4 33.2 65.8C35.4 65.6 37 64.8 38 63.4" fill="none" stroke-width="1.05" stroke-linecap="round"/>
      <ellipse class="knos" cx="15.4" cy="60.1" rx=".75" ry=".55"/>
      <g class="eyeT" transform="translate(33.6 56.2)">
        <circle class="ktur" r="7.6" fill="url(#ke${id})"/>
        <g class="kring" fill="none"><circle r="6.2" stroke-width=".5" stroke-dasharray=".7 .5"/><circle r="4.8" stroke-width=".5" stroke-dasharray=".6 .45"/></g>
        <circle class="kout" r="7.6" fill="none" stroke-width=".7"/>
        <g class="apt"><circle class="kapr" r="3"/><circle class="kpup" r="2"/><circle class="kgl" cx="-.7" cy="-.8" r=".6"/>
          <circle class="klid" r="3.15" transform="scale(0)"/></g>
      </g>
    </g>
    <g class="leg2 "><path class="lgo" d="M52.5 72Q55.9 77.2 57.5 83.2" stroke-width="5.7"/><path class="lgo" d="M57.5 83.2Q52.22 87.04 48 92.02" stroke-width="4.1"/><path class="lgi" d="M52.5 72Q55.9 77.2 57.5 83.2" stroke-width="4.6"/><path class="lgi" d="M57.5 83.2Q52.22 87.04 48 92.02" stroke-width="3"/><circle class="lgk" cx="57.5" cy="83.2" r="1.86"/><path class="lgh" d="M52.5 72Q55.9 77.2 57.5 83.2" stroke-width="1.29" transform="translate(-.5 -.5)"/><path class="lgh" d="M57.5 83.2Q52.22 87.04 48 92.02" stroke-width="0.78" transform="translate(-.45 -.3)"/><g class="foot4"><path class="toe-o" d="M48 92.02L46.1 90.72" stroke-width="3.4"/><path class="toe tb" d="M48 92.02L46.1 90.72" stroke-width="2"/><path class="toe-o" d="M48 92.02L49.1 90.72" stroke-width="3.4"/><path class="toe tb" d="M48 92.02L49.1 90.72" stroke-width="2"/><ellipse class="cshadow" cx="49.2" cy="96.72" rx="4" ry="4.9"/><path class="toe-o" d="M46.85 92.02C47.45 93.92 48.25 97.42 47.75 100.62" stroke-width="3.5"/><path class="toe" d="M46.85 92.02C47.45 93.92 48.25 97.42 47.75 100.62" stroke-width="2.2"/><path class="nail" d="M47.55 101.12q-.3 1.3-1.5 1.4"/><path class="toe-o" d="M49.15 92.02C49.75 93.92 50.55 97.42 50.05 100.62" stroke-width="3.5"/><path class="toe" d="M49.15 92.02C49.75 93.92 50.55 97.42 50.05 100.62" stroke-width="2.2"/><path class="nail" d="M49.85 101.12q-.3 1.3-1.5 1.4"/><ellipse class="palm" cx="48" cy="92.02" rx="2.8" ry="1.7"/></g></g>
  </g>
  <g class="dots" fill="var(--brand)"><circle cx="96" cy="12" r="4"/><circle cx="106" cy="12" r="4"/><circle cx="116" cy="12" r="4"/></g>
</svg>`;
}
// The first, rounder cartoon Kin, kept for reference.
function kinCartoon(cls = 'idle') {
  const id = `c${++kinSeq}`;
  return `<svg class="kin ${cls}" viewBox="0 0 120 120" aria-hidden="true">
  <defs><clipPath id="kc${id}"><path d="M40 52C48 44 56 41.5 66 41.5C78 41.6 88 46 95 54C98 58 100 62 100.4 66C99 70 96.5 72.5 93 73.6C86 76 72 77.6 60 77.2C50 76.8 43 74.4 40 70C37.6 64 38 57 40 52Z"/></clipPath>
    <linearGradient id="kb${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 70%, #000)"/><stop offset=".3" style="stop-color:var(--kc)"/><stop offset=".72" style="stop-color:color-mix(in srgb, var(--kc) 80%, var(--kbelly))"/><stop offset="1" style="stop-color:var(--kbelly)"/></linearGradient>
    <linearGradient id="kl${id}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 92%, #fff)"/><stop offset=".45" style="stop-color:var(--kc)"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--kc) 70%, #000)"/></linearGradient>
    <linearGradient id="klf${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 78%, #000)"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--kc) 58%, #000)"/></linearGradient>
    <pattern id="kg${id}" width="1.9" height="1.65" patternUnits="userSpaceOnUse" patternTransform="rotate(8)"><circle cx=".5" cy=".5" r=".55" fill="#fff" fill-opacity=".14"/><circle cx="1.45" cy="1.3" r=".55" fill="#fff" fill-opacity=".1"/><circle cx=".55" cy=".62" r=".6" fill="none" stroke="#000" stroke-opacity=".09" stroke-width=".22"/></pattern></defs>
  <g class="waves" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M6 20h10M11 15v10"/><path d="M104 14h10M109 9v10"/></g>
  <g class="bd">
    <ellipse cx="60" cy="114" rx="46" ry="4.5" fill="var(--line)"/>
    <g class="branch3"><path class="branch" d="M6 100Q60 92 118 98" fill="none" stroke="#7a5636" stroke-width="11"/><path d="M6 100Q60 92 118 98" transform="translate(0 3.6)" fill="none" stroke="#4f331f" stroke-width="3.4" opacity=".75"/><path d="M6 100Q60 92 118 98" transform="translate(0 -3.1)" fill="none" stroke="#a47a52" stroke-width="4.4"/><path d="M6 100Q60 92 118 98" transform="translate(0 -4.4)" fill="none" stroke="#d4ae84" stroke-width="1" opacity=".8"/><path class="bark" d="M24 97.5q5-.6 10-1.6M40 95.4q6-.9 9-1.1M70 94.7q7 .1 11 .5M98 96.2q5 .4 9 .9M30 100q4-.8 7-1M84 98.4q5 .2 8 .7" fill="none" stroke="#5a3b24" stroke-width=".9" stroke-linecap="round" opacity=".75"/><ellipse cx="6" cy="100" rx="2.4" ry="5.5" fill="#cfa36c" stroke="#7a5636" stroke-width="1"/><ellipse cx="6" cy="100" rx="1.1" ry="2.6" fill="none" stroke="#a8783f" stroke-width=".7"/><path d="M118 98q2 .2 2 0" fill="none" stroke="#7a5636" stroke-width="7" stroke-linecap="round"/></g>
    <g class="leaves"><path class="twig" d="M17 93q-3-6 0-11" fill="none" stroke="#8a6a4a" stroke-width="2.4" stroke-linecap="round"/>
      <g class="leaf l1"><path d="M17 82q-10-3-12-13 10 1 12 13z" fill="#4f9e35"/><path d="M17 82q-5-6-10-11" fill="none" stroke="#b6dc84" stroke-width=".9"/></g>
      <g class="leaf l2"><path d="M17 86q7-7 16-6-6 9-16 6z" fill="#6cb843"/><path d="M17 86q8-4 14-5" fill="none" stroke="#d2ec9c" stroke-width=".9"/></g>
      <g class="leaf l3"><path d="M14 104q-7 3-8 11 8-2 8-11z" fill="#3f8a2e"/></g>
      <g class="leaf l4"><path d="M113 101q6 5 6 13-7-4-6-13z" fill="#5aa63a"/></g></g>
    <ellipse class="bshadow" cx="70" cy="91" rx="28" ry="2.4"/>
    <g class="sway"><g class="tailg"><ellipse class="cshadow" cx="112.4" cy="96.6" rx="3.2" ry="4.6"/><path class="tl2" d="M97.4 63.6C104.4 64.4 109.6 70 110.6 77.4C111.6 85 111.2 93 110.6 99.4" stroke-width="7.4"/><path class="tl2" d="M110.6 99.4 L111.39 100.13 L112.09 100.93 L112.7 101.81 L113.21 102.74 L113.61 103.71 L113.91 104.71 L114.09 105.74 L114.17 106.77 L114.13 107.8 L113.98 108.82 L113.72 109.8 L113.36 110.75 L112.9 111.65 L112.35 112.49 L111.72 113.26" stroke-width="5.6"/><path class="tl2" d="M111.72 113.26 L111.01 113.95 L110.24 114.56 L109.41 115.08 L108.53 115.5 L107.62 115.83 L106.68 116.05 L105.73 116.17 L104.78 116.19 L103.84 116.11 L102.92 115.92 L102.03 115.64 L101.18 115.27 L100.38 114.81 L99.64 114.27 L98.97 113.65 L98.37 112.98" stroke-width="5.17"/><path class="tl2" d="M98.37 112.98 L97.85 112.24 L97.41 111.46 L97.07 110.64 L96.82 109.8 L96.66 108.94 L96.59 108.07 L96.62 107.21 L96.74 106.36 L96.96 105.53 L97.25 104.74 L97.63 103.99 L98.09 103.29 L98.61 102.65 L99.19 102.07 L99.83 101.57" stroke-width="4.75"/><path class="tl2" d="M99.83 101.57 L100.52 101.13 L101.24 100.78 L101.99 100.51 L102.76 100.33 L103.54 100.23 L104.32 100.21 L105.09 100.28 L105.84 100.43 L106.57 100.66 L107.26 100.96 L107.91 101.34 L108.51 101.78 L109.05 102.27 L109.54 102.82 L109.95 103.41 L110.3 104.04" stroke-width="4.32"/><path class="tl2" d="M110.3 104.04 L110.58 104.7 L110.78 105.37 L110.9 106.06 L110.95 106.75 L110.92 107.44 L110.82 108.11 L110.65 108.76 L110.41 109.39 L110.11 109.97 L109.75 110.52 L109.34 111.02 L108.88 111.47 L108.38 111.86 L107.84 112.19 L107.28 112.45" stroke-width="3.9"/><path class="tl2" d="M107.28 112.45 L106.7 112.65 L106.1 112.79 L105.51 112.86 L104.91 112.86 L104.32 112.8 L103.75 112.68 L103.21 112.5 L102.69 112.26 L102.21 111.97 L101.77 111.63 L101.37 111.26 L101.02 110.84 L100.72 110.4 L100.48 109.93 L100.29 109.44 L100.15 108.95" stroke-width="3.47"/><path class="tl2" d="M100.15 108.95 L100.08 108.45 L100.06 107.95 L100.09 107.45 L100.18 106.97 L100.31 106.51 L100.5 106.08 L100.73 105.67 L100.99 105.3 L101.29 104.97 L101.62 104.67 L101.98 104.42 L102.36 104.21 L102.75 104.05 L103.14 103.93 L103.55 103.87" stroke-width="3.05"/><path class="tl2" d="M103.55 103.87 L103.94 103.84 L104.34 103.87 L104.72 103.93 L105.08 104.03 L105.42 104.18 L105.73 104.35 L106.02 104.56 L106.28 104.79 L106.5 105.05 L106.69 105.32 L106.84 105.6 L106.95 105.9 L107.03 106.19 L107.07 106.49 L107.08 106.78 L107.05 107.06" stroke-width="2.62"/><path class="tl2" d="M107.05 107.06 L106.99 107.33 L106.9 107.58 L106.78 107.81 L106.64 108.02 L106.48 108.2 L106.31 108.35 L106.12 108.48 L105.92 108.57 L105.72 108.63 L105.53 108.67 L105.33 108.67 L105.15 108.64 L104.98 108.59 L104.82 108.5 L104.69 108.38 L104.59 108.2" stroke-width="2.2"/><path class="tl2b" d="M97.4 63.6C104.4 64.4 109.6 70 110.6 77.4C111.6 85 111.2 93 110.6 99.4" stroke-width="7.4" stroke-dasharray="1.8 3.4"/><path class="tl2b" d="M110.6 99.4 L111.39 100.13 L112.09 100.93 L112.7 101.81 L113.21 102.74 L113.61 103.71 L113.91 104.71 L114.09 105.74 L114.17 106.77 L114.13 107.8 L113.98 108.82 L113.72 109.8 L113.36 110.75 L112.9 111.65 L112.35 112.49 L111.72 113.26" stroke-width="5.6" stroke-dasharray="1.8 3.4"/><path class="tl2b" d="M111.72 113.26 L111.01 113.95 L110.24 114.56 L109.41 115.08 L108.53 115.5 L107.62 115.83 L106.68 116.05 L105.73 116.17 L104.78 116.19 L103.84 116.11 L102.92 115.92 L102.03 115.64 L101.18 115.27 L100.38 114.81 L99.64 114.27 L98.97 113.65 L98.37 112.98" stroke-width="5.17" stroke-dasharray="1.8 3.4"/><path class="tl2b" d="M98.37 112.98 L97.85 112.24 L97.41 111.46 L97.07 110.64 L96.82 109.8 L96.66 108.94 L96.59 108.07 L96.62 107.21 L96.74 106.36 L96.96 105.53 L97.25 104.74 L97.63 103.99 L98.09 103.29 L98.61 102.65 L99.19 102.07 L99.83 101.57" stroke-width="4.75" stroke-dasharray="1.8 3.4"/><path class="tl2b" d="M99.83 101.57 L100.52 101.13 L101.24 100.78 L101.99 100.51 L102.76 100.33 L103.54 100.23 L104.32 100.21 L105.09 100.28 L105.84 100.43 L106.57 100.66 L107.26 100.96 L107.91 101.34 L108.51 101.78 L109.05 102.27 L109.54 102.82 L109.95 103.41 L110.3 104.04" stroke-width="4.32" stroke-dasharray="1.8 3.4"/><path class="tl2b" d="M110.3 104.04 L110.58 104.7 L110.78 105.37 L110.9 106.06 L110.95 106.75 L110.92 107.44 L110.82 108.11 L110.65 108.76 L110.41 109.39 L110.11 109.97 L109.75 110.52 L109.34 111.02 L108.88 111.47 L108.38 111.86 L107.84 112.19 L107.28 112.45" stroke-width="3.9" stroke-dasharray="1.8 3.4"/><path class="tl2b" d="M107.28 112.45 L106.7 112.65 L106.1 112.79 L105.51 112.86 L104.91 112.86 L104.32 112.8 L103.75 112.68 L103.21 112.5 L102.69 112.26 L102.21 111.97 L101.77 111.63 L101.37 111.26 L101.02 110.84 L100.72 110.4 L100.48 109.93 L100.29 109.44 L100.15 108.95" stroke-width="3.47" stroke-dasharray="1.8 3.4"/><path class="tl2b" d="M100.15 108.95 L100.08 108.45 L100.06 107.95 L100.09 107.45 L100.18 106.97 L100.31 106.51 L100.5 106.08 L100.73 105.67 L100.99 105.3 L101.29 104.97 L101.62 104.67 L101.98 104.42 L102.36 104.21 L102.75 104.05 L103.14 103.93 L103.55 103.87" stroke-width="3.05" stroke-dasharray="1.8 3.4"/><path class="tl2b" d="M103.55 103.87 L103.94 103.84 L104.34 103.87 L104.72 103.93 L105.08 104.03 L105.42 104.18 L105.73 104.35 L106.02 104.56 L106.28 104.79 L106.5 105.05 L106.69 105.32 L106.84 105.6 L106.95 105.9 L107.03 106.19 L107.07 106.49 L107.08 106.78 L107.05 107.06" stroke-width="2.62" stroke-dasharray="1.8 3.4"/><path class="tl2b" d="M107.05 107.06 L106.99 107.33 L106.9 107.58 L106.78 107.81 L106.64 108.02 L106.48 108.2 L106.31 108.35 L106.12 108.48 L105.92 108.57 L105.72 108.63 L105.53 108.67 L105.33 108.67 L105.15 108.64 L104.98 108.59 L104.82 108.5 L104.69 108.38 L104.59 108.2" stroke-width="2.2" stroke-dasharray="1.8 3.4"/><path class="tl2h" d="M97.4 63.6C104.4 64.4 109.6 70 110.6 77.4C111.6 85 111.2 93 110.6 99.4" stroke-width="1.3"/></g>
    <g class="farlegs"><g class="leg3g far"><path class="leg3" d="M56.26 65.65L57.06 66.85L57.77 68.01L58.44 69.19L59.06 70.39L59.62 71.61L60.14 72.86L60.61 74.13L61.03 75.42L61.4 76.73L61.72 78.07L61.99 79.43L62.26 80.06L62.21 79.81L61.58 80.66L60.97 81.53L60.38 82.4L59.81 83.28L59.27 84.18L58.76 85.08L58.26 86L57.8 86.93L57.35 87.88L56.93 88.84L56.55 89.79A1.6 1.6 0 0 1 59.45 91.14L59.91 90.28L60.39 89.45L60.88 88.64L61.4 87.86L61.94 87.09L62.5 86.33L63.08 85.6L63.68 84.89L64.31 84.19L64.96 83.52L65.63 82.86L66.94 81.14L66.88 78.8L66.72 77.23L66.49 75.67L66.21 74.12L65.86 72.59L65.45 71.07L64.98 69.57L64.45 68.08L63.86 66.61L63.2 65.15L62.49 63.72L61.74 62.35A3.2 3.2 0 0 1 56.26 65.65Z" fill="url(#klf${id})"/><g class="foot4 far"><path class="toe-o" d="M58 90.46L56.28 90.36" stroke-width="2.99"/><path class="toe tb" d="M58 90.46L56.28 90.36" stroke-width="1.76"/><path class="toe-o" d="M58 90.46L58.92 90.36" stroke-width="2.99"/><path class="toe tb" d="M58 90.46L58.92 90.36" stroke-width="1.76"/><ellipse class="cshadow" cx="59.2" cy="96.36" rx="3.52" ry="4.9"/><path class="toe-o" d="M56.99 90.46C57.59 93.56 58.28 97.06 57.78 100.26" stroke-width="3.08"/><path class="toe" d="M56.99 90.46C57.59 93.56 58.28 97.06 57.78 100.26" stroke-width="1.94"/><path class="nail" d="M57.58 100.76q-.3 1.3-1.5 1.4"/><path class="toe-o" d="M59.01 90.46C59.61 93.56 60.3 97.06 59.8 100.26" stroke-width="3.08"/><path class="toe" d="M59.01 90.46C59.61 93.56 60.3 97.06 59.8 100.26" stroke-width="1.94"/><path class="nail" d="M59.6 100.76q-.3 1.3-1.5 1.4"/><ellipse class="palm" cx="58" cy="90.46" rx="2.46" ry="1.5"/></g></g><g class="leg3g far"><path class="leg3" d="M81.62 62.63L81.53 64.17L81.39 65.63L81.19 67.07L80.94 68.5L80.64 69.92L80.27 71.32L79.85 72.71L79.38 74.08L78.84 75.45L78.25 76.8L77.59 78.14L76.74 79.72L76.49 81.02L76.38 81.89L76.28 82.76L76.21 83.63L76.16 84.5L76.12 85.36L76.11 86.22L76.13 87.09L76.16 87.95L76.22 88.8L76.3 89.66L76.4 90.5A1.6 1.6 0 0 1 79.6 90.34L79.62 89.54L79.66 88.78L79.73 88.02L79.82 87.26L79.93 86.51L80.07 85.77L80.23 85.04L80.41 84.31L80.61 83.58L80.84 82.87L81.1 82.16L81.26 81.88L82.06 80.71L82.94 79.27L83.76 77.79L84.52 76.29L85.22 74.76L85.86 73.2L86.44 71.62L86.96 70.01L87.41 68.37L87.8 66.71L88.12 65.02L88.38 63.37A3.4 3.4 0 0 1 81.62 62.63Z" fill="url(#klf${id})"/><g class="foot4 far"><path class="toe-o" d="M78 90.42L76.28 90.32" stroke-width="2.99"/><path class="toe tb" d="M78 90.42L76.28 90.32" stroke-width="1.76"/><path class="toe-o" d="M78 90.42L78.92 90.32" stroke-width="2.99"/><path class="toe tb" d="M78 90.42L78.92 90.32" stroke-width="1.76"/><ellipse class="cshadow" cx="79.2" cy="96.32" rx="3.52" ry="4.9"/><path class="toe-o" d="M76.99 90.42C77.59 93.52 78.28 97.02 77.78 100.22" stroke-width="3.08"/><path class="toe" d="M76.99 90.42C77.59 93.52 78.28 97.02 77.78 100.22" stroke-width="1.94"/><path class="nail" d="M77.58 100.72q-.3 1.3-1.5 1.4"/><path class="toe-o" d="M79.01 90.42C79.61 93.52 80.3 97.02 79.8 100.22" stroke-width="3.08"/><path class="toe" d="M79.01 90.42C79.61 93.52 80.3 97.02 79.8 100.22" stroke-width="1.94"/><path class="nail" d="M79.6 100.72q-.3 1.3-1.5 1.4"/><ellipse class="palm" cx="78" cy="90.42" rx="2.46" ry="1.5"/></g></g></g>
    <g class="lower">
      <path class="skin2" d="M40 52C48 44 56 41.5 66 41.5C78 41.6 88 46 95 54C98 58 100 62 100.4 66C99 70 96.5 72.5 93 73.6C86 76 72 77.6 60 77.2C50 76.8 43 74.4 40 70C37.6 64 38 57 40 52Z" fill="url(#kb${id})"/>
      <g clip-path="url(#kc${id})">
        <path class="kbands" d="M52 40C53 52 54.6 64 55.6 80L58.4 80C58 64 57.6 52 57.6 40ZM63.6 39C64.4 52 65.4 64 66.6 80L69 80C69 64 69 52 69.6 39ZM75 39C75.8 51 76.6 63 77.8 79L80.2 79C80.2 63 80.6 51 81.4 40ZM86 43C86.8 53 87.6 62 88.6 76L90.8 75C90.6 62 90.8 53 91.6 45Z"/>
        <path class="kflank" d="M44 60.6C56 58 72 57.4 97 59.4" stroke-width="3.4" pathLength="100" stroke-dasharray="6 5 9 6 4 5 11 6 7 5 8 30"/><path class="kflank" d="M45 61.6C57 59.4 72 59 96 60.8" stroke-width="2" pathLength="100" stroke-dasharray="0 9 5 8 7 9 4 8 6 9 5 40" opacity=".8"/>
        <g class="kspots"><circle cx="55" cy="49" r="1.1"/><circle cx="70" cy="47" r=".9"/><circle cx="83" cy="51" r="1"/><circle cx="62" cy="69" r=".9"/><circle cx="77" cy="68" r="1"/><circle cx="90" cy="64" r=".8"/><circle cx="48" cy="66" r=".8"/></g>
        <path d="M40 52C48 44 56 41.5 66 41.5C78 41.6 88 46 95 54C98 58 100 62 100.4 66C99 70 96.5 72.5 93 73.6C86 76 72 77.6 60 77.2C50 76.8 43 74.4 40 70C37.6 64 38 57 40 52Z" fill="url(#kg${id})"/>
        <path class="krim2" d="M44 50C52 44 60 42.2 67 42.2C77 42.2 86 46 92 52" stroke-width="1.4"/>
      </g>
      <path class="kcrest2" d="M44.58 48L44.24 46.57L45.96 47.02M46.08 46.94L45.78 45.44L47.51 46.04M47.59 45.99L47.35 44.42L49.07 45.17M49.12 45.14L48.94 43.5L50.65 44.4M50.67 44.39L50.56 42.69L52.24 43.74M52.25 43.74L52.21 41.97L53.85 43.18M53.85 43.18L53.89 41.34L55.48 42.7M55.49 42.7L55.61 40.81L57.14 42.31M57.16 42.31L57.36 40.36L58.83 42.01M58.86 42L59.15 39.99L60.55 41.78M60.6 41.77L60.97 39.7L62.3 41.62M62.39 41.61L62.83 39.48L64.09 41.52M64.22 41.52L64.73 39.33L65.92 41.49M66.27 41.5L66.89 39.25L67.97 41.55M68.47 41.58L69.2 39.38L70.17 41.71M70.63 41.75L71.45 39.68L72.32 41.97M72.74 42.03L73.64 40.08L74.41 42.32M74.8 42.4L75.78 40.59L76.46 42.78M76.81 42.87L77.86 41.19L78.44 43.33M78.76 43.43L79.87 41.88L80.37 43.98M80.66 44.09L81.83 42.67L82.24 44.72M82.51 44.84L83.72 43.55L84.05 45.55M84.3 45.68L85.54 44.53L85.8 46.48M86.03 46.61L87.3 45.59L87.48 47.5M87.7 47.64L88.98 46.75L89.1 48.6M89.31 48.75L90.6 47.99L90.66 49.79M90.86 49.96L92.15 49.31L92.15 51.07M92.34 51.25L93.62 50.72L93.56 52.44M93.76 52.64L95.02 52.22L94.91 53.88M95.24 54.31L96.5 54.09L96.22 55.69M96.61 56.28L97.84 56.17L97.5 57.72M97.8 58.24L98.99 58.25L98.58 59.76M98.79 60.21L99.94 60.34L99.43 61.79M99.57 62.18L100.68 62.44L100.05 63.82M100.13 64.16L101.18 64.55L100.41 65.84"/>
    </g>
    <g class="nearlegs"><g class="leg3g"><path class="leg3" d="M83.73 59.95L83.62 61.69L83.46 63.34L83.23 64.96L82.94 66.57L82.59 68.17L82.17 69.75L81.69 71.32L81.14 72.87L80.53 74.41L79.85 75.94L79.1 77.46L77.84 80.11L78.82 82.98L79.52 84.03L80.23 85.06L80.97 86.06L81.72 87.05L82.5 88.01L83.3 88.95L84.13 89.87L84.98 90.77L85.85 91.64L86.75 92.49L87.65 93.3A1.9 1.9 0 0 1 90.35 90.63L89.6 89.76L88.89 88.88L88.21 88L87.56 87.09L86.93 86.18L86.34 85.24L85.78 84.29L85.25 83.32L84.75 82.34L84.29 81.34L83.86 80.32L83.76 81.09L84.43 80.66L85.49 79.04L86.48 77.39L87.4 75.7L88.26 73.97L89.04 72.21L89.76 70.42L90.4 68.59L90.98 66.73L91.48 64.84L91.92 62.92L92.27 61.05A4.3 4.3 0 0 1 83.73 59.95Z" fill="url(#kl${id})"/><path class="leg3h" d="M83.62 61.69 L83.46 63.34 L83.23 64.96 L82.94 66.57 L82.59 68.17 L82.17 69.75 L81.69 71.32 L81.14 72.87 L80.53 74.41 L79.85 75.94 L79.1 77.46 L77.84 80.11 L78.82 82.98 L79.52 84.03 L80.23 85.06 L80.97 86.06 L81.72 87.05 L82.5 88.01 L83.3 88.95" stroke-width=".9"/><g class="foot4"><path class="toe-o" d="M89 91.96L87.1 90.66" stroke-width="3.4"/><path class="toe tb" d="M89 91.96L87.1 90.66" stroke-width="2"/><path class="toe-o" d="M89 91.96L90.1 90.66" stroke-width="3.4"/><path class="toe tb" d="M89 91.96L90.1 90.66" stroke-width="2"/><ellipse class="cshadow" cx="90.2" cy="96.66" rx="4" ry="4.9"/><path class="toe-o" d="M87.85 91.96C88.45 93.86 89.25 97.36 88.75 100.56" stroke-width="3.5"/><path class="toe" d="M87.85 91.96C88.45 93.86 89.25 97.36 88.75 100.56" stroke-width="2.2"/><path class="nail" d="M88.55 101.06q-.3 1.3-1.5 1.4"/><path class="toe-o" d="M90.15 91.96C90.75 93.86 91.55 97.36 91.05 100.56" stroke-width="3.5"/><path class="toe" d="M90.15 91.96C90.75 93.86 91.55 97.36 91.05 100.56" stroke-width="2.2"/><path class="nail" d="M90.85 101.06q-.3 1.3-1.5 1.4"/><ellipse class="palm" cx="89" cy="91.96" rx="2.8" ry="1.7"/></g></g></g>
    <g transform="translate(-3 -2) scale(1)">${headSVG(MOOD_T(cls))}</g>
    <g class="nearlegs"><g class="leg3g"><path class="leg3" d="M45.17 63.72L46.16 65.03L47.05 66.31L47.88 67.6L48.66 68.93L49.39 70.28L50.06 71.67L50.67 73.08L51.24 74.52L51.74 75.99L52.19 77.49L52.59 79.03L53 79.43L52.96 79.03L52.03 80.05L51.13 81.08L50.26 82.13L49.42 83.19L48.6 84.27L47.82 85.38L47.07 86.5L46.34 87.64L45.65 88.8L44.99 89.98L44.37 91.15A1.9 1.9 0 0 1 47.63 93.09L48.34 92.03L49.06 91.02L49.81 90.03L50.58 89.07L51.37 88.13L52.2 87.23L53.04 86.35L53.92 85.49L54.82 84.66L55.74 83.87L56.7 83.1L58.6 80.97L58.48 77.99L58.22 76.19L57.89 74.4L57.49 72.64L57.02 70.89L56.49 69.16L55.88 67.45L55.2 65.76L54.45 64.09L53.63 62.44L52.74 60.82L51.83 59.28A4 4 0 0 1 45.17 63.72Z" fill="url(#kl${id})"/><path class="leg3h" d="M46.16 65.03 L47.05 66.31 L47.88 67.6 L48.66 68.93 L49.39 70.28 L50.06 71.67 L50.67 73.08 L51.24 74.52 L51.74 75.99 L52.19 77.49 L52.59 79.03 L53 79.43 L52.96 79.03 L52.03 80.05 L51.13 81.08 L50.26 82.13 L49.42 83.19 L48.6 84.27 L47.82 85.38" stroke-width=".9"/><g class="foot4"><path class="toe-o" d="M46 92.12L44.1 90.82" stroke-width="3.4"/><path class="toe tb" d="M46 92.12L44.1 90.82" stroke-width="2"/><path class="toe-o" d="M46 92.12L47.1 90.82" stroke-width="3.4"/><path class="toe tb" d="M46 92.12L47.1 90.82" stroke-width="2"/><ellipse class="cshadow" cx="47.2" cy="96.82" rx="4" ry="4.9"/><path class="toe-o" d="M44.85 92.12C45.45 94.02 46.25 97.52 45.75 100.72" stroke-width="3.5"/><path class="toe" d="M44.85 92.12C45.45 94.02 46.25 97.52 45.75 100.72" stroke-width="2.2"/><path class="nail" d="M45.55 101.22q-.3 1.3-1.5 1.4"/><path class="toe-o" d="M47.15 92.12C47.75 94.02 48.55 97.52 48.05 100.72" stroke-width="3.5"/><path class="toe" d="M47.15 92.12C47.75 94.02 48.55 97.52 48.05 100.72" stroke-width="2.2"/><path class="nail" d="M47.85 101.22q-.3 1.3-1.5 1.4"/><ellipse class="palm" cx="46" cy="92.12" rx="2.8" ry="1.7"/></g></g></g></g>
  </g>
  <g class="spark" fill="#ffc531" stroke="#161616" stroke-width="2"><path d="M14 10l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M104 6l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M112 54l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></g>
  <g class="dots" fill="var(--brand)"><circle cx="96" cy="12" r="4"/><circle cx="106" cy="12" r="4"/><circle cx="116" cy="12" r="4"/></g>
  </svg>`;
}


// ---------- Kin's head: one rig, not two drawings ----------
// Every part of the head (outline, crest, eyes, nostrils, mouth) has a profile pose (t = 0) and a
// facing-you pose (t = 1); in between, every number is interpolated, so the head really turns.
// Springs drive t, the head tilt and the eyes, so motion keeps its speed when interrupted.
const PT = s => s.match(/[A-Za-z]|-?\d*\.?\d+/g).map(x => /[A-Za-z]/.test(x) ? x : +x);
const G = {
  skin: [PT('M46 60C42 52 32 48 20 49C9 50 1 57 2 64C3 70 11 73 22 73C33 73 42 68 46 60Z'), PT('M48 64C49 50 40 39 27 38C14 39 5 50 6 64C7 76 16 83 27 83C38 83 47 76 48 64Z')],
  crest: [PT('M14 52C20 40 33 31 48 27C45 38 45 48 47 58Z'), PT('M12 50C22 24.7 32 24.7 42 50C40 50.5 34 51 30 51Z')],
  sheen: [PT('M9 55Q15 50.5 22 49.5'), PT('M17 45Q27 41 37 45')],
  mn: [PT('M3 66C12 71 26 71 34.7 65.4'), PT('M19 72C23 76 31 76 35 72')],
  mh: [PT('M3 65Q17 77 33 68Z'), PT('M17 70Q27 83 37 70Z')],
  ms: [PT('M3 69Q15 64 33 68'), PT('M19 76Q27 71 35 76')],
};
const L = (a, b, t) => a + (b - a) * t;
const r2 = v => Math.round(v * 100) / 100;
const mix = (k, t) => G[k][0].map((v, i) => typeof v === 'number' ? r2(L(v, G[k][1][i], t)) : v).join(' ');
const sstep = (t, a, b) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const FACING = /\b(happy|sad|fire)\b/;
const MOOD_T = cls => FACING.test(cls) ? 1 : 0;
function pose(t, tilt = 0, g = [0, 0, 0, 0]) {
  t = Math.max(-.05, Math.min(1.08, t)); // a little overshoot reads as weight; more stretches the snout
  const c = Math.max(0, Math.min(1, t)), lift = Math.sin(Math.PI * c);
  return {
    // the head pivots on the neck, comes a touch closer and lifts as it turns
    hd: `translate(44px, ${r2(64 - 1.4 * lift)}px) rotate(${r2(tilt)}deg) scale(${r2(1 + .05 * lift)}) translate(-44px, -64px)`,
    near: `translate(${r2(L(27, 43, t) + g[0] * 1.3)}px, ${r2(58 + g[1] * 1.1)}px) scale(${r2(L(1, .909, t))})`,
    far: `translate(${r2(L(19, 11, t) + g[2] * 1.0)}px, ${r2(L(51, 58, t) + g[3] * 0.9)}px) scale(${r2(L(.6, .909, t))})`,
    farO: r2(sstep(c, .12, .42)),
    nt: `translate(${r2(L(-1.4, 0, c) + g[0] * 2.9)}px, ${r2(g[1] * 2.6)}px)`,
    ft: `translate(${r2(g[2] * 2.9)}px, ${r2(g[3] * 2.6)}px)`,
    cs: r2(1 - sstep(c, .12, .5)), cf: r2(sstep(c, .45, .85)), n2: r2(sstep(c, .3, .7)),
    n1: [r2(L(7, 24, t)), r2(L(60, 66, t))], n2p: [r2(L(9, 30, t)), r2(L(61, 66, t))],
    skin: mix('skin', t), crest: mix('crest', t), sheen: mix('sheen', t), mn: mix('mn', t), mh: mix('mh', t), ms: mix('ms', t),
  };
}
const eyeSVG = (cls, brow, extra, style) => `<g class="eyeg ${cls}" style="${style}">
      <circle class="turret" r="11"/><circle class="ring" r="8.5" fill="none" stroke-width="2"/>${extra}
      <circle class="eyew" r="6"/>
      <g class="eyes"><g class="trk"><circle class="e-n" r="2.8" fill="#161616"/><circle class="glint e-n" cx="-1.1" cy="-1.3" r="1" fill="#fff"/></g></g>
      <ellipse class="lid" rx="6.6" ry="6.6"/>
      <g fill="none" stroke="#161616" stroke-width="3" stroke-linecap="round"><path class="e-h" d="M-6 2q6-7 12 0"/><path class="e-s" d="${brow}"/></g>
    </g>`;
function headSVG(t) {
  const p = pose(t);
  return `<g class="hd" style="transform:${p.hd}"><g class="hdin">
    <path class="crest" d="${p.crest}"/>
    <g class="cs1" style="opacity:${p.cs}"><path class="casque" d="M20 47q12-9 25-14M28 52q8-6 17-9" fill="none" stroke-width="1.6" stroke-linecap="round"/></g>
    <g class="cf1" style="opacity:${p.cf}"><path class="casque" d="M27 34v11M20 40q7 3 14 0" fill="none" stroke-width="1.6" stroke-linecap="round"/></g>
    <path class="skin" d="${p.skin}"/>
    <path class="sheen" d="${p.sheen}" fill="none" stroke-width="2.4" stroke-linecap="round"/>
    <g class="cs2" style="opacity:${p.cs}"><path class="scales" d="M14 70h.1M20 71h.1M26 70h.1M36 66h.1M40 60h.1" stroke-width="2.2" stroke-linecap="round"/></g>
    <g class="cf2" style="opacity:${p.cf}"><path class="band" d="M14 76q13 7 26 0" fill="none" stroke-width="3" stroke-linecap="round"/><circle cx="17" cy="70" r="3" fill="#e8577f" opacity=".35"/><circle cx="37" cy="70" r="3" fill="#e8577f" opacity=".35"/></g>
    <circle class="nostril n1" cx="${p.n1[0]}" cy="${p.n1[1]}" r="1.1"/><circle class="nostril n2" cx="${p.n2p[0]}" cy="${p.n2p[1]}" r="1" style="opacity:${p.n2}"/>
    ${eyeSVG('far', 'M-7 -11l11 4', '', `transform:${p.far};opacity:${p.farO}`)}
    ${eyeSVG('near', 'M7 -11l-11 4', `<path class="creases cse" d="M0 -11v2.5M-9 -6l2 1.5M9 -6l-2 1.5M-10 5l2.3-.8M10 5l-2.3-.8" fill="none" stroke-width="1.4" stroke-linecap="round" style="opacity:${p.cs}"/>`, `transform:${p.near}`)}
    <g fill="none" stroke="#161616" stroke-width="3" stroke-linecap="round"><path class="m-n" d="${p.mn}"/><path class="m-h" d="${p.mh}" fill="#161616"/><path class="m-s" d="${p.ms}"/></g>
  </g></g>`;
}

// Springs: semi-implicit Euler. A little overshoot on the turn (bounce ~.15), crisp darts for the eyes.
const SPR = { t: [52, 11.2], tilt: [38, 8.6], eye: [520, 40] };
function spring(o, key, target, dt, [k, c]) {
  const v = key + 'v';
  o[v] = (o[v] || 0) + (k * (target - o[key]) - c * (o[v] || 0)) * dt;
  o[key] += o[v] * dt;
}
const rigs = new WeakMap();
let rigList = [], rigOn = false, ptr = { x: 0, y: 0, at: 0 };
function rigOf(k) {
  let st = rigs.get(k);
  if (st) return st;
  const q = s => k.querySelector(s);
  const t0 = MOOD_T(k.getAttribute('class') || '');
  st = { t: t0, tilt: 0, gx: 0, gy: 0, fx: 0, fy: 0, face: 0, tiltT: 0, phase: 'rest', next: performance.now() + 1500 + Math.random() * 4000, gazeAt: 0, tg: [0, 0, 0, 0],
    el: { hd: q('.hd'), crest: q('.hd .crest'), skin: q('.hd .skin'), sheen: q('.hd .sheen'), cs1: q('.cs1'), cs2: q('.cs2'), cf1: q('.cf1'), cf2: q('.cf2'), cse: q('.cse'),
      n1: q('.n1'), n2: q('.n2'), far: q('.eyeg.far'), near: q('.eyeg.near'), ft: q('.eyeg.far .trk'), nt: q('.eyeg.near .trk'), mn: q('.hd .m-n'), mh: q('.hd .m-h'), ms: q('.hd .m-s') } };
  if (!st.el.hd) return null;
  if (/\bwave\b/.test(k.getAttribute('class'))) st.next = performance.now() + 400;
  rigs.set(k, st);
  return st;
}
function paint(st) {
  const p = pose(st.t, st.tilt + (st.tv || 0) * -2.2, [st.gx, st.gy, st.fx, st.fy]), e = st.el;
  e.hd.style.transform = p.hd; e.near.style.transform = p.near; e.far.style.transform = p.far; e.far.style.opacity = p.farO;
  e.nt.style.transform = p.nt; e.ft.style.transform = p.ft;
  e.cs1.style.opacity = e.cs2.style.opacity = e.cse.style.opacity = p.cs; e.cf1.style.opacity = e.cf2.style.opacity = p.cf; e.n2.style.opacity = p.n2;
  e.n1.setAttribute('cx', p.n1[0]); e.n1.setAttribute('cy', p.n1[1]); e.n2.setAttribute('cx', p.n2p[0]); e.n2.setAttribute('cy', p.n2p[1]);
  e.crest.setAttribute('d', p.crest); e.skin.setAttribute('d', p.skin); e.sheen.setAttribute('d', p.sheen);
  e.mn.setAttribute('d', p.mn); e.mh.setAttribute('d', p.mh); e.ms.setAttribute('d', p.ms);
}
// What Kin wants to do right now.
function intent(k, st, now) {
  const cls = k.getAttribute('class') || '';
  if (k._profile) return { t: 0, tilt: 0 };
  if (k._face) return { t: 1, tilt: st.t > .85 ? -8 : 0 };
  if (FACING.test(cls)) return { t: 1, tilt: 0 };
  if (/\bthink\b/.test(cls)) return { t: 0, tilt: -6 };
  if (!/\b(idle|wave)\b/.test(cls)) return { t: 0, tilt: 0 };
  // idle life: rests in profile, now and then glances up, or turns to look at you and cocks his head
  if (now > st.next) {
    const was = st.phase;
    st.phase = was !== 'rest' ? 'rest' : Math.random() < .35 ? 'look' : 'glance';
    st.start = now;
    st.next = now + (st.phase === 'rest' ? 3500 + Math.random() * 4500 : st.phase === 'look' ? 2400 + Math.random() * 1400 : 1200 + Math.random() * 700);
  }
  if (st.phase === 'look') return { t: 1, tilt: now - st.start > 650 && st.next - now > 550 ? -8 : 0 };
  if (st.phase === 'glance') return { t: 0, tilt: now - st.start > 150 && st.next - now > 300 ? -5 : 0 };
  return { t: 0, tilt: 0 };
}
function gaze(k, st, now) {
  const tgt = k._look || (now - ptr.at < 2500 ? ptr : null);
  if (tgt) {
    const r = k.getBoundingClientRect();
    const dx = (tgt.x - (r.left + r.width * .25)) / (r.width * 1.5), dy = (tgt.y - (r.top + r.height * .5)) / (r.height * 1.5);
    const x = Math.max(-1, Math.min(1, dx)), y = Math.max(-1, Math.min(1, dy));
    st.tg = [x, y, x, y];
    return;
  }
  if (now > st.gazeAt) {
    // nobody moving: he looks around in quick darts, often back at you; the far eye has a mind of its own
    const r = () => Math.random() < .45 ? [0, 0] : [Math.random() * 2 - 1, Math.random() * 1.6 - .8];
    const a = r(), b = Math.random() < .3 ? a : r();
    st.tg = [a[0], a[1], b[0], b[1]];
    st.gazeAt = now + 700 + Math.random() * 1600;
  }
}
const rr = new WeakMap();
function realOf(k, now) {
  let st = rr.get(k);
  if (st) return st;
  const q = s => k.querySelector(s);
  st = { gx: 0, gy: 0, tilt: 0, tg: [0, 0], gazeAt: 0, blinkAt: now + 1500 + Math.random() * 3000, bs: -1e9, phase: 'rest', next: now + 2500,
    el: { apt: q('.apt'), lid: q('.klid'), ring: q('.kring'), hd: q('.hd2') } };
  rr.set(k, st);
  return st;
}
function realFrame(k, now, dt, calm) {
  const st = realOf(k, now), cls = k.getAttribute('class') || '';
  let tx = 0, ty = 0;
  const tgt = k._look || (now - ptr.at < 2500 ? ptr : null);
  if (tgt) {
    const E = (k.dataset.eye || '33.6 56.2').split(' ').map(Number), r = k.getBoundingClientRect(), ex = r.left + E[0] / 120 * r.width, ey = r.top + E[1] / 120 * r.height;
    const dx = tgt.x - ex, dy = tgt.y - ey, L = Math.hypot(dx, dy) || 1, m = Math.min(1, L / (r.width * 0.5));
    tx = dx / L * m; ty = dy / L * m;
  } else if (k._face || /\b(happy|fire|sad)\b/.test(cls)) { tx = 0.12; ty = 0.04; }        // the pupil turns to you
  else if (/\bthink\b/.test(cls)) { tx = 0.25; ty = -0.85; }
  else {
    if (now > st.gazeAt) { st.tg = Math.random() < .35 ? [0.12, 0] : [Math.random() * 2 - 1, Math.random() * 1.4 - .7]; st.gazeAt = now + 800 + Math.random() * 1800; }
    [tx, ty] = st.tg;
  }
  if (calm) { st.gx = tx; st.gy = ty; } else { spring(st, 'gx', tx, dt, SPR.eye); spring(st, 'gy', ty, dt, SPR.eye); }
  if (now > st.blinkAt) { st.bs = now; st.blinkAt = now + 2200 + Math.random() * 4200; if (Math.random() < .2) st.blinkAt = now + 280; }
  const bt = (now - st.bs) / 200, blink = calm ? 0 : bt > 0 && bt < 1 ? (bt < .4 ? bt / .4 : 1 - (bt - .4) / .6) : 0;
  const lid = Math.max(blink, /\bsad\b/.test(cls) ? .55 : 0);
  let tilt = 0;
  if (/\bsad\b/.test(cls)) tilt = 6;
  else if (/\bthink\b/.test(cls)) tilt = -5;
  else if (k._profile) tilt = -3;
  else {
    if (now > st.next) { st.phase = st.phase === 'rest' ? (Math.random() < .5 ? 'up' : 'down') : 'rest'; st.next = now + (st.phase === 'rest' ? 3000 + Math.random() * 4000 : 900 + Math.random() * 900); }
    tilt = st.phase === 'up' ? -4 : st.phase === 'down' ? 2.5 : 0;
  }
  if (calm) st.tilt = tilt; else spring(st, 'tilt', tilt, dt, SPR.tilt);
  const key = `${st.gx.toFixed(3)}|${st.gy.toFixed(3)}|${lid.toFixed(2)}|${st.tilt.toFixed(2)}`;
  if (key === st.key) return;
  st.key = key;
  const e = st.el;
  const gz = +(k.dataset.gaze || 3);
  e.apt?.setAttribute('transform', `translate(${(st.gx * gz).toFixed(2)} ${(st.gy * gz * .93).toFixed(2)})`);
  e.ring?.setAttribute('transform', `translate(${(st.gx * 1.1).toFixed(2)} ${st.gy.toFixed(2)})`);
  e.lid?.setAttribute('transform', `scale(${lid.toFixed(3)})`);
  if (e.hd) e.hd.style.transform = `rotate(${st.tilt.toFixed(2)}deg)`;
}
let lastT = 0, scanAt = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) { lastT = now; return; }
  const dt = Math.min(1 / 30, (now - (lastT || now)) / 1000); lastT = now;
  if (now > scanAt) {
    scanAt = now + 400;
    rigList = [...document.querySelectorAll('svg.kin')].filter(k => { const r = k.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; });
  }
  const calm = still();
  for (const k of rigList) {
    if (k._kr ?? (k._kr = !!k.querySelector('.eyeT'))) { realFrame(k, now, dt, calm); continue; }
    const st = rigOf(k);
    if (!st) continue;
    const want = intent(k, st, now);
    gaze(k, st, now);
    if (calm) { st.t = want.t; st.tilt = want.tilt; st.tv = 0; [st.gx, st.gy, st.fx, st.fy] = st.tg; }
    else {
      spring(st, 't', want.t, dt, SPR.t); spring(st, 'tilt', want.tilt, dt, SPR.tilt);
      spring(st, 'gx', st.tg[0], dt, SPR.eye); spring(st, 'gy', st.tg[1], dt, SPR.eye);
      spring(st, 'fx', st.tg[2], dt, SPR.eye); spring(st, 'fy', st.tg[3], dt, SPR.eye);
    }
    const key = `${st.t.toFixed(3)}|${st.tilt.toFixed(2)}|${(st.tv || 0).toFixed(2)}|${st.gx.toFixed(2)}|${st.gy.toFixed(2)}|${st.fx.toFixed(2)}|${st.fy.toFixed(2)}`;
    if (key !== st.key) { st.key = key; paint(st); }
  }
}
// Kin turns to profile (for the tongue), then calls back.
function whenProfile(k, cb) {
  k._profile = true;
  if (k.tagName !== 'svg') return setTimeout(cb, 300);
  const t0 = performance.now();
  const check = () => {
    const st = rigs.get(k);
    if (!st || still() || (Math.abs(st.t) < .06 && Math.abs(st.tilt) < 1.5) || performance.now() - t0 > 950) return cb();
    requestAnimationFrame(check);
  };
  check();
}

// Starts the rig. Eyes follow your finger or pointer.
export function initEyes() {
  if (rigOn) return;
  rigOn = true;
  const move = e => { ptr = { x: e.clientX, y: e.clientY, at: performance.now() }; };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', move, { passive: true });
  requestAnimationFrame(frame);
}

// The bridge of words: one plank drops in for each right answer, then Kin walks across.
export function bridgeScene(n) {
  const planks = Math.max(2, Math.min(10, n));
  const x0 = 46, x1 = 314, w = (x1 - x0) / planks;
  const pl = Array.from({ length: planks }, (_, i) => `<rect class="pl" x="${(x0 + i * w + 1.5).toFixed(1)}" y="96" width="${(w - 3).toFixed(1)}" height="13" rx="4" fill="${['#1a7fe8', '#ff8a1f'][i % 2]}" style="animation-delay:${(0.25 + i * 0.12).toFixed(2)}s"/>`).join('');
  const walkDelay = (0.4 + planks * 0.12).toFixed(2);
  return `<svg class="bridgeanim" viewBox="0 0 360 130" aria-hidden="true">
    <rect x="4" y="94" width="42" height="36" rx="7" fill="var(--brand)"/><rect x="314" y="94" width="42" height="36" rx="7" fill="#2fcf6b"/>
    ${pl}
    <g class="walker" style="--to:276px;animation-delay:${walkDelay}s">${kin('happy').replace('<svg class="kin happy" viewBox="0 0 120 120"', '<svg class="kin happy" x="2" y="38" width="62" height="62" viewBox="0 0 120 120"')}</g>
  </svg>`;
}


// Kin changes colour when he is happy: cheer() replays the colour wave on every Kin on screen
// (or only `one`), then gives him back his mood. Sad or thinking Kins are left alone.
const KEEP = /\b(sad|think)\b/;
export function cheer(one) {
  const list = one ? [one] : [...document.querySelectorAll('svg.kin, span.kin')].filter(k => k.getBoundingClientRect().width);
  for (const k of list) {
    const was = k.dataset.mood ?? (k.dataset.mood = k.getAttribute('class').replace(/\bkin\b/g, '').trim() || 'idle');
    if (KEEP.test(was)) continue;
    clearTimeout(k._cheer);
    k.setAttribute('class', 'kin');
    void k.getBoundingClientRect();
    k.setAttribute('class', `kin happy ${/fire/.test(was) ? 'fire' : ''}`.trim());
    k._cheer = setTimeout(() => k.setAttribute('class', `kin ${was}`), 1900);
    colourShow(k);
  }
}
function colourShow(k) {
  if (still()) return;
  const cur = getComputedStyle(k).getPropertyValue('--kc').trim().toLowerCase();
  const pool = KIN_SCHEMES.filter(s => s.kc !== cur);
  const a = pool[Math.floor(Math.random() * pool.length)];
  let b = pool[Math.floor(Math.random() * pool.length)]; if (b === a) b = pool[(pool.indexOf(a) + 5) % pool.length];
  const set = s => { for (const [v, key] of [['--kc', 'kc'], ['--kband', 'band'], ['--kstripe', 'stripe'], ['--kbelly', 'belly']]) s ? k.style.setProperty(v, s[key]) : k.style.removeProperty(v); };
  (k._show || []).forEach(clearTimeout);
  set(a);
  k._show = [setTimeout(() => set(b), 650), setTimeout(() => set(null), 1300)];
}
// Kin catches words with his tongue. The tongue shoots from his mouth to a word, the word sticks
// to the tip, both come back, Kin gulps and changes colour. The app tells Kin which words he may
// catch (your own phrases) and what to do with a caught word (say it).
let kinWords = () => [], kinSay = null;
export function setKinWords(fn, say) { kinWords = fn; kinSay = say || null; }
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function catchWord(k, text, o = {}) {
  if (!k || still() || k._catching) return;
  const r = k.getBoundingClientRect();
  if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
  const word = String(text || '').trim();
  if (!word) return;
  k._catching = true;
  whenProfile(k, () => shoot(k, word, o));
}
function shoot(k, word, o) {
  const r = k.getBoundingClientRect();
  k.classList.add('catching');
  // the mouth, in page coordinates (the side head looks left)
  const m3 = k._mouth?.();
  const M = (k.dataset?.mouth || (k.querySelector?.('.eyeT') ? '12.3 63.8' : '0.5 64')).split(' ').map(Number);
  const mx = m3 ? m3.x : r.left + (M[0] / 120) * r.width, my = m3 ? m3.y : r.top + (M[1] / 120) * r.height;
  const layer = document.createElement('div');
  layer.className = 'catch';
  const chip = document.createElement('span');
  chip.className = 'cword fly';
  chip.textContent = word.length > 30 ? word.slice(0, 28) + '…' : word;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'ctongue');
  svg.setAttribute('width', innerWidth); svg.setAttribute('height', innerHeight);
  const tongue = document.createElementNS(NS, 'path');
  tongue.setAttribute('class', 'tg'); tongue.setAttribute('fill', '#e85d84'); tongue.setAttribute('stroke', '#b83a60'); tongue.setAttribute('stroke-width', '1');
  const shine = document.createElementNS(NS, 'path');
  shine.setAttribute('fill', 'none'); shine.setAttribute('stroke', 'rgba(255,255,255,.45)'); shine.setAttribute('stroke-linecap', 'round');
  svg.append(tongue, shine);
  layer.append(svg, chip);
  document.body.appendChild(layer);
  const cw = chip.offsetWidth, ch = chip.offsetHeight;
  // where the fly hovers: up and in front of his mouth, kept on screen
  const reach = Math.min(170, Math.max(80, r.width * 1.25));
  let hx = mx - reach * 0.85, hy = my - reach * 0.5 + (Math.random() * 24 - 12);
  hx = Math.max(10 + cw / 2, Math.min(innerWidth - 10 - cw / 2, hx));
  hy = Math.max(10 + ch / 2, Math.min(innerHeight - 10 - ch / 2, hy));
  // it flies in from off to the side, then buzzes about in small loops and darts
  const fromX = hx - 90 - Math.random() * 60, fromY = hy - 50 - Math.random() * 40;
  const seed = Math.random() * 10;
  const buzz = (t) => ({
    x: Math.sin(t / 95 + seed) * 9 + Math.sin(t / 37 + seed * 2) * 4 + (Math.random() - .5) * 2.2,
    y: Math.cos(t / 120 + seed) * 7 + Math.sin(t / 43 + seed) * 3 + (Math.random() - .5) * 2.2,
  });
  const W = Math.max(3.2, r.width / 26);
  const t0 = performance.now(), enter = 420, hover = 900, out = 120, hold = 60, back = 300;
  let fx = fromX, fy = fromY, hitX = 0, hitY = 0;
  const place = (x, y, sc = 1, rot = 0) => { chip.style.left = `${x - cw / 2}px`; chip.style.top = `${y - ch / 2}px`; chip.style.transform = `scale(${sc}) rotate(${rot}deg)`; };
  // the tongue: thick at the mouth, thinner along, and a sticky club at the tip; it sags a little
  const drawTongue = (tx, ty, f) => {
    if (f <= 0.01) { tongue.setAttribute('d', ''); shine.setAttribute('d', ''); return; }
    const ex = mx + (tx - mx) * f, ey = my + (ty - my) * f;
    const dx = ex - mx, dy = ey - my, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    const sag = Math.min(14, len * 0.08);
    const pt = s => { const cx = mx + dx * s, cy = my + dy * s + Math.sin(Math.PI * s) * sag; return [cx, cy]; };
    const L = [], R = [], N = 14;
    for (let i = 0; i <= N; i++) {
      const sN = i / N, [cx, cy] = pt(sN * 0.9);
      const w = W * (0.55 - 0.25 * sN);
      L.push([cx + nx * w, cy + ny * w]); R.push([cx - nx * w, cy - ny * w]);
    }
    const [bx, by] = pt(0.96), rb = W * 0.95;
    let d = `M${L[0][0].toFixed(1)} ${L[0][1].toFixed(1)}`;
    for (const q of L.slice(1)) d += `L${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
    d += `A${rb.toFixed(1)} ${rb.toFixed(1)} 0 1 1 ${R[N][0].toFixed(1)} ${R[N][1].toFixed(1)}`;
    for (const q of R.slice(0, N).reverse()) d += `L${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
    tongue.setAttribute('d', d + 'Z');
    const [s1x, s1y] = pt(0.15), [s2x, s2y] = pt(0.8);
    shine.setAttribute('d', `M${(s1x + nx * W * 0.18).toFixed(1)} ${(s1y + ny * W * 0.18).toFixed(1)}L${(s2x + nx * W * 0.1).toFixed(1)} ${(s2y + ny * W * 0.1).toFixed(1)}`);
    shine.setAttribute('stroke-width', (W * 0.22).toFixed(1));
    return [bx, by];
  };
  const step = now => {
    const t = now - t0;
    if (t < enter) {
      // flying in, wobbling
      const e = 1 - Math.pow(1 - t / enter, 3), b = buzz(t);
      fx = fromX + (hx - fromX) * e + b.x * e; fy = fromY + (hy - fromY) * e + b.y * e;
      place(fx, fy, 0.6 + 0.4 * e, b.x * 0.6);
    } else if (t < enter + hover) {
      const b = buzz(t); fx = hx + b.x * 1.4; fy = hy + b.y * 1.4; place(fx, fy, 1, b.x * 0.5);
    }
    k._look = { x: fx, y: fy };
    const ts = t - enter - hover;
    if (ts < 0) return requestAnimationFrame(step);
    if (ts < out) {
      // the shot: fast, and the fly still moves a touch
      if (!hitX) { hitX = fx; hitY = fy; }
      const b = buzz(t); fx = hitX + b.x * 0.4; fy = hitY + b.y * 0.4; place(fx, fy, 1, 0);
      const e = 1 - Math.pow(1 - ts / out, 2);
      drawTongue(fx, fy, e);
    } else if (ts < out + hold) {
      drawTongue(fx, fy, 1); place(fx, fy, 0.92, 0);
      chip.classList.remove('fly');
    } else if (ts < out + hold + back) {
      // reeling the word in, stuck to the tip
      const f = 1 - Math.pow((ts - out - hold) / back, 2);
      const tip = drawTongue(hitX, hitY, f);
      if (tip) place(tip[0], tip[1], 0.35 + 0.6 * f, 0);
    } else {
      layer.remove();
      k.classList.remove('catching');
      k._profile = false; k._look = null;
      k.classList.add('gulp');
      setTimeout(() => { k.classList.remove('gulp'); k._catching = false; }, 450);
      if (!o.quiet) cheer(k);
      o.done?.(word);
      return;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// A word from your own phrases, for Kin to catch.
const someWord = () => { const w = kinWords(); return w.length ? w[Math.floor(Math.random() * w.length)] : null; };
export function kinCatch(k, o = {}) {
  const w = o.word || someWord();
  if (!w) return cheer(k);
  catchWord(k, w.front || w, { ...o, done: () => { if (o.say !== false && kinSay && w.front) kinSay(w); } });
}
// Tapping Kin: he looks at you, runs through all his shades, settles on a new colour (he keeps it),
// then turns and catches one of your words with his tongue.
function allShades(k, done) {
  if (still()) return done();
  const cur = getComputedStyle(k).getPropertyValue('--kc').trim().toLowerCase();
  const order = [...KIN_SCHEMES].sort(() => Math.random() - .5);
  const pool = order.filter(x => x.kc.toLowerCase() !== cur);
  const final = pool[Math.floor(Math.random() * pool.length)];
  const seq = [...order.filter(x => x !== final), final];
  k.classList.add('shades');
  const set = x => { k.style.setProperty('--kc', x.kc); k.style.setProperty('--kband', x.band); k.style.setProperty('--kstripe', x.stripe); k.style.setProperty('--kbelly', x.belly); };
  let i = 0, at = 0;
  const next = () => {
    set(seq[i]);
    if (++i >= seq.length) {
      setTimeout(() => {
        k.classList.remove('shades');
        setKinScheme(kinLang, final.id);
        for (const v of ['--kc', '--kband', '--kstripe', '--kbelly']) k.style.removeProperty(v);
        done();
      }, 380);
      return;
    }
    // fast at first, slowing down as he settles
    const f = i / seq.length;
    at = 45 + 190 * f * f;
    setTimeout(next, at);
  };
  next();
}
export function kinTap(k) {
  if (!k || k._tapping) return;
  k._tapping = true;
  k._face = true;
  allShades(k, () => {
    k._face = false;
    kinCatch(k, { quiet: true });
    setTimeout(() => { k._tapping = false; }, 900);
  });
}
addEventListener('click', e => { const k = e.target.closest?.('svg.kin, span.kin'); if (k && !k.closest('#pk')) kinTap(k); });
// Now and then, a Kin on screen catches a word on his own.
let idleT = null;
export function kinIdle(on = true) {
  clearInterval(idleT);
  if (!on || still()) return;
  idleT = setInterval(() => {
    if (document.hidden || document.body.classList.contains('playing') || document.getElementById('ov')?.hidden === false) return;
    const ks = [...document.querySelectorAll('.kin.idle, .kin.wave, .kin.fire, .mehero .kin')].filter(k => !k.closest('svg.kart, svg.bridgeanim')).filter(k => { const r = k.getBoundingClientRect(); return r.width > 50 && r.top > 0 && r.bottom < innerHeight; });
    if (ks.length) kinCatch(ks[0], { say: false, quiet: true });
  }, 14000);
}

// Line icons.
const P = d => `<svg class="ic" width="1.25em" height="1.25em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const IC = {
  fire: P('<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z" fill="currentColor" stroke="none"/>'),
  bolt: P('<path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor" stroke="none"/>'),
  target: P('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6" fill="currentColor"/>'),
  repeat: P('<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M20 4v5h-5M4 20v-5h5"/>'),
  spk: P('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>'),
  mute: P('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/>'),
  x: P('<path d="M6 6l12 12M18 6 6 18"/>'),
  check: P('<path d="m5 12 5 5 9-10"/>'),
  arrow: P('<path d="m9 6 6 6-6 6"/>'),
  back: P('<path d="m15 6-6 6 6 6"/>'),
  learn: P('<circle cx="7" cy="12" r="3.5"/><path d="M10.5 12H21M17 12v3M20 12v3"/>'),
  people: P('<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 14.5c3 0 6 2 6 5.5"/>'),
  chart: P('<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>'),
  me: P('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>'),
  heart: P('<path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z" fill="currentColor" stroke="none"/>'),
  mic: P('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  pen: P('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  lock: P('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  clock: P('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  star: P('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="currentColor" stroke="none"/>'),
  gear: P('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
  compass: P('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'),
  key: P('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>'),
  link: P('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  sparkle: P('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'),
  cup: P('<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16M9 3v2M12 3v2"/>'),
  chat: P('<path d="M4 5h16v11H9l-5 4z"/>'),
  home: P('<path d="M4 11 12 4l8 7M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>'),
  bag: P('<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V4h6v3M4 12h16"/>'),
  tram: P('<rect x="6" y="5" width="12" height="13" rx="3"/><path d="M6 12h12M9 21l1-3M15 21l-1-3M10 2h4M12 2v3"/>'),
  cart: P('<path d="M3 4h2l2.5 11h10L20 8H7"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>'),
  work: P('<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/>'),
  food: P('<path d="M6 3v7a2 2 0 0 0 4 0V3M8 10v11M17 3c-2 0-3 3-3 7h3v11"/>'),
  cross: P('<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>'),
  phone: P('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>'),
  gift: P('<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1.5S9 9 12 9c3 0 6 .5 6-1.5S14 5 12 9"/>'),
  book: P('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/>'),
  pin: P('<path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>'),
  ear: P('<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5 2"/><path d="M10 10a2 2 0 0 1 4 0"/>'),
  slow: P('<circle cx="12" cy="13" r="8"/><path d="M12 13 8.5 10M12 3v2"/>'),
  tree: P('<path d="M12 21v-6M12 15l-4-3M12 13l4-3"/><circle cx="12" cy="8" r="5"/>'),
  shield: P('<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z"/>'),
  puzzle: P('<path d="M5 7h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4h-4a2 2 0 1 0-4 0H5v-4a2 2 0 1 0 0-4z"/>'),
};

// Situations get a line icon, picked from their emoji or their name.
const SIT_EMOJI = [['cup', '☕🍵🥐🍰🧁🍺🍷🥤'], ['chat', '💬🗣💭💞❤😊👋'], ['home', '🏡🏠👨👪🛋'], ['bag', '🧳✈🗺🏨🌍🚆'], ['tram', '🚋🚌🚇🚉🚲'], ['cart', '🛒🏪🛍🥖🍎'], ['work', '💼🏢📋👔🧾'], ['food', '🍽🍕🍝🥗🍳🍔'], ['cross', '🏥💊🩺⚕'], ['phone', '📞📱☎'], ['gift', '🎁'], ['book', '📖📚✏🎓']];
const SIT_WORD = [['cup', /caf|coffee|barista|bar\b|order|kaffee/i], ['chat', /partner|evening|talk|chat|friend|date|céline|celine|feel/i], ['home', /family|home|house|flat|apartment|neighbo/i], ['bag', /travel|trip|airport|hotel|holiday|vacation/i], ['tram', /tram|bus|train|commut|transport|station/i], ['cart', /shop|store|supermarket|market|grocer|buy/i], ['work', /work|shift|colleague|boss|office|meeting|job|customer|regular/i], ['food', /restaurant|dinner|lunch|food|eat|cook|kitchen/i], ['cross', /doctor|pharmac|health|hospital|dentist/i], ['phone', /phone|call|landlord|insurance|admin|appointment/i], ['book', /school|class|study|course|teacher/i], ['gift', /party|birthday|wedding/i], ['bag', /hair|clothes|bank|post/i], ['shield', /gym|sport|fitness/i]];
export function sitIcon(s) {
  const e = s?.emoji || '';
  for (const [k, set] of SIT_EMOJI) if (e && [...e].some(ch => set.includes(ch))) return IC[k];
  for (const [k, re] of SIT_WORD) if (re.test(s?.title || '')) return IC[k];
  return IC.pin;
}

// A number that rolls up to its new value instead of jumping.
export function countUp(el, to, from = 0, ms = 700) {
  if (!el) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || from === to) { el.textContent = to; return; }
  const t0 = performance.now();
  const step = t => {
    const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// A busy café under the voice: murmur, a coffee machine hiss, cups and spoons.
// Real-life noise for ear training: one continuous room (murmur that swells and settles, cups and
// spoons now and then) that keeps running from phrase to phrase until stopCafe() or a new screen.
let cafe = null;
function roomBuffer(sec) {
  const n = Math.ceil(AC.sampleRate * sec), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
  // blend the end into the start so the loop has no seam
  const x = Math.floor(AC.sampleRate * 0.3);
  for (let i = 0; i < x; i++) { const k = i / x; d[n - x + i] = d[n - x + i] * (1 - k) + d[i] * k; }
  return buf;
}
export function cafeNoise() {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    if (cafe) return; // already running: the room carries on between phrases
    const now = AC.currentTime, out = AC.createGain();
    out.gain.setValueAtTime(0.0001, now); out.gain.exponentialRampToValueAtTime(1, now + 0.8);
    out.connect(AC.destination);
    const layer = (freq, q, level, swell) => {
      const src = AC.createBufferSource(); src.buffer = roomBuffer(6 + Math.random() * 2); src.loop = true;
      const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
      const g = AC.createGain(); g.gain.value = level;
      // a slow swell, like voices rising and falling across the room
      const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = swell; lg.gain.value = level * 0.35;
      lfo.connect(lg).connect(g.gain);
      src.connect(bp).connect(g).connect(out); src.start(now, Math.random() * 4); lfo.start(now);
      return [src, lfo];
    };
    const nodes = [...layer(420, 0.7, 0.22, 0.13), ...layer(1100, 1.1, 0.07, 0.21)];
    // cups and spoons, scheduled a little ahead for as long as the room runs
    let next = now + 0.6 + Math.random();
    const clinks = () => {
      if (!cafe) return;
      while (next < AC.currentTime + 1.5) {
        const o = AC.createOscillator(), cg = AC.createGain();
        o.type = 'sine'; o.frequency.value = 2400 + Math.random() * 1800;
        cg.gain.setValueAtTime(0.0001, next); cg.gain.exponentialRampToValueAtTime(0.03 + Math.random() * 0.04, next + 0.005); cg.gain.exponentialRampToValueAtTime(0.0001, next + 0.2);
        o.connect(cg).connect(out); o.start(next); o.stop(next + 0.22);
        next += 0.7 + Math.random() * 1.8;
      }
    };
    cafe = { out, nodes, timer: setInterval(clinks, 500) };
    clinks();
  } catch { /* no audio */ }
}
export function stopCafe() {
  if (!cafe) return;
  const c = cafe; cafe = null;
  clearInterval(c.timer);
  try {
    const now = AC.currentTime;
    c.out.gain.cancelScheduledValues(now); c.out.gain.setValueAtTime(Math.max(0.0001, c.out.gain.value), now); c.out.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    c.nodes.forEach(n => { try { n.stop(now + 0.45); } catch { /* done */ } });
  } catch { /* no audio */ }
}
// the room goes quiet when the app goes to the background
document.addEventListener('visibilitychange', () => { if (document.hidden) stopCafe(); });

// iPhone: let the app's sounds play like media, even with the silent switch on, and wake the
// sound engine again on any tap after a call, an alarm or the app coming back.
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older Safari */ }
// The microphone needs the other mode: 'playback' blocks recording on iPhone. Switch while listening, then back.
export function micMode(on) {
  try { if (navigator.audioSession) navigator.audioSession.type = on ? 'play-and-record' : 'playback'; } catch { /* older Safari */ }
}
const wakeSound = () => {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state !== 'running') AC.resume();
  } catch { /* no audio */ }
};
document.addEventListener('touchend', wakeSound, { passive: true });
document.addEventListener('click', wakeSound);
