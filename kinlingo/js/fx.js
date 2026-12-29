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

// Kin: a chameleon. Like the learner, it changes colour with every language.
// Moods: idle, happy, sad, fire, wave, think, hear.
export function kin(cls = 'idle') {
  return `<svg class="kin ${cls}" viewBox="0 0 120 120" aria-hidden="true">
  <g class="waves" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M6 20h10M11 15v10"/><path d="M104 14h10M109 9v10"/></g>
  <g class="bd">
    <ellipse cx="60" cy="114" rx="46" ry="4.5" fill="var(--line)"/>
    <path class="branch" d="M2 100Q60 92 118 98" fill="none" stroke="#8a6a4a" stroke-width="7" stroke-linecap="round"/>
    <path class="tail" d="M96 76c12 2 18 12 16 22-2 10-12 14-19 9-6-5-3-13 3-13 5 0 6 6 2 7" fill="none" stroke-width="8" stroke-linecap="round"/>
    <path class="tailstripe" d="M96 76c12 2 18 12 16 22-2 10-12 14-19 9-6-5-3-13 3-13 5 0 6 6 2 7" fill="none" stroke-width="8" stroke-dasharray="2.2 5"/>
    <g class="farlegs"><path class="limb-o" d="M60 78l3 10-2 5" stroke-width="8.1"/><path class="limb" d="M60 78l3 10-2 5" stroke-width="5.5"/><g class="foot2 far"><path class="limb-o" d="M61 93q6 0 7.5 5.5" stroke-width="6.800000000000001"/><path class="limb" d="M61 93q6 0 7.5 5.5" stroke-width="4.2"/><path class="limb-o" d="M61 93q-6 1-6.5 6.5" stroke-width="6.800000000000001"/><path class="limb" d="M61 93q-6 1-6.5 6.5" stroke-width="4.2"/><circle class="claw" cx="68.6" cy="98.8" r="1.4"/><circle class="claw" cx="54.4" cy="99.8" r="1.4"/></g><path class="limb-o" d="M80 80l-3 9 2 4" stroke-width="8.1"/><path class="limb" d="M80 80l-3 9 2 4" stroke-width="5.5"/><g class="foot2 far"><path class="limb-o" d="M79 93q6 0 7.5 5.5" stroke-width="6.800000000000001"/><path class="limb" d="M79 93q6 0 7.5 5.5" stroke-width="4.2"/><path class="limb-o" d="M79 93q-6 1-6.5 6.5" stroke-width="6.800000000000001"/><path class="limb" d="M79 93q-6 1-6.5 6.5" stroke-width="4.2"/><circle class="claw" cx="86.6" cy="98.8" r="1.4"/><circle class="claw" cx="72.4" cy="99.8" r="1.4"/></g></g>
    <path class="skin" d="M34 66c2-20 20-32 40-30 20 2 29 18 25 32-4 13-17 18-34 18H46c-10 0-14-9-12-20z"/>
    <path class="scales" d="M54.6 45.0h.1M63.2 44.4h.1M68.8 43.8h.1M77.4 46.2h.1M49.4 50.8h.1M58.0 53.2h.1M66.6 52.6h.1M75.2 52.0h.1M80.8 51.4h.1M47.2 59.6h.1M52.8 59.0h.1M61.4 58.4h.1M70.0 57.8h.1M78.6 60.2h.1M87.2 59.6h.1M92.8 59.0h.1M50.6 64.8h.1M59.2 67.2h.1M64.8 66.6h.1M73.4 66.0h.1M82.0 65.4h.1M90.6 64.8h.1M54.0 73.0h.1M62.6 72.4h.1M71.2 71.8h.1M76.8 74.2h.1M85.4 73.6h.1" stroke-width="2" stroke-linecap="round"/>
    <path class="shade" d="M35 72c3 9 10 14 22 14h8c16 0 28-5 33-16-7 8-18 11-33 11H52c-8 0-13-3-17-9z"/>
    <path class="belly" d="M40 80q28 8 56-6-5 12-30 12-18 0-26-6z"/>
    <path class="sheen" d="M47 47q14-11 34-8" fill="none" stroke-width="3" stroke-linecap="round"/>
    <path class="band" d="M42 66q26-10 54-2" fill="none" stroke-width="5" stroke-linecap="round"/>
    <path class="ridge" d="M44 44l4-6 4 5 4-6 4 5 5-6 4 5 5-5 4 5 5-4 3 5" fill="none" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <path class="spots" d="M66 52a4 4 0 1 0 .1 0zM80 50a3 3 0 1 0 .1 0zM74 72a3.5 3.5 0 1 0 .1 0zM88 66a3 3 0 1 0 .1 0z"/>
    <g class="nearlegs"><path class="limb-o" d="M53 74l-8 11 3 7" stroke-width="9.6"/><path class="limb" d="M53 74l-8 11 3 7" stroke-width="7"/><g class="foot2 "><path class="limb-o" d="M48 92q6 0 7.5 5.5" stroke-width="6.800000000000001"/><path class="limb" d="M48 92q6 0 7.5 5.5" stroke-width="4.2"/><path class="limb-o" d="M48 92q-6 1-6.5 6.5" stroke-width="6.800000000000001"/><path class="limb" d="M48 92q-6 1-6.5 6.5" stroke-width="4.2"/><circle class="claw" cx="55.6" cy="97.8" r="1.4"/><circle class="claw" cx="41.4" cy="98.8" r="1.4"/></g><path class="limb-o" d="M86 76l8 9-4 7" stroke-width="9.6"/><path class="limb" d="M86 76l8 9-4 7" stroke-width="7"/><g class="foot2 "><path class="limb-o" d="M90 92q6 0 7.5 5.5" stroke-width="6.800000000000001"/><path class="limb" d="M90 92q6 0 7.5 5.5" stroke-width="4.2"/><path class="limb-o" d="M90 92q-6 1-6.5 6.5" stroke-width="6.800000000000001"/><path class="limb" d="M90 92q-6 1-6.5 6.5" stroke-width="4.2"/><circle class="claw" cx="97.6" cy="97.8" r="1.4"/><circle class="claw" cx="83.4" cy="98.8" r="1.4"/></g></g>
    <g class="hs">
      <path class="crest" d="M14 52C20 40 33 31 48 27c-3 11-3 21-1 31z"/>
      <path class="casque" d="M20 47q12-9 25-14M28 52q8-6 17-9" fill="none" stroke-width="1.6" stroke-linecap="round"/>
      <path class="skin" d="M46 60c-4-8-14-12-26-11C9 50 1 57 2 64c1 6 9 9 20 9 11 0 20-5 24-13z"/>
      <path class="sheen" d="M9 55q6-4.5 13-5.5" fill="none" stroke-width="2.4" stroke-linecap="round"/>
      <path class="tongue" d="M3 66Q-6 72-2 80" fill="none" stroke="#e8577f" stroke-width="3" stroke-linecap="round"/>
      <circle class="tongue-tip" cx="-2" cy="81" r="3.5" fill="#e8577f"/>
      <g class="turrets"><circle cx="27" cy="58" r="11"/></g>
      <circle class="ring" cx="27" cy="58" r="8.5" fill="none" stroke-width="2"/>
      <path class="creases" d="M27 47v2.5M18 52l2 1.5M36 52l-2 1.5M17 63l2.3-.8M37 63l-2.3-.8" fill="none" stroke-width="1.4" stroke-linecap="round"/>
      <circle class="nostril" cx="7" cy="60" r="1.1"/>
      <path class="scales" d="M14 70h.1M20 71h.1M26 70h.1M36 66h.1M40 60h.1" stroke-width="2.2" stroke-linecap="round"/>
      <circle class="eyew" cx="27" cy="58" r="6"/>
      <g class="eyes"><g class="trk"><circle class="e-n" cx="25.6" cy="58" r="2.9" fill="#161616"/><circle class="glint e-n" cx="24.5" cy="56.7" r="1.05" fill="#fff"/></g></g>
      <ellipse class="lid" cx="27" cy="58" rx="6.6" ry="6.6"/>
      <g fill="none" stroke="#161616" stroke-width="3" stroke-linecap="round">
        <path class="e-h" d="M21 60q6-7 12 0"/><path class="e-s" d="M18 46l14 5"/>
        <path class="m-n" d="M3 66q13 5.5 26.5 3q3.6-.7 5.2-3.6"/><path class="m-h" d="M3 65q14 12 30 3z" fill="#161616"/><path class="m-s" d="M3 69q12-5 30-1"/>
      </g>
    </g>
    <g class="hf">
      <path class="crest" d="M12 50Q27 12 42 50z"/>
      <path class="casque" d="M27 34v11M20 40q7 3 14 0" fill="none" stroke-width="1.6" stroke-linecap="round"/>
      <path class="skin" d="M27 38c13 1 22 12 21 26-1 12-10 19-21 19S7 76 6 64C5 50 14 39 27 38z"/>
      <path class="sheen" d="M17 45q10-4 20 0" fill="none" stroke-width="2.4" stroke-linecap="round"/>
      <path class="band" d="M14 76q13 7 26 0" fill="none" stroke-width="3" stroke-linecap="round"/>
      <g class="turrets"><circle cx="11" cy="58" r="10"/><circle cx="43" cy="58" r="10"/></g>
      <g fill="none" stroke-width="2" class="ringf"><circle cx="11" cy="58" r="7.5"/><circle cx="43" cy="58" r="7.5"/></g>
      <g class="eyew"><circle cx="11" cy="58" r="5.5"/><circle cx="43" cy="58" r="5.5"/></g>
      <g class="eyes"><g class="trk"><circle class="e-n" cx="11" cy="58" r="2.7" fill="#161616"/><circle class="glint e-n" cx="9.9" cy="56.8" r="1" fill="#fff"/></g><g class="trk2"><circle class="e-n" cx="43" cy="58" r="2.7" fill="#161616"/><circle class="glint e-n" cx="41.9" cy="56.8" r="1" fill="#fff"/></g></g>
      <ellipse class="lid" cx="11" cy="58" rx="6" ry="6"/><ellipse class="lid lid2" cx="43" cy="58" rx="6" ry="6"/>
      <circle class="nostril" cx="24" cy="66" r="1"/><circle class="nostril" cx="30" cy="66" r="1"/>
      <circle cx="17" cy="70" r="3" fill="#e8577f" opacity=".35"/><circle cx="37" cy="70" r="3" fill="#e8577f" opacity=".35"/>
      <g fill="none" stroke="#161616" stroke-width="3" stroke-linecap="round">
        <path class="e-h" d="M6 60q5-6 10 0M38 60q5-6 10 0"/><path class="e-s" d="M4 47l11 4M50 47l-11 4"/>
        <path class="m-n" d="M19 72q8 6 16 0"/><path class="m-h" d="M17 70q10 13 20 0z" fill="#161616"/><path class="m-s" d="M19 76q8-5 16 0"/>
      </g>
    </g>
  </g>
  <g class="spark" fill="#ffc531" stroke="#161616" stroke-width="2"><path d="M14 10l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M104 6l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M112 54l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></g>
  <g class="dots" fill="var(--brand)"><circle cx="96" cy="12" r="4"/><circle cx="106" cy="12" r="4"/><circle cx="116" cy="12" r="4"/></g>
  </svg>`;
}

