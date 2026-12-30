// Kin's head, as points with a depth, so that it can turn towards you, aim at a word and open its
// mouth, in the very drawing he has at rest. Made by src/head.py; everything is in tenths of the
// 120-unit box Kin is drawn in.
const HEAD = /*DATA*/null;
const PX = 432, PY = 525;                 // the top of the neck: the head turns and tilts about it
const HX = 369, HY = 566;                 // the hinge of the jaw, at the corner of the mouth
const EYE = { x: 281, y: 487, z: 54, r: 1 }, FAR = { x: 148, y: 470 };
const RAD = Math.PI / 180;
export const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;

// where a point of the head goes, for a pose { yaw, jaw, aim } in degrees; far: the other side of the head
function mover({ yaw = 0, jaw = 0, aim = 0 }) {
  const cy = Math.cos(yaw * RAD), sy = Math.sin(yaw * RAD), ca = Math.cos(aim * RAD), sa = Math.sin(aim * RAD);
  return (x, y, z, low, far, out) => {
    if (far) z = -z;
    if (low && jaw) {
      const w = 1 - smooth(338, 418, x), a = jaw * w * RAD, c = Math.cos(a), s = Math.sin(a), dx = x - HX, dy = y - HY;
      x = HX + c * dx + s * dy; y = HY - s * dx + c * dy;
    }
    if (yaw) {
      const dx = x - PX, k = 1 + .00042 * (-dx * sy + z * (cy - 1));
      x = PX - 40 * sy * sy + (dx * cy + z * sy) * k; y = PY + (y - PY) * k;
    }
    if (aim) {
      // the skin of the neck gives; the rest of the head tilts in one piece
      const d = ((447 - x) * 288 + (y - 424) * -83) / 300;
      const g = Math.max(mix(.3, 1, smooth(0, 130, d)), 1 - smooth(365, 424, y));
      const a = aim * g * RAD, c = g === 1 ? ca : Math.cos(a), s = g === 1 ? sa : Math.sin(a), dx = x - PX, dy = y - PY;
      x = PX + c * dx - s * dy; y = PY + s * dx + c * dy;
    }
    out[0] = x; out[1] = y;
  };
}
const n = v => Math.round(v * 10) / 10;
const tmp = [0, 0];
function moved(ring, mv, low, far) {
  const o = new Array(ring.length / 3 * 2);
  for (let i = 0, j = 0; i < ring.length; i += 3, j += 2) { mv(ring[i], ring[i + 1], ring[i + 2], low, far, tmp); o[j] = tmp[0]; o[j + 1] = tmp[1]; }
  return o;
}
// a smooth line through the points
export function curve(p, closed) {
  const N = p.length / 2, X = i => p[(closed ? (i + N) % N : cl(i, 0, N - 1)) * 2], Y = i => p[(closed ? (i + N) % N : cl(i, 0, N - 1)) * 2 + 1];
  let d = `M${n(p[0])} ${n(p[1])}`;
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const ax = X(i), ay = Y(i), bx = X(i + 1), by = Y(i + 1);
    d += `C${n(ax + (bx - X(i - 1)) / 6)} ${n(ay + (by - Y(i - 1)) / 6)} ${n(bx - (X(i + 2) - ax) / 6)} ${n(by - (Y(i + 2) - ay) / 6)} ${n(bx)} ${n(by)}`;
  }
  return closed ? d + 'Z' : d;
}
const INK = 'color-mix(in srgb, var(--kc) 32%, #000)';
export const FILL = { shade: 'color-mix(in srgb, var(--kc) 70%, #000)', bellysh: 'color-mix(in srgb, var(--kbelly) 55%, var(--kc))', cream: 'var(--kbelly)', light: 'color-mix(in srgb, var(--kc) 55%, #fff)', yellow: 'var(--kstripe)', orange: 'var(--kband)', dark: INK, contour: INK };

