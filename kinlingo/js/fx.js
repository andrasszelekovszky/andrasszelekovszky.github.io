// Sounds, haptics, confetti and Kin, the mascot.
let AC = null;
export const prefs = {
  get fx() { return localStorage.getItem('kl.fx') !== '0'; },
  set fx(v) { localStorage.setItem('kl.fx', v ? '1' : '0'); },
};

export function sfx(kind) {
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
  const C = ['#1f3b60', '#417cf7', '#5869c7', '#ffffff', '#161616', '#9fb8ff', '#2fbf84'];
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
  <g class="waves" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M6 24h10M11 19v10"/><path d="M104 18h10M109 13v10"/></g>
  <g class="bd">
    <ellipse cx="60" cy="113" rx="46" ry="5" fill="var(--line)"/>
    <path class="branch" d="M4 104Q60 96 116 104" fill="none" stroke="#8a6a4a" stroke-width="6" stroke-linecap="round"/>
    <path class="tail" d="M90 82q26 2 24-20t-20-18q-12 2-9 14t13 5" fill="none" stroke-width="9" stroke-linecap="round"/>
    <path class="leg" d="M52 86l-4 14M84 84l4 15" fill="none" stroke-width="7" stroke-linecap="round"/>
    <path class="skin" d="M38 60c10-18 46-20 58 0 9 15 1 30-20 31H52c-14 0-20-16-14-31z"/>
    <path class="belly" d="M44 84q22 8 46-4-4 12-22 12-16 0-24-8z"/>
    <path class="ridge" d="M46 50l5-7 5 6 5-7 5 6 5-6 5 6 5-5 5 6" fill="none" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <path class="skin" d="M46 58c-6-16-24-22-38-12-9 7-8 21 3 25 12 4 28 2 37-2z"/>
    <path class="crest" d="M42 50q-3-20-20-22 5 12 2 21z"/>
    <path class="spots" d="M70 58a5 5 0 1 0 .1 0zM84 66a4 4 0 1 0 .1 0zM62 74a3.5 3.5 0 1 0 .1 0z"/>
    <path class="tongue" d="M6 66Q-2 70 2 78q4 4 8 0" fill="none" stroke="#e8577f" stroke-width="3.5" stroke-linecap="round"/>
    <g class="turrets"><circle cx="27" cy="54" r="12"/></g>
    <circle cx="27" cy="54" r="8" fill="#fff"/>
    <g fill="#161616" class="eyes"><circle class="e-n" cx="25" cy="54" r="4"/></g>
    <g fill="none" stroke="#161616" stroke-width="3.5" stroke-linecap="round">
      <path class="e-h" d="M20 56q7-8 14 0"/><path class="e-s" d="M18 41l14 5"/>
      <path class="m-n" d="M8 66q10 5 24 2"/><path class="m-h" d="M8 65q12 12 24 2z" fill="#161616"/><path class="m-s" d="M8 70q10-5 24-1"/>
    </g>
  </g>
  <g class="spark" fill="#417cf7" stroke="#161616" stroke-width="2"><path d="M14 14l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M104 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M110 70l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></g>
  <g class="dots" fill="var(--brand)"><circle cx="96" cy="14" r="4"/><circle cx="106" cy="14" r="4"/><circle cx="116" cy="14" r="4"/></g>
  </svg>`;
}

// The bridge of words: one plank drops in for each right answer, then Kin walks across.
export function bridgeScene(n) {
  const planks = Math.max(2, Math.min(10, n));
  const x0 = 46, x1 = 314, w = (x1 - x0) / planks;
  const pl = Array.from({ length: planks }, (_, i) => `<rect class="pl" x="${(x0 + i * w + 1.5).toFixed(1)}" y="96" width="${(w - 3).toFixed(1)}" height="13" rx="4" fill="${['#417cf7', '#5869c7'][i % 2]}" style="animation-delay:${(0.25 + i * 0.12).toFixed(2)}s"/>`).join('');
  const walkDelay = (0.4 + planks * 0.12).toFixed(2);
  return `<svg class="bridgeanim" viewBox="0 0 360 130" aria-hidden="true">
    <rect x="4" y="94" width="42" height="36" rx="7" fill="var(--brand)"/><rect x="314" y="94" width="42" height="36" rx="7" fill="#5869c7"/>
    ${pl}
    <g class="walker" style="--to:276px;animation-delay:${walkDelay}s">${kin('happy').replace('<svg class="kin happy" viewBox="0 0 120 120"', '<svg class="kin happy" x="2" y="38" width="62" height="62" viewBox="0 0 120 120"')}</g>
  </svg>`;
}

// Line icons.
const P = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const IC = {
  fire: P('<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z" fill="currentColor" stroke="none"/>'),
  bolt: P('<path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor" stroke="none"/>'),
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
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  star: P('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="currentColor" stroke="none"/>'),
  gear: P('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
  compass: P('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'),
  key: P('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>'),
  link: P('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  sparkle: P('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'),
};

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