// Kin's eyes follow your finger or pointer; when nothing moves they look straight at you,
// and the second eye wanders on its own now and then, like a real chameleon's.
let eyesOn = false;
export function initEyes() {
  if (eyesOn || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  eyesOn = true;
  let px = null, py = null, last = 0, queued = false;
  const update = () => {
    queued = false;
    const fresh = Date.now() - last < 2500;
    document.querySelectorAll('svg.kin').forEach(k => {
      if (!fresh || px === null) {
        // nobody moving: he looks around on his own, in quick darts, and often back at you
        const look = Math.random() < 0.45;
        k.style.setProperty('--ex', look ? 0 : (Math.random() * 2 - 1).toFixed(2));
        k.style.setProperty('--ey', look ? 0 : (Math.random() * 1.6 - 0.8).toFixed(2));
        return;
      }
      const r = k.getBoundingClientRect();
      if (!r.width) return;
      const dx = (px - (r.left + r.width * 0.25)) / (r.width * 1.5), dy = (py - (r.top + r.height * 0.5)) / (r.height * 1.5);
      k.style.setProperty('--ex', Math.max(-1, Math.min(1, dx)).toFixed(2));
      k.style.setProperty('--ey', Math.max(-1, Math.min(1, dy)).toFixed(2));
    });
  };
  const move = e => { px = e.clientX; py = e.clientY; last = Date.now(); if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', move, { passive: true });
  setInterval(() => {
    const root = document.documentElement.style;
    if (Math.random() < 0.5) { root.setProperty('--wx', 0); root.setProperty('--wy', 0); }
    else { root.setProperty('--wx', (Math.random() * 2 - 1).toFixed(2)); root.setProperty('--wy', (Math.random() * 1.4 - 0.7).toFixed(2)); }
    update();
  }, 1700);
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
  const list = one ? [one] : [...document.querySelectorAll('svg.kin')].filter(k => k.getBoundingClientRect().width);
  for (const k of list) {
    const was = k.dataset.mood ?? (k.dataset.mood = k.getAttribute('class').replace(/\bkin\b/g, '').trim() || 'idle');
    if (KEEP.test(was)) continue;
    clearTimeout(k._cheer);
    k.setAttribute('class', 'kin');
    void k.getBoundingClientRect();
    k.setAttribute('class', `kin happy ${/fire/.test(was) ? 'fire' : ''}`.trim());
    k._cheer = setTimeout(() => k.setAttribute('class', `kin ${was}`), 1900);
  }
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
  k.classList.add('catching');
  // the mouth, in page coordinates (the side head looks left)
  const mx = r.left + (3 / 120) * r.width, my = r.top + (66 / 120) * r.height;
  const layer = document.createElement('div');
  layer.className = 'catch';
  const chip = document.createElement('span');
  chip.className = 'cword';
  chip.textContent = word.length > 26 ? word.slice(0, 24) + '…' : word;
  layer.appendChild(chip);
  document.body.appendChild(layer);
  const cw = chip.offsetWidth, ch = chip.offsetHeight;
  const reach = Math.min(170, Math.max(70, r.width * 1.2));
  let tx = mx - reach, ty = my - reach * 0.45 + (Math.random() * 30 - 15);
  tx = Math.max(8 + cw / 2, Math.min(innerWidth - 8 - cw / 2, tx));
  ty = Math.max(8 + ch / 2, ty);
  chip.style.left = `${tx - cw / 2}px`; chip.style.top = `${ty - ch / 2}px`;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'ctongue');
  svg.setAttribute('width', innerWidth); svg.setAttribute('height', innerHeight);
  const line = document.createElementNS(NS, 'path');
  const midx = (mx + tx) / 2, midy = Math.max(my, ty) + 18;
  line.setAttribute('d', `M${mx} ${my} Q${midx} ${midy} ${tx} ${ty}`);
  line.setAttribute('fill', 'none'); line.setAttribute('stroke', '#e8577f'); line.setAttribute('stroke-width', Math.max(3, r.width / 30)); line.setAttribute('stroke-linecap', 'round');
  const tip = document.createElementNS(NS, 'circle');
  tip.setAttribute('r', Math.max(4, r.width / 22)); tip.setAttribute('fill', '#e8577f');
  svg.append(line, tip);
  layer.appendChild(svg);
  const len = line.getTotalLength();
  line.style.strokeDasharray = `${len}`; line.style.strokeDashoffset = `${len}`;
  const at = f => line.getPointAtLength(len * f);
  const t0 = performance.now(), appear = 260, out = 200, hold = 90, back = 320;
  chip.animate([{ transform: 'scale(.3) translateY(10px)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: appear, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'both' });
  const step = now => {
    const t = now - t0;
    let f = 0;
    if (t < appear) f = 0;
    else if (t < appear + out) f = (t - appear) / out;
    else if (t < appear + out + hold) f = 1;
    else f = Math.max(0, 1 - (t - appear - out - hold) / back);
    const e = f * f * (3 - 2 * f);
    line.style.strokeDashoffset = `${len * (1 - e)}`;
    const p = at(e);
    tip.setAttribute('cx', p.x); tip.setAttribute('cy', p.y);
    tip.style.opacity = f > 0.02 ? 1 : 0;
    if (t >= appear + out) {
      const q = at(e);
      chip.style.left = `${q.x - cw / 2}px`; chip.style.top = `${q.y - ch / 2}px`;
      chip.style.transform = `scale(${0.35 + 0.65 * e})`;
    }
    if (t < appear + out + hold + back) return requestAnimationFrame(step);
    layer.remove();
    k.classList.remove('catching');
    k.classList.add('gulp');
    setTimeout(() => { k.classList.remove('gulp'); k._catching = false; }, 450);
    if (!o.quiet) cheer(k);
    o.done?.(word);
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
// Tapping Kin: he turns to look at you, changes colour, then turns back and catches one of your words.
export function kinTap(k) {
  if (!k || k._tapping) return;
  k._tapping = true;
  cheer(k);
  k.classList.remove('turnback');
  k.classList.add('faceyou');
  setTimeout(() => {
    k.classList.remove('faceyou');
    k.classList.add('turnback');
    setTimeout(() => { k.classList.remove('turnback'); kinCatch(k); k._tapping = false; }, 520);
  }, 1500);
}
addEventListener('click', e => { const k = e.target.closest?.('svg.kin'); if (k && !k.closest('#pk')) kinTap(k); });
// Now and then, a Kin on screen catches a word on his own.
let idleT = null;
export function kinIdle(on = true) {
  clearInterval(idleT);
  if (!on || still()) return;
  idleT = setInterval(() => {
    if (document.hidden || document.body.classList.contains('playing') || document.getElementById('ov')?.hidden === false) return;
    const ks = [...document.querySelectorAll('svg.kin.idle, svg.kin.wave, svg.kin.fire, .mehero svg.kin')].filter(k => { const r = k.getBoundingClientRect(); return r.width > 50 && r.top > 0 && r.bottom < innerHeight; });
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