// every piece, back to front: [name, layer (A behind the far eye, B in front of it), style, path from a pose]
const PIECES = [];
const add = (id, lay, css, draw) => PIECES.push({ id, lay, css, draw });
const rings = (list, low, far) => (mv) => list.map(r => curve(moved(r, mv, low, far), true)).join('');
const lines = (list, low, far) => (mv) => list.map(r => curve(moved(r, mv, low, far), false)).join('');
// the edge of the far cheek as seen from here, closed under the near side
const edge = (rows, low) => (mv, p) => {
  const o = [], back = [], t = [0, 0];
  for (const r of rows) {
    let bx = 1e9, by = 0;
    for (let i = 0; i < r.length; i += 3) { mv(r[i], r[i + 1], r[i + 2], low, 1, t); if (t[0] < bx) { bx = t[0]; by = t[1]; } }
    o.push(bx, by);
    mv(mix(r[0], 418, .55), r[r.length - 2], 0, low, 0, t); back.unshift(t[0], t[1]);
  }
  return curve(o, false) + back.reduce((d, v, i) => d + (i % 2 ? ' ' : 'L') + n(i % 2 ? back[i] : v), '') + 'Z';
};
const both = (a, b) => (mv, p) => a(mv, p) + b(mv, p);
function build() {
  if (PIECES.length || !HEAD) return PIECES;
  const S = `fill:none;stroke:${INK};stroke-linejoin:round;stroke-linecap:round;`;
  add('crest', 'A', `fill:color-mix(in srgb, var(--kbelly) 50%, var(--kc));stroke:color-mix(in srgb, var(--kc) 45%, #000);stroke-width:4.5;stroke-linejoin:round`, rings(HEAD.crest, 1, 0));
  add('neck', 'A', S + 'stroke-width:17', both(lines(HEAD.Uneck, 0, 0), lines(HEAD.Jneck, 1, 0)));
  add('gapeF', 'A', 'fill:#4a0f1d', mv => { const u = farLip(mv, 0), l = farLip(mv, 1); return u.length > 3 && l.length > 3 ? curveJoin(u, l) : ''; });
  add('silF', 'A', S, both(edge(HEAD.farU, 0), edge(HEAD.farJ, 1)));
  add('silN', 'A', S, both(lines(HEAD.Usil, 0, 0), lines(HEAD.Jsil, 1, 0)));
  add('skinF', 'A', 'fill:color-mix(in srgb, var(--kc) 84%, #000)', both(edge(HEAD.farU, 0), edge(HEAD.farJ, 1)));
  // the far half of the mouth, as far as it can be seen round the snout
  add('lipF', 'A', S + 'stroke-width:11', mv => { const o = farLip(mv, 0); return o.length > 3 ? curve(o, false) : ''; });
  add('gape', 'B', 'fill:#5c1424', (mv, p) => {
    // open in front: the edge bows in towards the throat
    const u = moved(HEAD.lip, mv, 0, 0), l = moved(HEAD.lip, mv, 1, 0), r = [];
    for (let i = l.length - 2; i >= 0; i -= 2) r.push(l[i], l[i + 1]);
    const k = Math.abs(p.yaw) > 8 ? 0 : .34 * smooth(2, 18, p.jaw), mx = mix((u[0] + l[0]) / 2, HX, k), my = mix((u[1] + l[1]) / 2, HY, k * .6);
    return `${curve(u, false)}L${curve(r, false).slice(1)}Q${n(mx)} ${n(my)} ${n(u[0])} ${n(u[1])}Z`;
  });
  add('tongue', 'B', 'fill:#e85d84;stroke:#a83256;stroke-width:4', (mv, p) => {
    if (p.jaw < 2) return '';
    const h = 34 * smooth(0, 16, p.jaw), up = [], lo = [], t = [0, 0];
    for (let i = 0; i <= 8; i++) { const u = i / 8, x = mix(158, 344, u), y = lipY(x); mv(x, y + 8, 0, 1, 0, t); lo.push(t[0], t[1]); mv(x, y - h * Math.sin(Math.PI * u) ** .6, 0, 1, 0, t); up.push(t[0], t[1]); }
    return curveJoin(up, lo);
  });
  for (const reg of ['J', 'U']) {
    const low = reg === 'J' ? 1 : 0;
    add('skin' + reg, 'B', 'fill:var(--kc)', rings(HEAD[reg], low, 0));
    HEAD.layers.filter(l => l[0] === reg).forEach(([, name, list], i) => add(name + reg + i, 'B', `fill:${FILL[name]}`, rings(list, low, 0)));
    add('lip' + reg, 'B', S + 'stroke-width:11', mv => curve(moved(HEAD.lip, mv, low, 0), false));
  }
  return PIECES;
}
function farLip(mv, low) {
  const p = moved(HEAD.farJ[0], mv, low, 1), o = [p[0], p[1]];
  for (let i = 2; i < p.length; i += 2) { if (p[i] > p[i - 2]) break; o.push(p[i], p[i + 1]); }
  return o;
}
function curveJoin(a, b) { const r = []; for (let i = b.length - 2; i >= 0; i -= 2) r.push(b[i], b[i + 1]); return curve(a, false) + 'L' + curve(r, false).slice(1) + 'Z'; }
function lipY(x) { const l = HEAD.lip; for (let i = 3; i < l.length; i += 3) if (x <= l[i]) return mix(l[i - 2], l[i + 1], (x - l[i - 3]) / (l[i] - l[i - 3])); return l[l.length - 2]; }

