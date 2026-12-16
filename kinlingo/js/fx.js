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
      coin: [[988, 0, .07], [1319, .07, .22]],
      open: [[392, 0, .1], [523, .1, .1], [659, .2, .1], [784, .3, .1], [1047, .4, .3]],
    }[kind];
    const now = AC.currentTime;
    seq.forEach(([f, t, d]) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = kind === 'bad' ? 'square' : 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(.0001, now + t);
      g.gain.exponentialRampToValueAtTime(kind === 'bad' ? .08 : .22, now + t + .012);
      g.gain.exponentialRampToValueAtTime(.0001, now + t + d);
      o.connect(g).connect(AC.destination);
      o.start(now + t);
      o.stop(now + t + d + .05);
    });
  } catch { /* no audio */ }
  try {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    if (navigator.vibrate) navigator.vibrate(kind === 'bad' ? [40, 40, 40] : kind === 'tap' ? 8 : 20);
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
  const C = ['#5b3fd6', '#ffd23f', '#ffffff', '#161616', '#ff8a00', '#d93a72', '#12a07a'];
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

// Kin: a speech bubble with a face. Moods: idle, happy, sad, fire.
export function kin(cls = 'idle') {
  return `<svg class="kin ${cls}" viewBox="0 0 120 120" aria-hidden="true">
  <g class="waves" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".7">
    <path d="M92 18q8 6 0 14"/><path d="M102 12q13 12 0 26"/></g>
  <g class="bd">
    <ellipse cx="60" cy="110" rx="40" ry="6" fill="var(--line)"/>
    <path d="M22 26h70a16 16 0 0 1 16 16v36a16 16 0 0 1-16 16H54l-22 14 5-14H22A16 16 0 0 1 6 78V42a16 16 0 0 1 16-16z" fill="var(--kin)" stroke="#161616" stroke-width="4" stroke-linejoin="round"/>
    <path d="M10 44h94" stroke="var(--brand)" stroke-width="7" opacity=".9"/>
    <circle cx="30" cy="72" r="6" fill="#ffb4a8"/><circle cx="84" cy="72" r="6" fill="#ffb4a8"/>
    <g fill="#161616"><circle class="e-n" cx="40" cy="62" r="5"/><circle class="e-n" cx="74" cy="62" r="5"/></g>
    <g fill="none" stroke="#161616" stroke-width="4" stroke-linecap="round">
      <path class="e-h" d="M34 64q6-8 12 0M68 64q6-8 12 0"/>
      <path class="e-s" d="M34 60l10 4M80 60l-10 4"/>
      <path class="m-n" d="M49 76q8 7 16 0"/>
      <path class="m-h" d="M47 74q10 14 20 0z" fill="#161616"/>
      <path class="m-s" d="M49 82q8-7 16 0"/>
    </g>
  </g></svg>`;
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
  sparkle: P('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'),
};
