// Kin gets from one block to the next by his tongue. How he does it tells how the round went:
//   fast    a flawless round or a long streak: one shot, and he is slung across
//   steady  a good round: he swings over and teeters on the edge
//   slow    many mistakes: the first shot falls short, then he hauls himself over, tug by tug
//   miss    the next block stays shut: the tongue falls short and he stays where he is
export function leapMode(res, passed = true) {
  if (!passed) return 'miss';
  const n = res.n || res.ok || 0, wrong = Math.max(0, n - res.ok), acc = n ? res.ok / n : 1;
  if (!wrong || (res.best >= 6 && acc >= .85)) return 'fast';
  return acc < .7 ? 'slow' : 'steady';
}
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const E = {
  out: t => 1 - (1 - t) ** 3, in: t => t * t * t, io: t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), lin: t => t,
  back: t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
};
const ZERO = { nf: 0, nf2: 0, nh: 0, nh2: 0, ff: 0, fh: 0, tail: 0 };
const FLY = { nf: 42, nf2: -26, ff: 34, nh: -32, nh2: -44, fh: -34, tail: -34 };
const HANG = { nf: 18, nf2: 12, ff: -8, nh: 8, nh2: 16, fh: -12, tail: 16 };
const CROUCH = { nf: 12, nf2: -18, ff: 10, nh: 12, nh2: -16, fh: 8, tail: -8 };
const FX = 62 / 120, FY = 92.6 / 120;            // the ground between his feet, in his own box
const NS = 'http://www.w3.org/2000/svg';
const node = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); return e; };