// what changes from pose to pose besides the paths
function look(id, p) {
  const a = Math.abs(p.yaw), t = smooth(0, 16, a);
  if (id === 'neck') return { o: smooth(3, 22, a) };
  if (id === 'silN') return { w: 8 + 10 * t };
  if (id === 'silF') return { w: 18, o: a > 1 ? 1 : 0 };
  if (id === 'skinF') return { o: a > 1 ? 1 : 0 };
  if (id === 'lipF') return { o: smooth(18, 34, a) };
  if (id.startsWith('contour')) return { o: 1 - t };
  if (id === 'gapeF') return { o: p.jaw > .4 && a > 8 ? 1 : 0 };
  if (id === 'gape' || id === 'tongue' || id === 'lipJ') return { o: p.jaw > .4 ? 1 : 0 };
  return null;
}
export const headReady = () => !!HEAD;
// the head at rest, once, for every Kin to share
export function headSymbol() {
  const p = { yaw: 0, jaw: 0, aim: 0 }, mv = mover(p);
  return build().map(c => { const l = look(c.id, p); return l && l.o === 0 ? '' : `<path d="${c.draw(mv, p)}" style="${c.css}${l?.w ? `;stroke-width:${l.w}` : ''}"/>`; }).join('');
}
export function eyesAt(p) {
  const mv = mover(p), o = [0, 0], a = Math.abs(p.yaw), b = smooth(4, 52, a), s = Math.sin(p.yaw * RAD);
  mv(EYE.x, EYE.y, EYE.z, 0, 0, o); const near = [o[0] / 10, o[1] / 10, 1 - .04 * s];
  mv(FAR.x, FAR.y, 0, 0, 0, o); const f0 = [o[0], o[1]];
  // it always shows a little over the ridge of the snout
  mv(130, 487, 0, 0, 0, o); const over = o[0] + 18;
  mv(EYE.x, EYE.y, EYE.z, 0, 1, o);
  o[0] = Math.min(o[0], over + 6 * b); f0[0] = Math.min(f0[0], over);
  return { near, far: [mix(Math.min(f0[0], over), o[0], b) / 10, mix(f0[1], o[1], b) / 10, mix(1, 1.66, b)] };
}
// the way out of the mouth: from deep inside, through the gap between the lips (120-unit box)
export function mouthAt(p) {
  const mv = mover(p), a = [0, 0], b = [0, 0], at = x => { mv(x, lipY(x), 0, 0, 0, a); mv(x, lipY(x), 0, 1, 0, b); return [(a[0] + b[0]) / 20, (a[1] + b[1]) / 20]; };
  return { root: at(262), gate: at(150) };
}
// draws a pose into the two groups of one Kin (paths are made once, then only moved)
export function drawHead(gA, gB, p) {
  const pieces = build();
  if (!gA._p) {
    const NS = 'http://www.w3.org/2000/svg';
    gA._p = pieces.map(c => { const e = document.createElementNS(NS, 'path'); e.setAttribute('style', c.css); (c.lay === 'A' ? gA : gB).append(e); return e; });
  }
  const mv = mover(p);
  pieces.forEach((c, i) => {
    const e = gA._p[i], l = look(c.id, p), o = l && 'o' in l ? l.o : 1;
    if (o !== e._o) { e._o = o; e.style.display = o ? '' : 'none'; e.style.opacity = o; }
    if (l?.w && l.w !== e._w) { e._w = l.w; e.style.strokeWidth = l.w; }
    if (o) e.setAttribute('d', c.draw(mv, p));
  });
}
