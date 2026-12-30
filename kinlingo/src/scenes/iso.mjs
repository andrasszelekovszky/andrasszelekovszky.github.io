// A small isometric drawing kit: every line is computed, so nothing is ever a pixel off.
// Units: x runs to the lower right, y to the lower left, z up. Light comes from the left.
export const INK = '#2a4169';
const C = Math.cos(Math.PI / 6), RX = 1.2247, RY = .7071;
let out = [], O = [0, 0], S = 1.9;
export const reset = () => { out = []; };
export const dump = () => out.join('');
export const origin = (x, y, s = 1.9) => { O = [x, y]; S = s; };
export const scale = () => S;
export const add = s => out.push(s);
const n = v => String(Math.round(v * 10) / 10).replace(/^(-?)0\./, '$1.');
export const P = (x, y, z = 0) => [O[0] + (x - y) * C * S, O[1] + ((x + y) / 2 - z) * S];
const hex = c => (c.length === 4 ? [1, 2, 3].map(i => parseInt(c[i] + c[i], 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const lite = (c, t = .3) => mix(c, '#ffffff', t), dark = (c, t = .16) => mix(c, INK, t);
/** the tone of a face from where it looks: up is lightest, left as it is, right in the shade */
const tone = (c, [x, , z]) => (z > .02 ? lite(c, .26 * z) : x > 0 ? dark(c, .17 * x) : c);
const d2 = (pts, close = true) => 'M' + pts.map(p => `${n(p[0])} ${n(p[1])}`).join('L') + (close ? 'Z' : '');
const st = (sw, stroke = INK) => (sw ? ` stroke="${stroke}" stroke-width="${sw}"` : '');
export const W = 1.8, F = 1.25; // the outline, and the finer line of details

export const path = (d, fill = 'none', sw = W, stroke = INK, more = '') => add(`<path d="${d}" fill="${fill}"${st(sw, stroke)}${more}/>`);
export const poly = (pts, fill, sw = W, stroke = INK) => path(d2(pts.map(p => P(...p))), fill, sw, stroke);
export const line = (pts, sw = F, stroke = INK, more = '') => path(d2(pts.map(p => P(...p)), false), 'none', sw, stroke, more);
/** a tube: a coloured line with an outline of its own */
export const tube = (d, col, w, e = 1.7) => { path(d, 'none', w + 2 * e); path(d, 'none', w, col); };
export const tube3 = (pts, col, w, e = 1.6) => tube(d2(pts.map(p => P(...p)), false), col, w, e);

/* ---- flat shapes on the three planes ---- */
const rr = (a0, a1, b0, b1, r) => { if (!r) return [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]; r = Math.min(r, (a1 - a0) / 2, (b1 - b0) / 2); const o = []; for (const [ca, cb, q] of [[a1 - r, b0 + r, -90], [a1 - r, b1 - r, 0], [a0 + r, b1 - r, 90], [a0 + r, b0 + r, 180]]) for (let i = 0; i <= 5; i++) { const t = (q + i * 18) * Math.PI / 180; o.push([ca + r * Math.cos(t), cb + r * Math.sin(t)]); } return o; };
const arch = (a0, a1, b0, b1, point = 0) => { const r = (a1 - a0) / 2, m = (a0 + a1) / 2, o = [[a0, b0], [a1, b0]], h = r * (1 + point); for (let i = 0; i <= 12; i++) { const t = i * Math.PI / 12; o.push([m + r * Math.cos(t), b1 - h + h * Math.sin(t) ** (point ? .8 : 1)]); } return o; };
const disc = (a, b, r, k = 1) => Array.from({ length: 28 }, (_, i) => [a + r * Math.cos(i * Math.PI / 14), b + r * k * Math.sin(i * Math.PI / 14)]);
export const X = (x, y0, y1, z0, z1, f, r = 0, sw = F) => poly(rr(y0, y1, z0, z1, r).map(([a, b]) => [x, a, b]), f, sw);
export const Y = (y, x0, x1, z0, z1, f, r = 0, sw = F) => poly(rr(x0, x1, z0, z1, r).map(([a, b]) => [a, y, b]), f, sw);
export const Z = (z, x0, x1, y0, y1, f, r = 0, sw = F) => poly(rr(x0, x1, y0, y1, r).map(([a, b]) => [a, b, z]), f, sw);
export const archX = (x, y0, y1, z0, z1, f, sw = F, pt = 0) => poly(arch(y0, y1, z0, z1, pt).map(([a, b]) => [x, a, b]), f, sw);
export const archY = (y, x0, x1, z0, z1, f, sw = F, pt = 0) => poly(arch(x0, x1, z0, z1, pt).map(([a, b]) => [a, y, b]), f, sw);
export const discX = (x, y, z, r, f, sw = F) => poly(disc(y, z, r).map(([a, b]) => [x, a, b]), f, sw);
export const discY = (y, x, z, r, f, sw = F) => poly(disc(x, z, r).map(([a, b]) => [a, y, b]), f, sw);

/* ---- solids ---- */
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((v, i) => v - b[i]), unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
/** draws the faces that look at us, each in its tone; faces are lists of points, `mid` is inside the solid */
export const hull = (faces, c, sw = W, mid) => { for (const f of faces) { let N = unit(cross(sub(f[1], f[0]), sub(f[2], f[0]))); const m = f.reduce((a, p) => a.map((v, i) => v + p[i] / f.length), [0, 0, 0]); if (N.reduce((s, v, i) => s + v * (m[i] - mid[i]), 0) < 0) N = N.map(v => -v); if (N[0] + N[1] + N[2] > 1e-6) poly(f, tone(typeof c === 'function' ? c(N) : c, N), sw); } };
const loftOf = (A, B, c, sw) => { const all = [...A, ...B], mid = all.reduce((a, p) => a.map((v, i) => v + p[i] / all.length), [0, 0, 0]); hull([...A.map((p, i) => { const j = (i + 1) % A.length; return [p, A[j], B[j], B[i]]; }), B, A], c, sw, mid); };
export const loft = loftOf;
export const box = (x, y, z, dx, dy, dz, c, sw = W) => { const k = z + dz; poly([[x, y + dy, z], [x + dx, y + dy, z], [x + dx, y + dy, k], [x, y + dy, k]], c, sw); poly([[x + dx, y, z], [x + dx, y + dy, z], [x + dx, y + dy, k], [x + dx, y, k]], dark(c, .17), sw); poly([[x, y, k], [x + dx, y, k], [x + dx, y + dy, k], [x, y + dy, k]], lite(c, .26), sw); };
export const prismX = (yz, x0, x1, c, sw = W) => loftOf(yz.map(([y, z]) => [x0, y, z]), yz.map(([y, z]) => [x1, y, z]), c, sw);
export const prismY = (xz, y0, y1, c, sw = W) => loftOf(xz.map(([x, z]) => [x, y0, z]), xz.map(([x, z]) => [x, y1, z]), c, sw);
export const prismZ = (xy, z0, z1, c, sw = W) => loftOf(xy.map(([x, y]) => [x, y, z0]), xy.map(([x, y]) => [x, y, z1]), c, sw);
/** a pyramid or a spire on a square foot */
export const spire = (x, y, z, dx, dy, h, c, sw = W) => { const t = [x + dx / 2, y + dy / 2, z + h]; if (h < dx / 2) { poly([[x, y, z], [x, y + dy, z], t], lite(c, .14), sw); poly([[x, y, z], [x + dx, y, z], t], lite(c, .02), sw); } poly([[x, y + dy, z], [x + dx, y + dy, z], t], lite(c, .06), sw); poly([[x + dx, y, z], [x + dx, y + dy, z], t], dark(c, .15), sw); };
/** a saddle roof, its ridge along x or y */
export const roofX = (x, y, z, dx, dy, h, c, o = 1, sw = W, wall) => { const m = y + dy / 2, e = z - o * h / dy * 2; if (h < dy / 2) poly([[x - o, y - o, e], [x + dx + o, y - o, e], [x + dx + o, m, z + h], [x - o, m, z + h]], dark(c, .06), sw); if (wall) poly([[x + dx, y, z], [x + dx, y + dy, z], [x + dx, m, z + h]], dark(wall, .17), sw); poly([[x - o, y + dy + o, z - o * h / dy * 2], [x + dx + o, y + dy + o, z - o * h / dy * 2], [x + dx + o, m, z + h], [x - o, m, z + h]], lite(c, .08), sw); };
export const roofY = (x, y, z, dx, dy, h, c, o = 1, sw = W, wall) => { const m = x + dx / 2, e = z - o * h / dx * 2; if (h < dx / 2) poly([[x - o, y - o, e], [x - o, y + dy + o, e], [m, y + dy + o, z + h], [m, y - o, z + h]], lite(c, .06), sw); if (wall) poly([[x, y + dy, z], [x + dx, y + dy, z], [m, y + dy, z + h]], wall, sw); poly([[x + dx + o, y - o, z - o * h / dx * 2], [x + dx + o, y + dy + o, z - o * h / dx * 2], [m, y + dy + o, z + h], [m, y - o, z + h]], dark(c, .12), sw); };
/** a hipped roof: four slopes meeting in a ridge along x */
export const hip = (x, y, z, dx, dy, h, c, k = .5, sw = W) => { const i = dy * k, a = [x + i, y + dy / 2, z + h], b = [x + dx - i, y + dy / 2, z + h]; if (h < i) poly([[x, y, z], [x, y + dy, z], a], lite(c, .14), sw); if (h < dy / 2) poly([[x, y, z], [x + dx, y, z], b, a], lite(c, .02), sw); poly([[x, y + dy, z], [x + dx, y + dy, z], b, a], lite(c, .08), sw); poly([[x + dx, y, z], [x + dx, y + dy, z], b], dark(c, .15), sw); };
export const hipY = (x, y, z, dx, dy, h, c, k = .5, sw = W) => { const i = dx * k, a = [x + dx / 2, y + i, z + h], b = [x + dx / 2, y + dy - i, z + h]; if (h < i) poly([[x, y, z], [x + dx, y, z], a], lite(c, .02), sw); if (h < dx / 2) poly([[x, y, z], [x, y + dy, z], b, a], lite(c, .14), sw); poly([[x + dx, y, z], [x + dx, y + dy, z], b, a], dark(c, .13), sw); poly([[x, y + dy, z], [x + dx, y + dy, z], b], lite(c, .08), sw); };

/* ---- round things ---- */
const el = (cx, cy, rx, ry, f, sw = W, stroke) => add(`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}"${st(sw, stroke)}/>`);
export const ell = (x, y, z, r, f, sw = W) => { const [a, b] = P(x, y, z); el(a, b, r * RX * S, r * RY * S, f, sw); };
const SHADE = `${INK}`;
/** a cylinder, or a cone cut short when r1 differs */
export const cyl = (x, y, z, r, h, c, { r1 = r, top = lite(c, .26), sw = W, cap = true } = {}) => {
  const [a, b] = P(x, y, z), t = P(x, y, z + h)[1], X0 = r * RX * S, Y0 = r * RY * S, X1 = r1 * RX * S, Y1 = r1 * RY * S, k = .3, q = Math.sqrt(1 - k * k);
  const d = `M${n(a - X0)} ${n(b)}A${n(X0)} ${n(Y0)} 0 0 0 ${n(a + X0)} ${n(b)}L${n(a + X1)} ${n(t)}` + (X1 > .2 ? `A${n(X1)} ${n(Y1)} 0 0 1 ${n(a - X1)} ${n(t)}Z` : 'Z');
  path(d, c, 0); path(`M${n(a + X0 * k)} ${n(b + Y0 * q)}A${n(X0)} ${n(Y0)} 0 0 0 ${n(a + X0)} ${n(b)}L${n(a + X1)} ${n(t)}` + (X1 > .2 ? `A${n(X1)} ${n(Y1)} 0 0 1 ${n(a + X1 * k)} ${n(t + Y1 * q)}Z` : 'Z'), SHADE, 0, INK, ' opacity=".15"');
  path(d, 'none', sw); if (cap && X1 > .2) el(a, t, X1, Y1, top, sw);
};
export const cone = (x, y, z, r, h, c, sw = W) => cyl(x, y, z, r, h, c, { r1: 0, sw, cap: false });
export const dome = (x, y, z, r, h, c, sw = W) => { const [a, b] = P(x, y, z), A = r * RX * S, B = r * RY * S, H = h * S; path(`M${n(a - A)} ${n(b)}A${n(A)} ${n(B)} 0 0 0 ${n(a + A)} ${n(b)}A${n(A)} ${n(H)} 0 0 0 ${n(a - A)} ${n(b)}Z`, c, 0); path(`M${n(a + A * .3)} ${n(b + B * .954)}A${n(A)} ${n(B)} 0 0 0 ${n(a + A)} ${n(b)}A${n(A)} ${n(H)} 0 0 0 ${n(a)} ${n(b - H)}Q${n(a + A * .62)} ${n(b - H * .5)} ${n(a + A * .3)} ${n(b + B * .954)}Z`, SHADE, 0, INK, ' opacity=".15"'); path(`M${n(a - A)} ${n(b)}A${n(A)} ${n(B)} 0 0 0 ${n(a + A)} ${n(b)}A${n(A)} ${n(H)} 0 0 0 ${n(a - A)} ${n(b)}Z`, 'none', sw); };
export const onion = (x, y, z, r, h, c, sw = W) => { const [a, b] = P(x, y, z), A = r * RX * S, B = r * RY * S, H = h * S, d = `M${n(a - A * .72)} ${n(b)}A${n(A * .72)} ${n(B * .72)} 0 0 0 ${n(a + A * .72)} ${n(b)}C${n(a + A * 1.5)} ${n(b - H * .38)} ${n(a + A * .5)} ${n(b - H * .6)} ${n(a)} ${n(b - H)}C${n(a - A * .5)} ${n(b - H * .6)} ${n(a - A * 1.5)} ${n(b - H * .38)} ${n(a - A * .72)} ${n(b)}Z`; path(d, c, 0); path(`M${n(a + A * .2)} ${n(b + B * .7)}A${n(A * .72)} ${n(B * .72)} 0 0 0 ${n(a + A * .72)} ${n(b)}C${n(a + A * 1.5)} ${n(b - H * .38)} ${n(a + A * .5)} ${n(b - H * .6)} ${n(a)} ${n(b - H)}C${n(a + A * .5)} ${n(b - H * .5)} ${n(a + A * .5)} ${n(b - H * .2)} ${n(a + A * .2)} ${n(b + B * .7)}Z`, SHADE, 0, INK, ' opacity=".15"'); path(d, 'none', sw); };
export const ball = (x, y, z, r, c, sw = W) => { const [a, b] = P(x, y, z); add(`<circle cx="${n(a)}" cy="${n(b)}" r="${n(r * S)}" fill="${c}"${st(sw)}/>`); };
export const pin = (x, y, z, h, sw = 2.2) => line([[x, y, z], [x, y, z + h]], sw);

/** a strip of water or street from edge to edge of the slab, with the slab's own edge drawn again over it */
export const strip = (y0, y1, c, w = 100) => { poly([[0, y0, 0], [w, y0, 0], [w, y1, 0], [0, y1, 0]], c, 0); line([[0, y0, 0], [0, y1, 0]], W); line([[w, y0, 0], [w, y1, 0]], W); };
/** the slab a scene stands on: rounded corners, a coloured rim, a soft shadow */
export const slab = (w, floor, rim, h = 7, r = 9) => {
  const c = rr(0, w, 0, w, r), top = c.map(([x, y]) => P(x, y, 0)), low = c.map(([x, y]) => P(x, y, -h));
  const L = top.reduce((m, p, i) => (p[0] < top[m][0] ? i : m), 0), R = top.reduce((m, p, i) => (p[0] > top[m][0] ? i : m), 0);
  path(d2(c.map(([x, y]) => P(x, y, -h - 5))), '#e3eaf5', 0);
  const ring = []; for (let i = R; ; i = (i + 1) % top.length) { ring.push(i); if (i === L) break; }
  const side = a => [...a.map(i => top[i]), ...a.slice().reverse().map(i => low[i])], half = Math.floor(ring.length / 2);
  path(d2(side(ring)), rim, 0); path(d2(side(ring.slice(0, half + 1))), dark(rim, .16), 0); path(d2(side(ring)), 'none'); path(d2(top), floor);
};

/* ---- drawn flat, standing at a point of the scene ---- */
export const at = (x, y, z, svg, flip = false, k = 1) => { const [a, b] = P(x, y, z); k = Math.round(k * S / 1.8 * 1000) / 1000; add(`<g transform="translate(${n(a)} ${n(b)})${flip || k !== 1 ? ` scale(${flip ? -k : k} ${k})` : ''}">`); svg(); add('</g>'); };

/** a shape drawn from the side (u along x, v up; commands M L C Q Z only) laid on the plane y */
export const flatY = (d, x, y, fill, sw = W, stroke = INK, more = '') => { const t = d.match(/[MLCQZ]|-?\d*\.?\d+/g); let o = '', q = []; for (const k of t) { if (/[A-Z]/.test(k)) { o += k; q = []; } else { q.push(+k); if (q.length === 2) { const [a, b] = P(x + q[0], y, q[1]); o += `${n(a)} ${n(b)} `; q = []; } } } path(o.replace(/ (?=[A-Z]|$)/g, ''), fill, sw, stroke, more); };
