// Kin's body, cut into a torso, four legs and a tail that can each move: he can crouch, fly, paddle,
// dangle and land. Made by src/body.py from the same drawing he wears at rest; tenths of the 120-unit box.
import { curve, FILL, smooth, mix } from './kinhead.js';
const BODY = /*DATA*/null;
const RAD = Math.PI / 180;
// shoulder or hip, elbow or knee, hand
const LIMB = {
  NF: [[486, 652], [580, 712], [466, 887]], NH: [[892, 702], [763, 692], [774, 887]],
  FF: [[420, 732], [380, 773], [346, 833]], FH: [[688, 779], [685, 819], [668, 853]],
};
const TAIL = [985, 745];
export const REST = { nf: 0, nf2: 0, nh: 0, nh2: 0, ff: 0, fh: 0, tail: 0, curl: 0 };
function turn(x, y, [cx, cy], a, o) { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy; o[0] = cx + c * dx - s * dy; o[1] = cy + s * dx + c * dy; }
const along = (x, y, a, b) => ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
// angles in degrees, + swings a hand or the tail forward (towards his nose, which looks left)
function mover(part, p) {
  if (part === 'TL') {
    const a = p.tail * RAD, c = p.curl * RAD;
    return (x, y, o) => {
      // from the root down: the tail bends little by little; curl opens or closes the coil
      o[0] = x; o[1] = y;
      if (c) { const w = smooth(860, 1010, y) * smooth(1080, 930, x); if (w) turn(x, y, [1010, 960], c * w, o); }
      if (a) { const w = smooth(700, 990, o[1] + (o[0] > 1040 ? 0 : 0)); turn(o[0], o[1], TAIL, a * w, o); }
    };
  }
  const l = LIMB[part];
  if (!l) return (x, y, o) => { o[0] = x; o[1] = y; };
  const [J, M, F] = l, k = part.toLowerCase(), a = p[k] * RAD, b = (p[k + '2'] || 0) * RAD, far = part[0] === 'F';
  return (x, y, o) => {
    o[0] = x; o[1] = y;
    if (b) { const w = smooth(-.1, .35, along(x, y, M, F)); if (w) turn(x, y, M, b * w, o); }
    if (a) { const w = far ? smooth(-.3, .5, along(x, y, J, F)) : smooth(-.15, .5, along(x, y, J, M)); if (w) turn(o[0], o[1], J, a * w, o); }
  };
}
const INK = FILL.dark, ORDER = ['FF', 'FH', 'T', 'TL', 'NH', 'NF'];
const COLOR = { ...FILL, bars: 'var(--kbar)' };
let P = null;
function pieces() {
  if (P || !BODY) return P || [];
  P = ORDER.map(k => ({ k, css: `fill:none;stroke:${INK};stroke-width:8;stroke-linejoin:round`, r: BODY[k].skin }));
  for (const k of ORDER) {
    P.push({ k, css: 'fill:var(--kc)', r: BODY[k].skin });
    for (const [name, r] of BODY[k].layers) P.push({ k, css: `fill:${COLOR[name]}`, r });
  }
  return P;
}
const tmp = [0, 0];
const draw = (c, mv) => c.r.map(r => { const o = new Array(r.length); for (let i = 0; i < r.length; i += 2) { mv(r[i], r[i + 1], tmp); o[i] = tmp[0]; o[i + 1] = tmp[1]; } return curve(o, true); }).join('');
export function bodySymbol() { const p = REST; return pieces().map(c => `<path d="${draw(c, mover(c.k, p))}" style="${c.css}"/>`).join(''); }
const KEYS = { NF: ['nf', 'nf2'], NH: ['nh', 'nh2'], FF: ['ff'], FH: ['fh'], TL: ['tail', 'curl'], T: [] };
export function drawBody(g, pose) {
  const p = { ...REST, ...pose }, ps = pieces();
  if (!g._p) g._p = ps.map(c => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('style', c.css); g.append(e); return e; });
  const mv = {}, key = {};
  for (const k of ORDER) { key[k] = KEYS[k].map(n => p[n].toFixed(1)).join('|'); mv[k] = mover(k, p); }
  g._k ||= {};
  ps.forEach((c, i) => { if (g._k[c.k] !== key[c.k] || !g._p[i]._d) { g._p[i].setAttribute('d', draw(c, mv[c.k])); g._p[i]._d = 1; } });
  g._k = key;
}
