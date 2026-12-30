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
export function kin(cls = 'idle') { return kinCartoon(cls); }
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
  <defs><clipPath id="kb${id}"><path d="M36 64C38 51 52 41.5 70 41C85 40.6 96 47.5 99 57C100.4 62 99.4 67 96.4 70.6C91 77 79.6 80.4 66 80.8C56 81 47.6 79.6 42 76C37.4 72.8 35.4 68.6 36 64Z"/></clipPath></defs>
  <g class="waves" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M6 20h10M11 15v10"/><path d="M104 14h10M109 9v10"/></g>
  <g class="bd">
    <ellipse cx="60" cy="114" rx="46" ry="4.5" fill="var(--line)"/>
    <g class="branch3"><path class="branch" d="M6 100Q60 92 118 98" fill="none" stroke="#7a5636" stroke-width="11"/><path d="M6 100Q60 92 118 98" transform="translate(0 3.6)" fill="none" stroke="#4f331f" stroke-width="3.4" opacity=".75"/><path d="M6 100Q60 92 118 98" transform="translate(0 -3.1)" fill="none" stroke="#a47a52" stroke-width="4.4"/><path d="M6 100Q60 92 118 98" transform="translate(0 -4.4)" fill="none" stroke="#d4ae84" stroke-width="1" opacity=".8"/><path class="bark" d="M24 97.5q5-.6 10-1.6M40 95.4q6-.9 9-1.1M70 94.7q7 .1 11 .5M98 96.2q5 .4 9 .9M30 100q4-.8 7-1M84 98.4q5 .2 8 .7" fill="none" stroke="#5a3b24" stroke-width=".9" stroke-linecap="round" opacity=".75"/><ellipse cx="6" cy="100" rx="2.4" ry="5.5" fill="#cfa36c" stroke="#7a5636" stroke-width="1"/><ellipse cx="6" cy="100" rx="1.1" ry="2.6" fill="none" stroke="#a8783f" stroke-width=".7"/><path d="M118 98q2 .2 2 0" fill="none" stroke="#7a5636" stroke-width="7" stroke-linecap="round"/></g>
    <g class="leaves"><path class="twig" d="M17 93q-3-6 0-11" fill="none" stroke="#8a6a4a" stroke-width="2.4" stroke-linecap="round"/>
      <g class="leaf l1"><path d="M17 82q-10-3-12-13 10 1 12 13z" fill="#4f9e35"/><path d="M17 82q-5-6-10-11" fill="none" stroke="#b6dc84" stroke-width=".9"/></g>
      <g class="leaf l2"><path d="M17 86q7-7 16-6-6 9-16 6z" fill="#6cb843"/><path d="M17 86q8-4 14-5" fill="none" stroke="#d2ec9c" stroke-width=".9"/></g>
      <g class="leaf l3"><path d="M14 104q-7 3-8 11 8-2 8-11z" fill="#3f8a2e"/></g>
      <g class="leaf l4"><path d="M113 101q6 5 6 13-7-4-6-13z" fill="#5aa63a"/></g></g>
    <ellipse class="bshadow" cx="70" cy="92.6" rx="27" ry="2.4"/>
    <g class="sway"><g class="tailg"><ellipse class="cshadow" cx="113" cy="98.4" rx="3.4" ry="4.8"/><path class="tail" d="M96 65C105.6 63.4 113.8 69 114.2 77C114.6 85 112.8 95 112.2 103.2" fill="none" stroke-width="6.6" stroke-linecap="round" stroke-linejoin="round"/><path class="tail" d="M112.2 103.2 L112.59 103.98 L112.89 104.78 L113.1 105.62 L113.22 106.46 L113.25 107.3 L113.18 108.14 L113.03 108.97 L112.8 109.76 L112.48 110.52 L112.08 111.24 L111.61 111.91 L111.07 112.51 L110.48 113.06 L109.84 113.53 L109.15 113.93" fill="none" stroke-width="5.3" stroke-linecap="round" stroke-linejoin="round"/><path class="tail" d="M109.15 113.93 L108.43 114.25 L107.68 114.49 L106.92 114.64 L106.15 114.71 L105.39 114.7 L104.63 114.61 L103.9 114.44 L103.19 114.19 L102.52 113.87 L101.89 113.48 L101.31 113.03 L100.79 112.52 L100.32 111.97 L99.93 111.37 L99.6 110.74" fill="none" stroke-width="4.86" stroke-linecap="round" stroke-linejoin="round"/><path class="tail" d="M99.6 110.74 L99.35 110.08 L99.17 109.4 L99.06 108.71 L99.03 108.02 L99.07 107.34 L99.19 106.67 L99.37 106.03 L99.63 105.41 L99.94 104.82 L100.31 104.28 L100.74 103.79 L101.21 103.35 L101.72 102.97 L102.27 102.65 L102.84 102.39" fill="none" stroke-width="4.41" stroke-linecap="round" stroke-linejoin="round"/><path class="tail" d="M102.84 102.39 L103.43 102.19 L104.03 102.07 L104.64 102 L105.25 102.01 L105.84 102.08 L106.42 102.21 L106.98 102.4 L107.5 102.65 L108 102.95 L108.45 103.3 L108.85 103.7 L109.21 104.12 L109.52 104.59 L109.77 105.07 L109.97 105.58" fill="none" stroke-width="3.97" stroke-linecap="round" stroke-linejoin="round"/><path class="tail" d="M109.97 105.58 L110.1 106.09 L110.18 106.62 L110.2 107.14 L110.17 107.66 L110.08 108.16 L109.94 108.65 L109.75 109.11 L109.51 109.54 L109.23 109.94 L108.91 110.3 L108.56 110.62 L108.18 110.9 L107.78 111.13 L107.36 111.32 L106.93 111.45" fill="none" stroke-width="3.53" stroke-linecap="round" stroke-linejoin="round"/><path class="tail" d="M106.93 111.45 L106.49 111.54 L106.05 111.57 L105.62 111.56 L105.2 111.5 L104.79 111.4 L104.4 111.26 L104.04 111.07 L103.7 110.85 L103.4 110.6 L103.13 110.33 L102.89 110.02 L102.69 109.7 L102.54 109.37 L102.42 109.03 L102.34 108.68" fill="none" stroke-width="3.09" stroke-linecap="round" stroke-linejoin="round"/><path class="tail" d="M102.34 108.68 L102.3 108.33 L102.31 107.99 L102.35 107.65 L102.42 107.33 L102.53 107.02 L102.67 106.74 L102.84 106.48 L103.03 106.24 L103.24 106.04 L103.47 105.86 L103.71 105.71 L103.96 105.6 L104.22 105.51 L104.48 105.46 L104.73 105.44" fill="none" stroke-width="2.64" stroke-linecap="round" stroke-linejoin="round"/><path class="tail" d="M104.73 105.44 L104.98 105.45 L105.22 105.49 L105.45 105.56 L105.66 105.65 L105.85 105.76 L106.02 105.89 L106.16 106.03 L106.28 106.19 L106.38 106.35 L106.45 106.53 L106.49 106.7 L106.51 106.87 L106.5 107.04 L106.45 107.19 L106.37 107.34" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path class="tailstripe" d="M96 65C105.6 63.4 113.8 69 114.2 77C114.6 85 112.8 95 112.2 103.2" fill="none" stroke-width="6.6" stroke-dasharray="2 3.6" stroke-linejoin="round"/><path class="tailstripe" d="M112.2 103.2 L112.59 103.98 L112.89 104.78 L113.1 105.62 L113.22 106.46 L113.25 107.3 L113.18 108.14 L113.03 108.97 L112.8 109.76 L112.48 110.52 L112.08 111.24 L111.61 111.91 L111.07 112.51 L110.48 113.06 L109.84 113.53 L109.15 113.93" fill="none" stroke-width="5.3" stroke-dasharray="2 3.6" stroke-linejoin="round"/><path class="tailstripe" d="M109.15 113.93 L108.43 114.25 L107.68 114.49 L106.92 114.64 L106.15 114.71 L105.39 114.7 L104.63 114.61 L103.9 114.44 L103.19 114.19 L102.52 113.87 L101.89 113.48 L101.31 113.03 L100.79 112.52 L100.32 111.97 L99.93 111.37 L99.6 110.74" fill="none" stroke-width="4.86" stroke-dasharray="2 3.6" stroke-linejoin="round"/><path class="tailstripe" d="M99.6 110.74 L99.35 110.08 L99.17 109.4 L99.06 108.71 L99.03 108.02 L99.07 107.34 L99.19 106.67 L99.37 106.03 L99.63 105.41 L99.94 104.82 L100.31 104.28 L100.74 103.79 L101.21 103.35 L101.72 102.97 L102.27 102.65 L102.84 102.39" fill="none" stroke-width="4.41" stroke-dasharray="2 3.6" stroke-linejoin="round"/><path class="tailstripe" d="M102.84 102.39 L103.43 102.19 L104.03 102.07 L104.64 102 L105.25 102.01 L105.84 102.08 L106.42 102.21 L106.98 102.4 L107.5 102.65 L108 102.95 L108.45 103.3 L108.85 103.7 L109.21 104.12 L109.52 104.59 L109.77 105.07 L109.97 105.58" fill="none" stroke-width="3.97" stroke-dasharray="2 3.6" stroke-linejoin="round"/><path class="tailstripe" d="M109.97 105.58 L110.1 106.09 L110.18 106.62 L110.2 107.14 L110.17 107.66 L110.08 108.16 L109.94 108.65 L109.75 109.11 L109.51 109.54 L109.23 109.94 L108.91 110.3 L108.56 110.62 L108.18 110.9 L107.78 111.13 L107.36 111.32 L106.93 111.45" fill="none" stroke-width="3.53" stroke-dasharray="2 3.6" stroke-linejoin="round"/><path class="tailstripe" d="M106.93 111.45 L106.49 111.54 L106.05 111.57 L105.62 111.56 L105.2 111.5 L104.79 111.4 L104.4 111.26 L104.04 111.07 L103.7 110.85 L103.4 110.6 L103.13 110.33 L102.89 110.02 L102.69 109.7 L102.54 109.37 L102.42 109.03 L102.34 108.68" fill="none" stroke-width="3.09" stroke-dasharray="2 3.6" stroke-linejoin="round"/><path class="tailstripe" d="M102.34 108.68 L102.3 108.33 L102.31 107.99 L102.35 107.65 L102.42 107.33 L102.53 107.02 L102.67 106.74 L102.84 106.48 L103.03 106.24 L103.24 106.04 L103.47 105.86 L103.71 105.71 L103.96 105.6 L104.22 105.51 L104.48 105.46 L104.73 105.44" fill="none" stroke-width="2.64" stroke-dasharray="2 3.6" stroke-linejoin="round"/><path class="tailstripe" d="M104.73 105.44 L104.98 105.45 L105.22 105.49 L105.45 105.56 L105.66 105.65 L105.85 105.76 L106.02 105.89 L106.16 106.03 L106.28 106.19 L106.38 106.35 L106.45 106.53 L106.49 106.7 L106.51 106.87 L106.5 107.04 L106.45 107.19 L106.37 107.34" fill="none" stroke-width="2.2" stroke-dasharray="2 3.6" stroke-linejoin="round"/></g>
    <g class="farlegs"><path class="lgo" d="M61 79.5Q65.19 82.25 68 86.4" stroke-width="5.5"/><path class="lgo" d="M68 86.4Q64.18 87.84 61 90.4" stroke-width="4.2"/><path class="lgi lgf2" d="M61 79.5Q65.19 82.25 68 86.4" stroke-width="4.2"/><path class="lgi lgf2" d="M68 86.4Q64.18 87.84 61 90.4" stroke-width="2.9"/><circle class="lgk lgf2" cx="68" cy="86.4" r="1.8"/><g class="foot4 far"><path class="toe-o" d="M61 90.4L59.3 90.3" stroke-width="3.2"/><path class="toe tb" d="M61 90.4L59.3 90.3" stroke-width="1.9"/><path class="toe-o" d="M61 90.4L61.9 90.3" stroke-width="3.2"/><path class="toe tb" d="M61 90.4L61.9 90.3" stroke-width="1.9"/><ellipse class="cshadow" cx="62.2" cy="96.3" rx="3.7" ry="4.9"/><path class="toe-o" d="M59.9 90.4C60.5 93.5 61.2 97 60.7 100.2" stroke-width="3.4"/><path class="toe" d="M59.9 90.4C60.5 93.5 61.2 97 60.7 100.2" stroke-width="2.2"/><circle class="pad" cx="60.7" cy="99.9" r="0.9"/><path class="nail" d="M60.5 100.9q-0.3 1.3 -1.5 1.4"/><path class="toe-o" d="M62.1 90.4C62.7 93.5 63.4 97 62.9 100.2" stroke-width="3.4"/><path class="toe" d="M62.1 90.4C62.7 93.5 63.4 97 62.9 100.2" stroke-width="2.2"/><circle class="pad" cx="62.9" cy="99.9" r="0.9"/><path class="nail" d="M62.7 100.9q-0.3 1.3 -1.5 1.4"/><ellipse class="palm" cx="61" cy="90.4" rx="2.7" ry="1.7"/></g><path class="lgo" d="M82 79Q79.26 83.5 75 86.6" stroke-width="5.9"/><path class="lgo" d="M75 86.6Q76.69 88.84 79 90.44" stroke-width="4.3"/><path class="lgi lgf2" d="M82 79Q79.26 83.5 75 86.6" stroke-width="4.6"/><path class="lgi lgf2" d="M75 86.6Q76.69 88.84 79 90.44" stroke-width="3"/><circle class="lgk lgf2" cx="75" cy="86.6" r="1.86"/><g class="foot4 far"><path class="toe-o" d="M79 90.4L77.3 90.3" stroke-width="3.2"/><path class="toe tb" d="M79 90.4L77.3 90.3" stroke-width="1.9"/><path class="toe-o" d="M79 90.4L79.9 90.3" stroke-width="3.2"/><path class="toe tb" d="M79 90.4L79.9 90.3" stroke-width="1.9"/><ellipse class="cshadow" cx="80.2" cy="96.3" rx="3.7" ry="4.9"/><path class="toe-o" d="M77.9 90.4C78.5 93.5 79.2 97 78.7 100.2" stroke-width="3.4"/><path class="toe" d="M77.9 90.4C78.5 93.5 79.2 97 78.7 100.2" stroke-width="2.2"/><circle class="pad" cx="78.7" cy="99.9" r="0.9"/><path class="nail" d="M78.5 100.9q-0.3 1.3 -1.5 1.4"/><path class="toe-o" d="M80.1 90.4C80.7 93.5 81.4 97 80.9 100.2" stroke-width="3.4"/><path class="toe" d="M80.1 90.4C80.7 93.5 81.4 97 80.9 100.2" stroke-width="2.2"/><circle class="pad" cx="80.9" cy="99.9" r="0.9"/><path class="nail" d="M80.7 100.9q-0.3 1.3 -1.5 1.4"/><ellipse class="palm" cx="79" cy="90.4" rx="2.7" ry="1.7"/></g></g>
    <g class="lower" transform="translate(0 4)"><path class="skin" d="M36 64C38 51 52 41.5 70 41C85 40.6 96 47.5 99 57C100.4 62 99.4 67 96.4 70.6C91 77 79.6 80.4 66 80.8C56 81 47.6 79.6 42 76C37.4 72.8 35.4 68.6 36 64Z"/>
    <g clip-path="url(#kb${id})">
    <path class="scales" d="M54.6 45.0h.1M63.2 44.4h.1M68.8 43.8h.1M77.4 46.2h.1M49.4 50.8h.1M58.0 53.2h.1M66.6 52.6h.1M75.2 52.0h.1M80.8 51.4h.1M47.2 59.6h.1M52.8 59.0h.1M61.4 58.4h.1M70.0 57.8h.1M78.6 60.2h.1M87.2 59.6h.1M92.8 59.0h.1M50.6 64.8h.1M59.2 67.2h.1M64.8 66.6h.1M73.4 66.0h.1M82.0 65.4h.1M90.6 64.8h.1M54.0 73.0h.1M62.6 72.4h.1M71.2 71.8h.1M76.8 74.2h.1M85.4 73.6h.1" stroke-width="2" stroke-linecap="round"/>
    <path class="shade" d="M35 72c3 9 10 14 22 14h8c16 0 28-5 33-16-7 8-18 11-33 11H52c-8 0-13-3-17-9z" transform="translate(1 -4)"/>
    <path class="belly" d="M40 80q28 8 56-6-5 12-30 12-18 0-26-6z" transform="translate(1 -4)"/>
    <path class="sheen" d="M47 47q14-11 34-8" fill="none" stroke-width="3" stroke-linecap="round"/>
    <path class="band" d="M42 66q26-10 54-2" fill="none" stroke-width="5" stroke-linecap="round"/>
    </g>
    <path class="ridge" d="M47.1 48 L47.8 44.8 L50.9 45.7 L52 42.4 L55.2 43.9 L56.6 40.5 L59.8 42.5 L61.7 39 L64.1 41.7 L65.7 38.3 L68 41.3 L69.9 37.8 L72.2 41.2 L74.6 38.1 L76.4 41.5 L79 38.8 L80.4 42.2 L83 40 L84.5 43.4 L87.6 41.9 L88.5 45.3 L91.7 44.3 L92 47.6" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <path class="spots" d="M66 52a4 4 0 1 0 .1 0zM80 50a3 3 0 1 0 .1 0zM74 72a3.5 3.5 0 1 0 .1 0zM88 66a3 3 0 1 0 .1 0z"/>
    </g>
    <g class="nearlegs"><g class="fleg"><path class="lgo" d="M52.5 76Q57.11 79.55 60 84.6" stroke-width="6.5"/><path class="lgo" d="M60 84.6Q53.41 87.35 48 92.02" stroke-width="4.7"/><path class="lgi" d="M52.5 76Q57.11 79.55 60 84.6" stroke-width="5.2"/><path class="lgi" d="M60 84.6Q53.41 87.35 48 92.02" stroke-width="3.4"/><circle class="lgk" cx="60" cy="84.6" r="2.11"/><path class="lgh" d="M52.5 76Q57.11 79.55 60 84.6" stroke-width="1.46" transform="translate(-.5 -.5)"/><path class="lgh" d="M60 84.6Q53.41 87.35 48 92.02" stroke-width="0.88" transform="translate(-.45 -.3)"/><g class="foot4"><path class="toe-o" d="M48 92L46.1 90.7" stroke-width="3.6"/><path class="toe tb" d="M48 92L46.1 90.7" stroke-width="2.2"/><path class="toe-o" d="M48 92L49.1 90.7" stroke-width="3.6"/><path class="toe tb" d="M48 92L49.1 90.7" stroke-width="2.2"/><ellipse class="cshadow" cx="49.2" cy="96.7" rx="4.2" ry="4.9"/><path class="toe-o" d="M46.8 92C47.4 93.9 48.1 97.4 47.6 100.6" stroke-width="3.9"/><path class="toe" d="M46.8 92C47.4 93.9 48.1 97.4 47.6 100.6" stroke-width="2.5"/><circle class="pad" cx="47.6" cy="100.3" r="1.1"/><path class="nail" d="M47.4 101.3q-0.3 1.3 -1.5 1.4"/><path class="toe-o" d="M49.2 92C49.9 93.9 50.6 97.4 50.1 100.6" stroke-width="3.9"/><path class="toe" d="M49.2 92C49.9 93.9 50.6 97.4 50.1 100.6" stroke-width="2.5"/><circle class="pad" cx="50.1" cy="100.3" r="1.1"/><path class="nail" d="M49.9 101.3q-0.3 1.3 -1.5 1.4"/><ellipse class="palm" cx="48" cy="92" rx="3.1" ry="1.9"/></g></g><path class="lgo" d="M89 74.5Q86.07 80.65 81 85.2" stroke-width="7.1"/><path class="lgo" d="M81 85.2Q84.96 89.32 90 92.01" stroke-width="4.8"/><path class="lgi" d="M89 74.5Q86.07 80.65 81 85.2" stroke-width="5.8"/><path class="lgi" d="M81 85.2Q84.96 89.32 90 92.01" stroke-width="3.5"/><circle class="lgk" cx="81" cy="85.2" r="2.17"/><path class="lgh" d="M89 74.5Q86.07 80.65 81 85.2" stroke-width="1.62" transform="translate(-.5 -.5)"/><path class="lgh" d="M81 85.2Q84.96 89.32 90 92.01" stroke-width="0.91" transform="translate(-.45 -.3)"/><g class="foot4"><path class="toe-o" d="M90 92L88.1 90.7" stroke-width="3.6"/><path class="toe tb" d="M90 92L88.1 90.7" stroke-width="2.2"/><path class="toe-o" d="M90 92L91.1 90.7" stroke-width="3.6"/><path class="toe tb" d="M90 92L91.1 90.7" stroke-width="2.2"/><ellipse class="cshadow" cx="91.2" cy="96.7" rx="4.2" ry="4.9"/><path class="toe-o" d="M88.8 92C89.3 93.9 90.2 97.4 89.7 100.6" stroke-width="3.9"/><path class="toe" d="M88.8 92C89.3 93.9 90.2 97.4 89.7 100.6" stroke-width="2.5"/><circle class="pad" cx="89.7" cy="100.3" r="1.1"/><path class="nail" d="M89.5 101.3q-0.3 1.3 -1.5 1.4"/><path class="toe-o" d="M91.2 92C91.8 93.9 92.7 97.4 92.2 100.6" stroke-width="3.9"/><path class="toe" d="M91.2 92C91.8 93.9 92.7 97.4 92.2 100.6" stroke-width="2.5"/><circle class="pad" cx="92.2" cy="100.3" r="1.1"/><path class="nail" d="M92 101.3q-0.3 1.3 -1.5 1.4"/><ellipse class="palm" cx="90" cy="92" rx="3.1" ry="1.9"/></g></g>
    <g transform="translate(0 4)">${headSVG(MOOD_T(cls))}</g></g>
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
    const r = k.getBoundingClientRect(), ex = r.left + 33.6 / 120 * r.width, ey = r.top + 56.2 / 120 * r.height;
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
  e.apt?.setAttribute('transform', `translate(${(st.gx * 3.1).toFixed(2)} ${(st.gy * 2.9).toFixed(2)})`);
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
  const kr = !!k.querySelector?.('.eyeT');
  const mx = m3 ? m3.x : r.left + ((kr ? 12.3 : 3) / 120) * r.width, my = m3 ? m3.y : r.top + ((kr ? 63.8 : 70) / 120) * r.height;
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