// host: a positioned box; k: his svg inside it; from, to: where his feet stand; hook: where the tongue
// sticks (all in px of the host); pose(k, p) draws him; mouth(k) gives the way out of his mouth on the page.
export async function leap(host, k, { size, from, to, hook, mode = 'steady', tugs = 3, short = false, pose, mouth, sound = () => {}, onLand, still }) {
  const dir = to.x >= from.x ? 1 : -1;
  const S = { x: from.x, y: from.y, rot: 0, sx: 1, sy: 1, yaw: 0, jaw: 0, aim: 0, ...ZERO };
  k.setAttribute('data-free', '');
  Object.assign(k.style, { position: 'absolute', left: 0, top: 0, width: `${size}px`, height: `${size}px`, margin: 0, transformOrigin: `${FX * 100}% ${FY * 100}%`, willChange: 'transform' });
  const apply = () => {
    k.style.transform = `translate(${(S.x - FX * size).toFixed(2)}px, ${(S.y - FY * size).toFixed(2)}px) scaleX(${-dir}) rotate(${S.rot.toFixed(2)}deg) scale(${S.sx.toFixed(3)}, ${S.sy.toFixed(3)})`;
    pose(k, S);
  };
  const end = at => { Object.assign(S, { rot: 0, sx: 1, sy: 1, yaw: 0, jaw: 0, aim: 0 }, ZERO, at); apply(); };
  if (still) { end(mode === 'miss' ? from : to); onLand?.(); return; }
  const fx = node('svg', { class: 'leapfx', 'aria-hidden': 'true' });
  const tg = node('path', { fill: '#e85d84', stroke: '#b83a60', 'stroke-width': 1, 'stroke-linejoin': 'round' }), sh = node('path', { fill: 'none', stroke: 'rgba(255,255,255,.4)', 'stroke-linecap': 'round' });
  fx.append(tg, sh); host.append(fx);

  /* time */
  const alive = () => host.isConnected && k.isConnected;
  const tick = (ms, f) => new Promise((ok, no) => {
    const t0 = performance.now();
    const step = now => { if (!alive()) return no(new Error('gone')); const u = Math.min(1, Math.max(0, (now - t0) / ms)); f(u); u < 1 ? requestAnimationFrame(step) : ok(); };
    requestAnimationFrame(step);
  });
  const go = (ms, goal, { ease = E.out, each } = {}) => {
    const a = {}; for (const n in goal) a[n] = S[n];
    return tick(ms, u => { const e = ease(u); for (const n in goal) S[n] = mix(a[n], goal[n], e); each?.(u); apply(); lick(); });
  };
  const wait = ms => tick(ms, () => lick());

  /* the tongue */
  let tip = null, sag = 0;                         // where its end is now, or null when it is in his mouth
  const W = Math.max(3, size / 24);
  const here = () => { const r = host.getBoundingClientRect(), m = mouth(k); return m ? { A: { x: m.root.x - r.left, y: m.root.y - r.top }, G: { x: m.gate.x - r.left, y: m.gate.y - r.top } } : { A: { x: S.x, y: S.y - size * .4 }, G: { x: S.x, y: S.y - size * .4 } }; };
  function lick() {
    if (!tip) { tg.setAttribute('d', ''); sh.setAttribute('d', ''); return; }
    const { A, G } = here(), far = Math.hypot(tip.x - G.x, tip.y - G.y), gl = Math.hypot(G.x - A.x, G.y - A.y) || 1;
    const vx = (G.x - A.x) / gl, vy = (G.y - A.y) / gl;
    const Cx = G.x + vx * far * .3, Cy = G.y + vy * far * .3 + sag * far, on = u => { const w = 1 - u; return [w * w * A.x + 2 * w * u * Cx + u * u * tip.x, w * w * A.y + 2 * w * u * Cy + u * u * tip.y]; };
    const L = [], R = [], N = 18, thin = clamp(1.1 - far / 900, .7, 1.1);
    for (let i = 0; i <= N; i++) {
      const s = i / N * clamp(1 - W * .7 / Math.max(far, 1), .5, 1), [x, y] = on(s), [px, py] = on(Math.max(0, s - .02)), [qx, qy] = on(Math.min(1, s + .02)), l = Math.hypot(qx - px, qy - py) || 1;
      const w = W * thin * (.5 - .2 * s) * Math.min(1, .12 + Math.sqrt(s * Math.max(1, far / 60)) * 1.6), nx = -(qy - py) / l, ny = (qx - px) / l;
      L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]);
    }
    const f = q => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`, rb = W * .82, l = L[N], r = R[N];
    tg.setAttribute('d', `M${L.map(f).join('L')}A${rb.toFixed(1)} ${rb.toFixed(1)} 0 1 1 ${f(r)}L${R.slice(0, N).reverse().map(f).join('L')}Z`);
    sh.setAttribute('d', `M${L.slice(3, 16).map((q, i) => f([q[0] * .7 + R[i + 3][0] * .3, q[1] * .7 + R[i + 3][1] * .3])).join('L')}`);
    sh.setAttribute('stroke-width', (W * .16).toFixed(1));
  }
  const shoot = (ms, at, ease = E.out) => tick(ms, u => { const { A } = here(), e = ease(u); tip = { x: mix(A.x, at.x, e), y: mix(A.y, at.y, e) }; lick(); });
  const reel = (ms, ease = E.in) => { const b = { ...tip }; return tick(ms, u => { const { A } = here(), e = ease(u); tip = u < 1 ? { x: mix(b.x, A.x, e), y: mix(b.y, A.y, e) } : null; lick(); }); };
  const aimAt = p => { const { G } = here(); return clamp(Math.atan2(G.y - p.y, Math.abs(p.x - G.x) + 1) * 180 / Math.PI * .72 + S.aim * .4, -9, 26); };

  /* what flies about */
  const puff = (x, y, n = 5, big = 1) => {
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, c = node('circle', { cx: x + side * (6 + i * 3), cy: y - 2, r: (3 + Math.random() * 3) * big, fill: 'var(--dust, #d9cdbb)' }); fx.append(c);
      c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
      c.animate([{ transform: 'none', opacity: .95 }, { transform: `translate(${side * (12 + Math.random() * 16) * big}px, ${-4 - Math.random() * 10}px) scale(1.7)`, opacity: 0 }], { duration: 420 + Math.random() * 160, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }).finished.then(() => c.remove(), () => {});
    }
  };
  const star = p => {
    const g = node('g', { stroke: '#ffc531', 'stroke-width': 3, 'stroke-linecap': 'round', transform: `translate(${p.x} ${p.y})` });
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.append(node('path', { d: `M${Math.cos(a) * 8} ${Math.sin(a) * 8}L${Math.cos(a) * 15} ${Math.sin(a) * 15}` })); }
    fx.append(g); g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished.then(() => g.remove(), () => {});
  };
  const streaks = () => {
    // behind him, along the way he flies
    const L = Math.hypot(to.x - from.x, to.y - from.y) || 1, dx = (to.x - from.x) / L, dy = (to.y - from.y) / L, cx = S.x - dx * size * .42, cy = S.y - size * .38 - dy * size * .42;
    for (let i = 0; i < 4; i++) {
      const o = (i - 1.5) * size * .13, n = 26 + (i % 2) * 22, x = cx - dy * o, y = cy + dx * o, l = node('path', { d: `M${x} ${y}l${-dx * n} ${-dy * n}`, stroke: 'var(--kc)', 'stroke-width': 3.2, 'stroke-linecap': 'round', opacity: .75 }); fx.append(l);
      l.animate([{ opacity: .8 }, { opacity: 0, transform: `translate(${-dx * 26}px, ${-dy * 26}px)` }], { duration: 300, fill: 'forwards' }).finished.then(() => l.remove(), () => {});
    }
  };
  const sweat = () => {
    const x = S.x + dir * size * .2, y = S.y - size * .64, d = node('path', { d: 'M0 -6C3 -1 4.4 1 4.4 3.4A4.4 4.4 0 0 1 -4.4 3.4C-4.4 1 -3 -1 0 -6Z', fill: '#59b7f2', stroke: '#1f78b8', 'stroke-width': 1 }), g = node('g', { transform: `translate(${x} ${y})` });
    g.append(d); fx.append(g);
    d.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: `translate(${-dir * 9}px, -9px)`, opacity: 1, offset: .35 }, { transform: `translate(${-dir * 22}px, 22px)`, opacity: 0 }], { duration: 720, easing: 'cubic-bezier(.3,.2,.6,1)', fill: 'forwards' }).finished.then(() => g.remove(), () => {});
  };
  const paddle = (t, a = 1) => { const s = Math.sin(t), c = Math.cos(t); Object.assign(S, { nf: 20 + 22 * s * a, nf2: -8 + 12 * c * a, ff: 6 - 22 * s * a, nh: -4 - 20 * s * a, nh2: 4 - 14 * c * a, fh: -4 + 20 * s * a, tail: 6 + 12 * c * a }); };
  const lookAtYou = async (hold = 520, more = {}) => { await go(230, { yaw: 60, aim: 0, jaw: 0, ...more }, { ease: E.io }); await wait(hold); await go(260, { yaw: 0 }, { ease: E.io }); };

  try {
    apply();
    if (mode === 'fast') {
      await go(190, { sx: 1.1, sy: .82, aim: aimAt(hook), ...CROUCH });
      await go(80, { jaw: 25 });
      sound('zip'); await shoot(90, hook); star(hook);
      await go(110, { x: S.x - dir * 9, sx: .9, sy: 1.02, rot: 5 });                                    // drawn back like a sling
      streaks();
      const a = { x: S.x, y: S.y }, up = Math.max(26, Math.abs(to.x - a.x) * .22);
      Object.assign(S, FLY);
      let s2 = false;
      await tick(300, u => {
        const e = u * u * (2.2 - 1.2 * u), w = 1 - e, cx = (a.x + to.x) / 2, cy = Math.min(a.y, to.y) - up;
        const x = w * w * a.x + 2 * w * e * cx + e * e * to.x, y = w * w * a.y + 2 * w * e * cy + e * e * to.y;
        S.rot = mix(S.rot, clamp(Math.atan2(S.y - y, Math.abs(x - S.x) + .5) * 40, -26, 34), .5); S.x = x; S.y = y; S.sx = mix(1.24, 1.02, u); S.sy = mix(.84, .98, u);
        S.jaw = u > .7 ? mix(25, 0, (u - .7) / .3) : 25;
        const { A } = here(); tip = u > .72 ? null : { x: mix(hook.x, A.x, E.in(u)), y: mix(hook.y, A.y, E.in(u)) };
        if (!s2 && u > .4) { s2 = true; streaks(); }
        apply(); lick();
      });
      sound('land'); puff(to.x, to.y, 8, 1.15); onLand?.();
      await go(80, { x: to.x, y: to.y, rot: 0, sx: 1.2, sy: .72, aim: -5, ...CROUCH });
      await go(120, { sx: .93, sy: 1.11, aim: 8 }); await go(150, { sx: 1, sy: 1, aim: 0, ...ZERO });
      await lookAtYou(650);
    } else if (mode === 'steady') {
      await go(280, { aim: aimAt(hook) }, { ease: E.io }); await wait(120);
      await go(110, { jaw: 23 }); sound('zip'); await shoot(170, hook); star(hook);
      await go(170, { x: from.x - dir * 6, rot: 5, sy: .95 }); await go(130, { x: from.x, rot: 0, sy: 1 });      // will it hold? it holds
      const a = { x: S.x, y: S.y }, dip = Math.min(30, Math.abs(to.x - a.x) * .16 + 8);
      await tick(820, u => {
        const e = E.io(u) * .55 + u * .45;
        S.x = mix(a.x, to.x, e); S.y = mix(a.y, to.y, e) + Math.sin(Math.PI * e) * dip - Math.sin(Math.PI * Math.min(1, u * 3)) * 9;
        S.rot = 15 * Math.cos(Math.PI * e) * (u < .12 ? u / .12 : 1); paddle(u * 13); S.aim = aimAt(hook); S.jaw = u > .8 ? mix(23, 4, (u - .8) / .2) : 23;
        const { A } = here(); tip = u > .86 ? null : { x: hook.x, y: hook.y }; apply(); lick(); void A;
      });
      sound('land'); puff(to.x, to.y, 5); onLand?.();
      await go(110, { x: to.x, y: to.y, sy: .86, sx: 1.08, rot: -13, jaw: 0, aim: 12, ...HANG });
      await go(210, { sy: 1, sx: 1, rot: 11, aim: -6, nf: 26, nf2: -20, ff: 20, tail: 24 }, { ease: E.io });
      await go(180, { rot: -6, aim: 5, nf: 6, nf2: 0, ff: 4, tail: -14 }, { ease: E.io }); await go(170, { rot: 0, aim: 0, ...ZERO }, { ease: E.io });
      await lookAtYou(480);
    } else {
      if (!short || mode === 'miss') {
        // the first shot runs out of tongue half way, hangs there, and comes home in shame
        await go(320, { aim: aimAt(hook) }, { ease: E.io }); await wait(100);
        await go(160, { jaw: 22, x: from.x - dir * 4, rot: 4 }); sound('zip');
        const { G } = here(), half = { x: mix(G.x, hook.x, .62), y: mix(G.y, hook.y, .62) };
        await shoot(210, half);
        const drop = { x: mix(G.x, hook.x, .4), y: from.y + (mode === 'miss' ? 12 : 8) }, b = { ...tip };
        await tick(430, u => { const e = E.in(u); tip = { x: mix(b.x, drop.x, e), y: mix(b.y, drop.y, e) }; sag = .32 * u; lick(); });
        await wait(180); sound('slurp'); sweat();
        await go(330, { yaw: 24, aim: 0 }, { ease: E.io });
        await reel(460, E.io); sag = 0; await go(120, { jaw: 7 }); await go(120, { jaw: 0, x: from.x, rot: 0 });
        if (mode === 'miss') {
          await go(320, { yaw: 60, aim: -8, sy: .95 }, { ease: E.io }); await wait(900); sweat(); await go(420, { yaw: 0, aim: -5, sy: 1 }, { ease: E.io });
          fx.remove(); return;
        }
        await lookAtYou(330, { aim: -4 });
      }
      await go(300, { aim: aimAt(hook), sy: .92, sx: 1.05 }, { ease: E.io }); await go(130, { jaw: 24 }); sound('zip'); await shoot(230, hook); star(hook);
      await go(120, { sy: 1, sx: 1 });
      const a = { x: S.x, y: S.y }, n = clamp(tugs, 3, 6), dip = Math.min(34, Math.abs(to.x - from.x) * .16 + 10), edge = .84;
      const spot = u => ({ x: mix(a.x, to.x, u), y: mix(a.y, to.y, u) + Math.sin(Math.PI * Math.min(1, u * .93 + .02)) * dip });
      for (let i = 1; i <= n; i++) {
        const p = spot(edge * i / n), q = spot(edge * (i / n - .035)), ph = i * 2.1; sound('heave');
        if (i % 2) sweat();
        await go(330, { ...p, rot: 15, sx: 1.09, sy: .93, yaw: i % 2 ? 8 : 0 }, { ease: E.out, each: u => { paddle(ph + u * 3.2, .8); S.aim = aimAt(hook); } });
        await go(170, { ...q, rot: 7, sx: .97, sy: 1.03 }, { ease: E.io, each: u => paddle(ph + 3.2 + u, .7) });
      }
      // he gets his hands on the edge, hoists himself up and falls on his belly
      await go(150, { rot: 25, nf: 52, nf2: -22, ff: 40, nh: -8, nh2: 10, fh: 6, tail: 18, jaw: 14 }); await reel(120);
      await go(460, { x: mix(S.x, to.x, .7), y: to.y - 5, rot: 18, jaw: 5, nh: 22, nh2: -26 }, { ease: E.io });
      await go(170, { x: to.x, y: to.y, rot: 0, aim: -8 }, { ease: E.in }); sound('land'); puff(to.x, to.y, 7); onLand?.();
      await go(110, { sx: 1.18, sy: .7, ...CROUCH, nf: 26, nh: -14 }); sweat();
      await tick(820, u => { const s = Math.sin(u * Math.PI * 7); S.jaw = 9 + 5 * s; S.sy = .78 + .035 * s; S.sx = 1.12 - .02 * s; S.aim = -7; apply(); });
      await go(320, { sx: 1, sy: 1, jaw: 0, aim: 0, ...ZERO }, { ease: E.back });
      await lookAtYou(520);
    }
    end({ x: to.x, y: to.y }); fx.remove();
  } catch (e) { fx.remove(); if (e.message !== 'gone') throw e; }
}
