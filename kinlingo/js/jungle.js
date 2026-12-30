// The jungle on the grammar tree: tropical leaves, flowers, fruit, birds and butterflies, drawn here as
// shapes and shared as symbols. Leaves grow upwards from (0,0); fruit hangs down from it; birds stand on it.
const r1 = v => Math.round(v * 10) / 10;
const P = (...a) => a.map(r1).join(' ');
const path = (d, fill, stroke = '', w = 0, extra = '') => `<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''} ${extra}/>`;
const spline = (p, closed) => {
  const n = p.length, g = i => (closed ? p[(i + n) % n] : p[Math.min(n - 1, Math.max(0, i))]); let d = `M${P(...p[0])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; d += `C${P(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1])}`; }
  return d;
};
// lit half, shaded half, glint and ink; the colours come from the plant that wears the leaf
const A = 'var(--a)', B = 'var(--b)', H = 'var(--h)', K = 'var(--k)';
export const GREEN = {
  deep: ['#2f9e4b', '#1c6f3a', '#7ed888', '#0e3a20'], emerald: ['#22b06b', '#10784d', '#86e8b0', '#083c29'], lime: ['#93d44b', '#58a331', '#d2f392', '#275419'],
  teal: ['#1ea596', '#0d6c66', '#7fe0d0', '#073836'], olive: ['#6fa83a', '#456f26', '#b6dc7c', '#223d14'], cordy: ['#d13f7c', '#8d2058', '#ff9cc0', '#470e2c'], croton: ['#f2b32e', '#d3541f', '#ffe48a', '#57200c'],
};
export const wearing = p => { const [a, b, h, k] = GREEN[p] || GREEN.deep; return `--a:${a};--b:${b};--h:${h};--k:${k}`; };

/* ---- leaves (100 high) ---- */
const halfLeaf = (w, bend, n = 12) => { const R = [], L = [], M = []; for (let i = 0; i <= n; i++) { const u = i / n, x = bend * Math.sin(u * Math.PI / 2) * u, y = -100 * u, q = w(u); M.push([x, y]); R.push([x + q, y + q * .06]); L.push([x - q, y + q * .06]); } return { R, L, M }; };
const plain = (w, bend, veins, extra = '') => {
  const { R, L, M } = halfLeaf(w, bend), l = spline(L), rr = spline([...R].reverse()).replace('M', 'L'), m = spline(M);
  let v = ''; for (const u of veins) { const x = bend * Math.sin(u * Math.PI / 2) * u, y = -100 * u, q = w(Math.min(1, u + .1)) * .78; v += `M${P(x - q, y - 11)}Q${P(x - q * .4, y - 2, x, y)}Q${P(x + q * .4, y - 2, x + q, y - 11)}`; }
  return path(l + rr + 'Z', A, K, 3.4) + path(m + rr.replace(/^L/, 'L') + 'Z', B) + path(v, 'none', K, 1.3, 'opacity=".5"') + path(spline(L.slice(3, 9).map(([x, y], i) => [x * .66 + M[i + 3][0] * .34, y])), 'none', H, 2.2) + path(m, 'none', K, 1.9) + extra;
};
const monstera = () => {
  const side = s => { const q = a => P(...a.map((v, i) => (i % 2 ? v : v * s))); return `M0 -2C${q([3, 9, 12, 17, 24, 15, 40, 13, 50, 5, 49, -4])}Q${q([36, -9, 19, -17])}Q${q([38, -16, 53, -13])}C${q([60, -17, 60, -27, 54, -32])}Q${q([38, -31, 20, -36])}Q${q([40, -37, 53, -38])}C${q([58, -44, 55, -53, 48, -57])}Q${q([34, -53, 17, -56])}Q${q([33, -60, 43, -63])}C${q([45, -70, 39, -78, 31, -80])}Q${q([22, -74, 11, -76])}C${q([15, -88, 9, -99, 0, -106])}Z`; };
  let v = ''; for (const [y, x, yy] of [[-9, 38, 2], [-25, 46, -23], [-43, 44, -46], [-62, 32, -70]]) v += `M${-x} ${yy}Q${P(-x * .4, y - 1, 0, y)}Q${P(x * .4, y - 1, x, yy)}`;
  const holes = [[11, -27, 24], [-11, -27, -24], [10, -46, 28], [-10, -46, -28]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="5.4" transform="rotate(${r} ${x} ${y})" fill="${K}" opacity=".75"/>`).join('');
  return path(side(-1), A, K, 3.4) + path(side(1), B, K, 3.4) + path('M-30 -4Q-38 -3 -42 -2M-34 -23Q-44 -24 -50 -24M-32 -45Q-42 -46 -47 -48M-20 -66Q-28 -69 -34 -71', 'none', H, 2.6) + path(v, 'none', K, 1.4, 'opacity=".5"') + holes + path('M0 0V-103', 'none', K, 2.2);
};
const frond = (n, len, w, bend, droop = 0) => {
  const at = u => [bend * u * u, -100 * u + droop * u * u * u], sideOf = s => { let d = ''; for (let i = 0; i < n; i++) { const u = .1 + .86 * i / (n - 1), [x, y] = at(u), [x2, y2] = at(Math.min(1.02, u + .02)), t = Math.atan2(y2 - y, x2 - x), a = t + s * (1.18 - .72 * u), L = len * Math.sin(Math.PI * (.2 + .74 * u)) ** .8, ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L + L * .1, nx = -Math.sin(a) * w, ny = Math.cos(a) * w, mx = (x + ex) / 2, my = (y + ey) / 2; d += `M${P(x, y)}Q${P(mx + nx, my + ny, ex, ey)}Q${P(mx - nx, my - ny, x, y)}Z`; } return d; };
  const [ex, ey] = at(1), [mx, my] = [bend * .18, -50];
  return path(sideOf(1), B, K, 1.7) + path(sideOf(-1), A, K, 1.7) + path(`M0 0Q${P(mx, my, ex, ey)}`, 'none', K, 3.4) + path(`M0 -2Q${P(mx, my, ex, ey)}`, 'none', H, 1.3);
};
const banana = () => plain(u => 20 * Math.sin(Math.PI * u) ** .42, 8, [], path('M-19 -44L-7 -39M-18 -66L-6 -60M22 -52L9 -47M23 -73L12 -68M19 -30L8 -26', 'none', K, 2.4) + path([14, 22, 34, 56, 78, 86].map(y => `M${P(-14, -y - 5, -1, -y)}M${P(3, -y, 18, -y - 5)}`).join('').replace(/M(\S+) (\S+) (\S+) (\S+)/g, 'M$1 $2L$3 $4'), 'none', K, 1, 'opacity=".4"'));
const rosette = () => [-74, 74, -50, 50, -26, 26, 0].map((a, i) => `<g transform="rotate(${a}) scale(${i > 4 ? 1 : .92} ${[.8, .8, .92, .92, 1, 1, 1.06][i]})">${path('M0 0C-9 -26 -8 -58 0 -92L0 0Z', A, K, 2.6)}${path('M0 0C9 -26 8 -58 0 -92Z', B, K, 2.6)}${path('M-3.4 -22Q-4.4 -46 -1.6 -68', 'none', H, 2)}</g>`).join('');

/* ---- flowers (about 40 across, centre at 0,0); --p petal, --q its heart ---- */
const PT = 'var(--p)', PQ = 'var(--q)';
const ring = (n, d, f) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${360 / n * i})">${f(d, i)}</g>`).join('');
const hibiscus = () => ring(5, 'M0 0C-7 -5 -15 -12 -12 -20C-10 -25 -5 -22 -3 -25C-1 -27 3 -27 4 -24C8 -25 13 -22 12 -17C12 -11 6 -5 0 0Z', d => path(d, PT, '#5a1020', 1.5) + path('M0 -4Q-3 -12 -5 -18M0 -4Q1 -13 2 -20M0 -4Q4 -11 7 -16', 'none', PQ, 1.1, 'opacity=".7"')) + `<circle r="5" fill="${PQ}"/>` + path('M0 0Q7 -6 15 -9', 'none', '#fff0b8', 2.6) + '<g fill="#ffc531" stroke="#a86a00" stroke-width=".6"><circle cx="15" cy="-9" r="2"/><circle cx="12" cy="-10.4" r="1.6"/><circle cx="13" cy="-6.4" r="1.6"/><circle cx="17.4" cy="-10.8" r="1.7"/></g>';
const plumeria = () => ring(5, 'M0 0C-11 -5 -13 -17 -5 -23C1 -26 8 -20 8 -12C7 -6 4 -2 0 0Z', d => path(d, PT, '#7a5a2a', 1.3) + path('M0 0C-6 -4 -7 -10 -4 -13C0 -14 4 -9 3 -5Z', PQ));
const orchid = () => ring(3, 'M0 0C-7 -6 -7 -18 0 -25C7 -18 7 -6 0 0Z', d => path(d, PT, '#4a1550', 1.3) + path('M0 -5V-19', 'none', PQ, 1.1, 'opacity=".6"')) + [-1, 1].map(s => `<g transform="scale(${s} 1)">${path('M0 0C6 -14 20 -16 24 -7C25 2 12 7 0 0Z', PT, '#4a1550', 1.3)}${path('M4 -3Q13 -9 20 -6M4 -1Q13 -2 19 -2', 'none', PQ, 1, 'opacity=".6"')}</g>`).join('') + path('M0 0C-8 3 -8 12 0 15C8 12 8 3 0 0Z', PQ, '#4a1550', 1.2) + '<circle cy="3" r="2.6" fill="#ffd84a"/>';
const heliconia = () => { let s = path('M0 0Q3 28 -2 58', 'none', '#7a2016', 3.4); for (let i = 0; i < 6; i++) { const y = 4 + i * 9.4, d = i % 2 ? 1 : -1, k = 1 - i * .09; s += `<g transform="translate(${r1(Math.sin(i) * 1.4)} ${r1(y)}) scale(${r1(d * k * 10) / 10} ${k})">${path('M0 -5C10 -7 22 -3 27 7C18 7 7 8 0 6Z', '#ef3b2d', '#5a120c', 1.4)}${path('M12 -3.6C18 -2 24 2 27 7C22 7 17 7 13 7.2C15 3 14 0 12 -3.6Z', '#ffc531')}</g>`; } return s; };

/* ---- fruit (hangs from 0,0; about 40 long) ---- */
const stem = (l = 10) => path(`M0 0V${l}`, 'none', '#5a3a1c', 2.6);
const shine = (x, y, r = 3) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.7}" transform="rotate(24 ${x} ${y})" fill="#fff" opacity=".6"/>`;
const mango = () => stem() + path('M-1 9C10 7 17 17 15 29C13 40 2 46 -7 41C-16 36 -17 22 -11 14C-8 10 -5 9 -1 9Z', 'url(#jgMango)', '#6e2410', 1.7) + shine(-6, 21) + path('M0 9Q8 0 16 3Q10 11 0 9Z', '#4fae3c', '#1f4a1f', 1.2);
const dragon = () => stem(8) + path('M0 8C13 9 17 21 14 32C11 42 3 46 0 46C-3 46 -11 42 -14 32C-17 21 -13 9 0 8Z', 'url(#jgDragon)', '#6b0f3c', 1.7) + [[-9, 16, -30], [9, 17, 30], [0, 22, 0], [-12, 28, -34], [12, 29, 34], [-3, 35, -8], [6, 40, 18]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${path('M-4.4 5C-4 -1 -1 -6 0 -10C1 -6 4 -1 4.4 5Q0 7 -4.4 5Z', '#ff7fb2', '#6b0f3c', 1)}${path('M-2 -3Q-.6 -7 0 -10Q.8 -7 2 -3Q0 -2 -2 -3Z', '#8fd14a')}</g>`).join('');
const bananas = () => stem(7) + [-30, -14, 2, 18, 34].map((a, i) => `<g transform="translate(0 6) rotate(${a})">${path('M-3 0C-8 13 -7 28 3 37C6 38 7 35 5 33C2 24 3 11 4 0Z', ['#e8b51f', '#f6c92c', '#ffd83f', '#f6c92c', '#e8b51f'][i], '#6b4a08', 1.4)}${path('M-2.6 8Q-4 20 1 30', 'none', '#fff0a0', 1.4)}<path d="M3 37l3-1-1-3z" fill="#4a3208"/></g>`).join('') + path('M-6 8Q0 1 6 8Q0 11 -6 8Z', '#7a9a2c', '#3a4a10', 1.2);
const papaya = () => stem(8) + path('M0 8C9 8 11 17 14 27C17 40 8 48 0 48C-8 48 -17 40 -14 27C-11 17 -9 8 0 8Z', 'url(#jgPapaya)', '#5a3a0c', 1.7) + shine(-6, 24, 2.8) + path('M-4 12Q-9 24 -8 38M4 12Q9 24 8 38', 'none', '#8a5a10', 1, 'opacity=".35"');
const rambutan = () => stem(7) + [[-9, 20, 9.4], [9, 21, 9.4], [0, 33, 10.4]].map(([x, y, r]) => { let h = ''; for (let a = 0; a < 360; a += 24) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); h += `M${P(x + c * r * .8, y + s * r * .8)}Q${P(x + c * r * 1.3, y + s * r * 1.3 - 1, x + c * r * 1.42 + 1.6, y + s * r * 1.42 + 1)}`; } return path(h, 'none', '#7fae2c', 2) + `<circle cx="${x}" cy="${y}" r="${r}" fill="#e0263a" stroke="#6b0a18" stroke-width="1.5"/><circle cx="${x - 3}" cy="${y - 3.4}" r="2.2" fill="#ff9aa2"/>` + path([20, 110, 200, 290].map(a => `M${P(x + Math.cos(a) * 4, y + Math.sin(a) * 4)}l2 -2`).join(''), 'none', '#ff8a5a', 1.4); }).join('') + path('M0 7L-8 12M0 7L8 13M0 7V24', 'none', '#5a3a1c', 2);

/* ---- birds: standing on 0,0, looking right, about 62 high ---- */
const eye = (x, y, r = 2.6, ringc = '#fff') => `<circle cx="${x}" cy="${y}" r="${r * 1.55}" fill="${ringc}"/><circle cx="${x}" cy="${y}" r="${r}" fill="#101418"/><circle cx="${x + r * .35}" cy="${y - r * .4}" r="${r * .34}" fill="#fff"/>`;
const claws = path('M-6 -3q1 4 -2 6M-3 -3q1 5 0 7M5 -3q1 5 0 7M8 -3q2 4 2 6', 'none', '#4a3a2a', 2.4);
const toucan = () => path('M-9 -10L-22 26L-10 28L-3 -4Z', '#15202b', '#05090d', 1.6) + path('M-14 6L-19 20L-11 21L-7 6Z', '#e23b2e') + path('M-14 -18C-15 -36 -4 -50 9 -52C20 -53 26 -45 24 -36C22 -20 14 -4 0 -2C-8 -1 -13 -8 -14 -18Z', '#1b2733', '#05090d', 1.8) + path('M9 -46C20 -48 25 -42 23 -34C21 -26 14 -22 8 -25C2 -29 2 -42 9 -46Z', '#fff3c8') + path('M9 -30C13 -26 19 -27 22 -31C21 -26 14 -21 8 -25Z', '#ffc531') + `<g class="jw">${path('M-12 -22C-10 -33 0 -36 5 -28C5 -16 -4 -5 -13 0C-17 -6 -14 -15 -12 -22Z', '#24384a', '#05090d', 1.5)}${path('M-10 -14Q-3 -16 2 -24M-12 -7Q-6 -9 -1 -15', 'none', '#46627c', 1.6)}</g>` + path('M21 -46C34 -52 52 -48 58 -34C59 -30 56 -28 54 -31C46 -38 32 -37 23 -36Z', 'url(#jgBeak)', '#4a1a06', 1.7) + path('M23 -37C34 -38 46 -38 54 -31C46 -30 32 -31 23 -33Z', '#e8641a', '#4a1a06', 1.3) + path('M50 -41C55 -38 58 -34 58 -32C58 -29 56 -28 54 -31C53 -35 52 -38 50 -41Z', '#15202b') + eye(15, -43, 2.7, '#38b6e8') + claws;
const macaw = () => path('M-8 -8L-17 44L-11 46L-4 4L-4 40L1 40L4 -6Z', 'var(--w2)', '#1a0a0a', 1.6) + path('M-9 -4L-15 34M0 0V34', 'none', 'var(--w1)', 2.4) + path('M-12 -18C-13 -36 -4 -54 9 -55C20 -56 25 -48 22 -38C18 -20 12 -4 2 -2C-7 -1 -11 -8 -12 -18Z', 'var(--bd)', '#1a0a0a', 1.8) + path('M11 -51C18 -53 23 -48 21 -41C18 -37 12 -38 10 -42C9 -46 9 -49 11 -51Z', '#fff6ec', '#1a0a0a', .8) + path('M12 -44h7M12 -41h6', 'none', '#c93a3a', .8, 'opacity=".6"') + `<g class="jw">${path('M-10 -24C-8 -36 2 -38 6 -29C6 -14 -4 0 -13 6C-17 -2 -13 -15 -10 -24Z', 'var(--bd)', '#1a0a0a', 1.5)}${path('M-12 -17C-7 -14 0 -16 4 -21C3 -15 1 -11 -2 -7C-6 -5 -11 -5 -14 -7C-14 -10 -13 -14 -12 -17Z', 'var(--w1)')}${path('M-14 -7C-10 -5 -6 -5 -2 -7C-5 -2 -9 3 -13 6C-15 2 -15 -3 -14 -7Z', 'var(--w2)')}</g>` + path('M20 -51C28 -52 32 -45 29 -36C28 -34 26 -35 26 -37C26 -41 23 -42 20 -41Z', '#2a2422', '#0a0606', 1.4) + path('M20 -41C23 -42 25 -40 25 -37C22 -36 20 -38 20 -41Z', '#4a403a') + eye(14.6, -46.6, 2) + claws;
const tanager = () => path('M-9 -8L-25 14L-19 18L-3 -4Z', 'var(--w2)', '#06262e', 1.5) + path('M-13 -14C-13 -28 -3 -38 8 -38C17 -38 21 -31 19 -23C16 -10 8 -2 -1 -2C-8 -2 -13 -7 -13 -14Z', 'var(--bd)', '#06262e', 1.7) + path('M3 -5C11 -8 17 -16 18 -24C13 -24 5 -18 1 -9Z', 'var(--w1)') + `<g class="jw">${path('M-12 -16C-9 -25 0 -26 4 -19C2 -10 -7 -2 -16 2C-17 -4 -14 -11 -12 -16Z', 'var(--w2)', '#06262e', 1.4)}${path('M-10 -10Q-3 -12 1 -18M-13 -4Q-7 -6 -3 -10', 'none', 'var(--w1)', 1.6)}</g>` + path('M18 -31L28 -28L18 -25Z', '#2b2b33', '#0a0a10', 1) + eye(12, -30, 2.1) + claws;
/* in the air, looking right, middle of the body at 0,0; the wings beat */
const flyer = tail => `<g class="jfw far">${path('M4 -3C-2 -20 -14 -36 -30 -42C-24 -30 -18 -14 -8 -2Z', 'var(--w2)', '#140a0a', 1.4)}</g>` + tail + path('M-20 0C-12 -9 6 -11 17 -7C24 -5 25 2 19 6C8 11 -10 9 -20 0Z', 'var(--bd)', '#140a0a', 1.6) + `<g class="jfw">${path('M8 -2C8 -22 -2 -44 -22 -56C-22 -36 -20 -16 -9 0Z', 'var(--bd)', '#140a0a', 1.5)}${path('M-19 -44C-10 -34 -1 -24 7 -14C7 -9 6 -6 4 -4C-6 -10 -14 -22 -19 -34Z', 'var(--w1)')}${path('M-22 -56C-14 -51 -9 -46 -4 -39C-9 -38 -15 -40 -19 -44Z', 'var(--w2)')}</g>`;
const parrotFly = () => flyer(path('M-16 -3L-58 -6L-60 0L-54 4L-16 4Z', 'var(--w2)', '#140a0a', 1.5) + path('M-18 0L-50 -1', 'none', 'var(--w1)', 2.6)) + path('M14 -6C19 -8 23 -5 22 0C19 3 14 1 13 -2Z', '#fff6ec') + path('M21 -5C29 -5 31 1 27 7C25 8 25 5 24 3C22 3 20 2 21 -5Z', '#2a2422', '#0a0606', 1.2) + eye(17.4, -3, 1.6);
const toucanFly = () => flyer(path('M-16 -3L-42 -7L-44 4L-16 5Z', '#15202b', '#05090d', 1.5) + path('M-28 4L-40 5L-41 1L-28 0Z', '#e23b2e')) + path('M8 -7C17 -9 24 -5 23 1C20 7 12 8 7 5Z', '#fff3c8') + path('M21 -6C34 -11 50 -5 53 5C48 1 34 2 22 3Z', 'url(#jgBeak)', '#4a1a06', 1.5) + path('M46 -3C51 0 53 3 53 5C50 2 48 1 46 1Z', '#15202b') + eye(16, -3, 1.9, '#38b6e8');
const hummer = () => path('M-6 5L-24 18L-20 21L-2 9Z', '#0f6c62', '#052c28', 1.2) + path('M-9 3C-7 -7 3 -13 11 -11C17 -9 17 -2 12 2C6 8 -5 13 -9 3Z', '#1fb88a', '#052c28', 1.4) + path('M9 1C13 0 16 -3 16 -6C12 -5 7 -2 5 3Z', '#e0207a') + path('M15 -8L36 -11', 'none', '#1a1a22', 1.8) + `<g class="jhw">${path('M0 -4C-6 -20 -18 -30 -28 -32C-24 -20 -16 -8 -5 0Z', '#8fe6d2', '#052c28', 1, 'opacity=".85"')}</g>` + eye(11, -7, 1.5);
const flutter = () => ['', 'scale(-1 1)'].map(t => `<g transform="${t}"><g class="jbw">${path('M0 -1C5 -15 18 -20 24 -14C27 -7 17 0 0 1Z', 'var(--p)', '#0c1a33', 1.5)}${path('M0 1C10 0 18 5 17 12C13 18 4 12 0 3Z', 'var(--q)', '#0c1a33', 1.5)}${path('M8 -8Q14 -13 19 -12', 'none', '#fff', 1.4, 'opacity=".7"')}</g></g>`).join('') + path('M0 -6V9M0 -6Q-3 -12 -5 -13M0 -6Q3 -12 5 -13', 'none', '#0c1a33', 2);

const SYM = {
  mon: monstera, palm: () => frond(12, 44, 3.6, 16), arch: () => frond(13, 40, 3.4, 58, 46), fern: () => frond(13, 21, 3.4, -10), ban: banana, ros: rosette,
  heart: () => plain(u => 40 * Math.sin(Math.PI * Math.min(1, u ** .62 * .97 + .03)) ** .85, 5, [.2, .42, .62]), long: () => plain(u => 15 * Math.sin(Math.PI * u ** .8) ** .9, 7, [.2, .38, .56, .72]),
  hib: hibiscus, plu: plumeria, orc: orchid, hel: heliconia, mango, dragon, bananas, papaya, ramb: rambutan, toucan, macaw, tanager, parrotFly, toucanFly, hummer, flutter,
};
/* A sheet of leaves is hundreds of little shapes; a phone would sort them all again at every frame. So
   each sheet is baked into one picture, colours filled in, and only the picture moves. */
const lg = (id, a, b, c) => `<linearGradient id="${id}" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
const GRADS = lg('jgMango', '#ffd23f', '#ff8a2a', '#e2402c') + lg('jgDragon', '#ff5a9d', '#e8297a', '#b3135c') + lg('jgPapaya', '#7fb83a', '#f2b02e', '#f2812a') + '<linearGradient id="jgBeak"><stop offset="0" stop-color="#ffd23f"/><stop offset=".6" stop-color="#ff8f1f"/><stop offset="1" stop-color="#e2502c"/></linearGradient>';
const ART = {}, art = n => (ART[n] ??= SYM[n]());
const flat = html => html.replace(/<use href="#jg-(\w+)"(?: style="([^"]*)")?\/>/g, (_, n, st) => { const v = Object.fromEntries((st || '').split(';').map(x => x.split(':'))); return art(n).replace(/var\((--\w+)\)/g, (m, k) => v[k] || '#000'); });
const bake = (html, [x, y, w, h]) => { const f = flat(html); return URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">${f.includes('url(#jg') ? `<defs>${GRADS}</defs>` : ''}${f}</svg>`], { type: 'image/svg+xml' })); };
// one leaf or bird on its own is used many times: baked once and kept
const ONE = new Map(), one = html => { if (!ONE.has(html)) ONE.set(html, bake(html, [-70, -70, 140, 140])); return ONE.get(html); };
let laid = false;
export function layJungle() {
  if (laid || typeof document === 'undefined' || !document.body) return; laid = true;
  const d = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML = `<svg width="0" height="0"><defs>${GRADS}${Object.keys(SYM).map(k => `<symbol id="jg-${k}" overflow="visible">${art(k)}</symbol>`).join('')}</defs></svg>`;
  document.body.prepend(d);
}
export const use = (n, style = '') => `<use href="#jg-${n}"${style ? ` style="${style}"` : ''}/>`;
export const BIRDS = {
  scarlet: ['macaw', 'parrotFly', '--bd:#e2352b;--w1:#ffc531;--w2:#1f6fd6'], bluegold: ['macaw', 'parrotFly', '--bd:#1c86d8;--w1:#ffc531;--w2:#0d5a9e'], jade: ['macaw', 'parrotFly', '--bd:#2fb457;--w1:#ff5a4a;--w2:#1a7f8f'],
  toucan: ['toucan', 'toucanFly', '--bd:#1b2733;--w1:#46627c;--w2:#24384a'], sun: ['tanager', 'parrotFly', '--bd:#ffb52e;--w1:#ff6a3a;--w2:#d2452a'], turq: ['tanager', 'parrotFly', '--bd:#25c3c9;--w1:#ffe04a;--w2:#1b6fb8'],
};
export const PETALS = { hib: ['--p:#ff4d6d;--q:#8a0f35', '--p:#ff9d2e;--q:#b3261a', '--p:#ffd84a;--q:#d2452a', '--p:#ff7fc0;--q:#a3125f'], plu: ['--p:#fff8ec;--q:#ffc531', '--p:#ffd0df;--q:#ff9d2e'], orc: ['--p:#c06be8;--q:#7a1fa8', '--p:#ff8fd0;--q:#c2186e', '--p:#fff3fb;--q:#d6409a'], flutter: ['--p:#2b8ff0;--q:#1b5fc8', '--p:#ff9d2e;--q:#e2502c', '--p:#ffe04a;--q:#ffb02e', '--p:#c06be8;--q:#8b3fd0'] };

/* =====================================================================================================
   The tree itself. Below the last finished step it is a jungle; above, bare wood waiting for its turn.
   ===================================================================================================== */
const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const BIG = ['mon', 'palm', 'ban', 'mon', 'arch', 'heart', 'palm'], TINT = ['deep', 'emerald', 'deep', 'lime', 'teal', 'olive', 'emerald'], SPICE = ['cordy', 'croton'];
const FRUIT = ['mango', 'dragon', 'bananas', 'papaya', 'ramb'], BIRD = ['toucan', 'scarlet', 'turq', 'bluegold', 'sun', 'jade'], BLOOM = ['hib', 'orc', 'plu', 'hib'];
const put = (n, x, y, rot, k, style) => `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(rot)}) scale(${Math.round(k * 100) / 100})"><g class="jl">${use(n, style)}</g></g>`;
const WOOD = ['#5e3920', '#9a653c', '#c08a55', '#3a2114'];
const twigPath = (d, w) => path(d, 'none', WOOD[3], w + 2.4) + path(d, 'none', WOOD[1], w) + path(d, 'none', WOOD[2], w * .3, 'transform="translate(0 -1)"');

// one finished branch: x runs outwards from the trunk, y down from the wood; lush 1 to 3, fruit 1 to 3.
// It comes in layers that sway one against the other: three of leaves, one of flowers, one of fruit.
function bloom(i, lush, fruits) {
  const r = rnd(i * 977 + 13), t = () => (r() < .14 ? pick(r, SPICE) : pick(r, TINT)), big = () => pick(r, BIG), j = n => (r() - .5) * n;
  const F = n => PETALS[n][Math.floor(r() * PETALS[n].length)], back = ['', '', ''];
  const leaves = [[80, -2, 82, .58, 'palm'], [-60, -6, -78, .6, 'palm'], [70, -3, 44, .6, big()], [-52, -4, -118, .42, 'heart'], [50, -2, 14, .66, big()], [-46, -3, -36, .58, big()], [34, 0, 38, .52, 'long'], [-30, 4, -14, .54, big()], [24, -3, -14, .62, big()], [-20, 8, -62, .5, 'mon'], [10, -2, 28, .56, 'mon'], [-12, 10, -128, .4, 'fern'], [4, -4, -34, .6, 'arch'],
    ...(lush > 1 ? [[62, -2, 66, .5, 'mon'], [-38, 0, -66, .66, 'ban'], [40, -2, -8, .72, 'palm'], [-8, 6, -30, .66, 'arch']] : []), ...(lush > 2 ? [[16, -4, 4, .8, 'ban'], [-58, -4, -100, .6, 'arch'], [84, 0, 116, .46, 'fern']] : [])];
  leaves.forEach(([x, y, a, k, n], q) => { back[q * 3 / leaves.length | 0] += put(n, x + j(6), y, a + j(16), k * (.92 + r() * .2), wearing(t())); });
  // the second bough, on the other side of the trunk
  const bough = `<g class="jl">${twigPath('M4 12Q-24 10 -40 0T-62 -6', 5)}</g>`, fr = FRUIT[i % FRUIT.length];
  const fruit = [-30, -50, -14].slice(0, fruits).map((x, q) => put(fr, x, x === -14 ? 12 : x === -30 ? 5 : -2, j(10), .56 + (q ? 0 : .08), '')).join('');
  let front = put('heart', -58, -6, -150 + j(20), .2, wearing(t())) + put('heart', 50, 1, 150 + j(20), .18, wearing(t())) + put('long', 74, 0, 128 + j(20), .24, wearing('lime')) + put('long', 40, -3, -20 + j(30), .26, wearing(t()));
  const fl = [[-40, -4, .5], [66, -8, .52], [6, -10, .46], ...(lush > 1 ? [[-58, -12, .4], [28, -7, .4]] : []), ...(lush > 2 ? [[82, -3, .38], [-18, 2, .42]] : [])];
  const kind = BLOOM[i % BLOOM.length]; fl.forEach(([x, y, k], q) => { const n = q === 3 ? BLOOM[(i + 1) % BLOOM.length] : kind; front += put(n, x, y, j(40), k, F(n)); });
  if (i % 3 === 1) front += put('hel', -70, -8, 14, .5, '');
  return { back: [back[0], back[1], back[2] + bough], fruit, front };
}
// the step you are on: young leaves, more of them the closer you are
function sprout(i, best) {
  const r = rnd(i * 331 + 5), n = 2 + Math.floor(best / 12); let s = `<g class="jl">${twigPath('M4 10Q-12 9 -24 3', 3.4)}</g>`;
  const spots = [[-24, 3, -56, .3], [8, -3, -20, .32], [-14, 7, -20, .28], [14, -3, 30, .34], [-22, 4, -110, .26], [-8, 8, -84, .3], [84, -2, 70, .3]];
  spots.slice(0, n).forEach(([x, y, a, k], q) => { s += put(q % 2 ? 'long' : 'heart', x, y, a, k, wearing(q % 2 ? 'lime' : 'emerald')); });
  void r; return s;
}

export function dressTree(tree, { fresh = null, still = false, chirp = () => {} } = {}) {
  layJungle();
  tree.querySelectorAll('.jungle, .jlay').forEach(e => e.remove()); tree.classList.add('dressed');
  const box = tree.getBoundingClientRect(), W = box.width, H = box.height, M = box.left < 40 ? Math.max(0, box.left) : 14, cx = W / 2; tree.style.setProperty('--jm', `${M}px`);
  const rows = [...tree.querySelectorAll('.tb')].map(el => { const b = el.querySelector('.tbr').getBoundingClientRect(); return { el, i: +el.dataset.i, best: +el.dataset.best || 0, s: el.classList.contains('right') ? 1 : -1, y: b.top - box.top + b.height * .728, st: el.classList.contains('done') ? 'done' : el.classList.contains('now') ? 'now' : 'later', dim: el.classList.contains('dim'), id: el.dataset.k }; });
  if (!rows.length) return null;
  const done = rows.filter(r => r.st === 'done').sort((a, b) => a.i - b.i), n = done.length, p = n / rows.length, fr = rows.find(r => r.id === fresh) || null;
  const roots = tree.querySelector('.troots').getBoundingClientRect(), G = roots.top - box.top + 34, top = 96;
  const lifeOf = list => (list.length ? Math.min(...list.map(r => r.y)) - 34 : G - 74), yNew = lifeOf(done), yOld = fr ? lifeOf(done.filter(r => r !== fr)) : yNew;
  const c = y => cx + 3 * Math.sin(y * .013 + .6), hw = y => (8.4 + 1.5 * Math.sin(y * .021 + 1) + .9 * Math.sin(y * .057)) * Math.min(1, .62 + (y - top) / 500) + 24 * Math.max(0, (y - (G - 84)) / 84) ** 2.4;
  const ys = []; for (let y = top; y < G; y += 14) ys.push(y); ys.push(G);
  const R = rnd(rows.length * 91 + 7);

  /* ---- the trunk ---- */
  const trunk = path(spline(ys.map(y => [c(y) - hw(y), y])) + spline(ys.map(y => [c(y) + hw(y), y]).reverse()).replace('M', 'L') + 'Z', 'url(#jgWood)', WOOD[3], 1.8);
  let bark = '', light = ''; for (let y = top + 6; y < G - 8; y += 9) { const o = (R() - .5) * 1.4, l = 9 + R() * 20, a = c(y) + o * hw(y), b = c(y + l) + o * hw(y + l); (R() < .7 ? (bark += `M${P(a, y)}Q${P((a + b) / 2 + (R() - .5) * 3, y + l / 2, b, y + l)}`) : (light += `M${P(a, y)}L${P(b, y + l)}`)); }
  let knots = ''; for (let y = top + 130; y < G - 90; y += 210 + R() * 90) knots += `<ellipse cx="${r1(c(y) + (R() - .5) * 6)}" cy="${r1(y)}" rx="4.4" ry="6.6" fill="${WOOD[1]}" stroke="#4f2e1a" stroke-width="1.5"/><ellipse cx="${r1(c(y))}" cy="${r1(y)}" rx="1.8" ry="3" fill="#4f2e1a"/>`;
  const root = (d, w) => path(d, 'none', WOOD[3], w + 2.6) + path(d, 'none', WOOD[0], w) + path(d, 'none', WOOD[1], w * .6, `transform="translate(0 -${r1(w * .14)})"`);
  const g0 = G + 4, legs = root(`M${cx - 12} ${G - 34}Q${cx - 26} ${G - 6} ${cx - 88} ${g0 + 2}`, 9) + root(`M${cx + 12} ${G - 34}Q${cx + 28} ${G - 8} ${cx + 92} ${g0 + 1}`, 9) + root(`M${cx - 8} ${G - 24}Q${cx - 18} ${G - 2} ${cx - 50} ${g0 + 10}`, 10) + root(`M${cx + 8} ${G - 24}Q${cx + 20} ${G - 2} ${cx + 54} ${g0 + 10}`, 10) + root(`M${cx} ${G - 20}Q${cx + 2} ${G} ${cx - 6} ${g0 + 13}`, 11);
  // creepers wound round it: green and in leaf where the tree lives, thin and dry above
  const wind = (T, ph, front) => { let d = '', on = false; for (let y = top + 4; y < G - 26; y += 4) { const a = y / T + ph, f = Math.cos(a) > 0; if (f === front) { d += `${on ? 'L' : 'M'}${P(c(y) + (hw(y) + 2.6) * Math.sin(a), y)}`; on = true; } else on = false; } return d; };
  const cre = [[24, 0], [37, 2.1]], dry = path(wind(30, 1, true), 'none', '#6b5a34', 2.6) + path(wind(30, 1, true), 'none', '#a08a55', 1.5);
  let creepers = '', behind = ''; for (const [T, ph] of cre) { behind += path(wind(T, ph, false), 'none', '#1f4a1f', 4.6); creepers += path(wind(T, ph, true), 'none', '#17361c', 5.6) + path(wind(T, ph, true), 'none', '#4f9a3a', 3.8) + path(wind(T, ph, true), 'none', '#9ed36a', 1.1); }
  const by = y => rows.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a)); rows.forEach(r => { r.ivy = ''; r.deep = []; }); for (const [T, ph] of cre) for (let k = Math.ceil((top / T + ph) / Math.PI); ; k++) { const y = (k * Math.PI + Math.PI / 2 - ph) * T; if (y > G - 30) break; if (y < Math.max(top + 10, yNew)) continue; const s = k % 2 ? -1 : 1, o = by(y); o.ivy += put('heart', c(y) + s * (hw(y) + 3), y, s * (62 + R() * 50), .15 + R() * .08, wearing(pick(R, TINT))); if (k % 5 === 2) o.ivy += put('plu', c(y) + s * (hw(y) + 5), y + 3, R() * 90, .26, PETALS.plu[k % 2]); }
  const moss = path(spline(ys.filter(y => y < G - 20).map(y => [c(y) - hw(y) + 1.4, y])), 'none', '#6fb545', 4.6, 'stroke-dasharray="16 21 5 33 24 28" opacity=".9"') + path(spline(ys.filter(y => y < G - 20).map(y => [c(y) + hw(y) - 1.2, y])), 'none', '#4f8f35', 3.6, 'stroke-dasharray="7 40 19 26" opacity=".85"');
  // the jungle behind: big quiet shapes at both edges
  for (let y = G + 10, k = 0; y > top; y -= 84, k++) { const s = k % 2 ? 1 : -1; by(y).deep.push([y, `translate(${s > 0 ? W + M + 6 : -M - 6}px, ${r1(y)}px) rotate(${r1(-s * (46 + R() * 44))}deg) scale(${r1(1.25 + R() * .6)})`, pick(R, ['mon', 'palm', 'ban', 'arch', 'mon'])]); }

  /* ---- the branches: small sheets of their own, filled when they come near the screen ---- */
  const birds = [], hums = [], plan = new Map();
  for (const r of rows) {
    if (r.st === 'done') {
      const older = n - 1 - done.indexOf(r);
      plan.set(r, () => bloom(r.i, older > 5 ? 3 : older > 1 ? 2 : 1, r.best >= 95 ? 3 : r.best >= 80 ? 2 : 1));
      const kind = BIRD[(r.i * 5 + 2) % BIRD.length], tail = BIRDS[kind][0] === 'macaw';
      if (r.i % 2 === 0 || r === fr) birds.push({ r, kind, x: cx + r.s * (tail ? -47 : 54), y: r.y - (tail ? 5 : 2.4), d: tail ? -r.s : (r.i % 4 ? r.s : -r.s), k: tail ? .62 : BIRDS[kind][0] === 'toucan' ? .66 : .74, dim: r.dim });
      else if (!r.dim) hums.push({ r, hum: r.i % 4 === 3, x: cx - r.s * (r.i % 4 === 3 ? 112 : 60 + R() * 50), y: r.y + (r.i % 4 === 3 ? 30 : 6), d: r.s });
    } else if (r.st === 'now') plan.set(r, () => ({ back: [sprout(r.i, r.best)], fruit: '', front: '' }));
    else plan.set(r, () => ({ back: [], fruit: '', front: '' }));
  }
  /* ---- crown and ground ---- */
  let crown = ''; const m = 7 + Math.round(p * 15), cr = rnd(77);
  for (let k = 0; k < m; k++) { const order = [...Array(m).keys()].sort((a, b) => Math.abs(b - (m - 1) / 2) - Math.abs(a - (m - 1) / 2))[k], u = m > 1 ? order / (m - 1) : .5; crown += put(k % 3 === 1 ? 'mon' : k % 3 ? 'ban' : 'arch', cx + (u - .5) * 22, top + 4 + Math.abs(u - .5) * 10, (u - .5) * 250 + (cr() - .5) * 12, (.62 + p * .34) * (.85 + cr() * .3), wearing(cr() < .12 ? 'cordy' : pick(cr, TINT))); }
  if (p > .5) for (let k = 0; k < 5; k++) crown += put(BLOOM[k % 4], cx + (k - 2) * 24, top - 6 - (2 - Math.abs(k - 2)) * 12, k * 40, .56, PETALS[BLOOM[k % 4]][0]);
  const ground = `<ellipse cx="${cx}" cy="${g0 + 16}" rx="${Math.min(cx + 6, 172)}" ry="15" fill="#7cc65a"/><ellipse cx="${cx}" cy="${g0 + 13}" rx="${Math.min(cx - 6, 158)}" ry="10" fill="#96d86c"/>`;
  const at = (n, x, k, rot, st, y = 14) => put(n, cx + x, g0 + y, rot, k, st);
  const floorB = at('fern', -112, .62, -24, wearing('emerald')) + at('fern', -104, .7, 4, wearing('deep')) + at('ros', 118, .56, 6, wearing('cordy')) + at('palm', 140, .6, 34, wearing('deep')) + at('mon', -140, .56, -36, wearing('deep')) + at('fern', 90, .52, -12, wearing('teal'));
  const floorF = at('ros', -78, .32, -6, wearing('lime'), 20) + at('hib', -126, .5, 10, PETALS.hib[0], 6) + at('plu', 98, .46, 0, PETALS.plu[0], 14) + at('hib', 134, .46, 30, PETALS.hib[1], 8) + at('heart', 72, .22, -20, wearing('emerald'), 22) + at('heart', 78, .2, 30, wearing('lime'), 22) + [[-58, 1], [-50, .72], [60, .8]].map(([x, k]) => `<g transform="translate(${cx + x} ${g0 + 20}) scale(${k})">${path('M-3 0C-2 -5 -2 -8 -3 -11H3C2 -8 2 -5 3 0Z', '#fff3dd', '#5a2a18', 1.2)}${path('M-10 -10C-9 -19 9 -19 10 -10Q0 -7 -10 -10Z', '#ef4444', '#5a1210', 1.4)}<g fill="#fff"><circle cx="-4" cy="-13.4" r="1.6"/><circle cx="2" cy="-15" r="1.4"/><circle cx="5.4" cy="-12" r="1.3"/></g></g>`).join('');

  const svg = (cls, inner) => `<svg class="jungle ${cls}" viewBox="${-M} 0 ${W + 2 * M} ${H}" width="${W + 2 * M}" height="${H}" aria-hidden="true">${inner}</svg>`;
  const clip = `<clipPath id="jgLife"><rect class="lifec" x="${-M}" width="${W + 2 * M}" y="0" height="0"/></clipPath>`;
  const glow = (a, o) => `<stop offset="${a}" stop-color="#2fae69" stop-opacity="${o}"/>`;
  const plate = (z, x, y, w, h, html) => `<img class="jplate ${z}" alt="" style="left:${r1(x)}px;top:${r1(y)}px;width:${r1(w)}px;height:${r1(h)}px" src="${bake(html, [x, y, w, h])}">`;
  tree.insertAdjacentHTML('afterbegin', `<div class="jlay jld" aria-hidden="true"><div></div></div>${svg('jback', `<defs>${clip}<linearGradient id="jgWood" gradientUnits="userSpaceOnUse" x1="${cx - 13}" y1="0" x2="${cx + 13}" y2="0"><stop offset="0" stop-color="#5e3920"/><stop offset=".3" stop-color="#9a653c"/><stop offset=".46" stop-color="#c79059"/><stop offset=".62" stop-color="#9a653c"/><stop offset="1" stop-color="#4f2e1a"/></linearGradient><linearGradient id="jgGlow" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="${H}">${glow(0, 0)}${glow(.1, .15)}${glow(.9, .2)}${glow(1, 0)}</linearGradient></defs>
    <rect class="lifeg" x="${-M}" width="${W + 2 * M}" y="0" height="0" fill="url(#jgGlow)"/>
    ${ground}<g clip-path="url(#jgLife)">${behind}</g>${legs}${trunk}${path(bark, 'none', '#4f2e1a', 1.3, 'opacity=".7"')}${path(light, 'none', '#dcae7a', 1.2, 'opacity=".6"')}${knots}${dry}<g clip-path="url(#jgLife)">${moss}${creepers}</g>`)}<div class="jlay jlb" aria-hidden="true"><div>${plate('', -M, g0 - 90, W + 2 * M, 130, floorB)}${plate('', cx - 170, -20, 340, 220, crown)}</div></div>`);
  tree.insertAdjacentHTML('beforeend', `<div class="jlay jlf" aria-hidden="true"><div>${plate('', -M, g0 - 40, W + 2 * M, 80, floorF)}</div></div><div class="jlay air" aria-hidden="true"><div></div></div>`);
  const jb = tree.querySelector('.jback'), [far, low, high, air] = ['.jld', '.jlb', '.jlf', '.air'].map(q => tree.querySelector(q).firstElementChild);
  let life = yOld; setLife(yOld);
  // one sheet, its point 0,0 where the branch meets the trunk: a picture, or real shapes on the branch that is about to open
  const VB = [-165, -120, 330, 220];
  const sheet = (host, r, cls, inner, s = r.s) => {
    const at = `class="js ${cls} ${r === fr ? 'bud' : ''} ${r.dim ? 'dim' : ''} ${near ? 'off' : ''}" style="left:${r1(cx + (s === r.s ? r.s * 5 : 0) + VB[0])}px;top:${r1(r.y + VB[1])}px;--f:${s}"`, g = `<g transform="scale(${s} 1)">${inner}</g>`;
    host.insertAdjacentHTML('beforeend', r === fr ? `<svg ${at} viewBox="${VB.join(' ')}">${g}</svg>` : `<img alt="" ${at} src="${bake(g, VB)}">`);
    const e = host.lastElementChild; e.bake = () => bake(g, VB); return e;
  };
  const near = 'IntersectionObserver' in window;
  const fill = r => {
    const f = plan.get(r); if (!f) return; plan.delete(r); const b = f(); r.sheets = [];
    for (const [y, tf, n] of r.deep) { far.insertAdjacentHTML('beforeend', `<img alt="" class="jo jdeep ${y > life + 30 ? 'up' : ''}" data-y="${r1(y)}" style="transform:${tf}" src="${bake(use(n, '--a:#46b56f;--b:#3aa565;--h:#46b56f;--k:#3aa565'), [-90, -130, 180, 180])}">`); r.sheets.push(far.lastElementChild); }
    if (r.ivy) r.sheets.push(sheet(low, r, 's5', `<g transform="translate(${-cx} ${-r1(r.y)})">${r.ivy}</g>`, 1));
    b.back.forEach((x, q) => r.sheets.push(sheet(low, r, `s${q}`, x)));
    if (b.front) r.sheets.push(sheet(high, r, 's3', b.front)); if (b.fruit) r.sheets.push(sheet(high, r, 's4', b.fruit));
  };
  const alive = () => tree.isConnected && air.isConnected;

  /* ---- birds ---- */
  const group = (html, cls = '', host = air) => { host.insertAdjacentHTML('beforeend', `<svg class="jo ${cls}" viewBox="-70 -70 140 140">${html}</svg>`); return host.lastElementChild; };
  const pic = (html, cls = '') => { air.insertAdjacentHTML('beforeend', `<img alt="" class="jo ${cls}" src="${one(html)}">`); return air.lastElementChild; };
  const spot = (x, y, dx, dy) => `translate(${r1(x)}px, ${r1(y)}px) scale(${Math.round(dx * 100) / 100}, ${Math.round(dy * 100) / 100})`;
  const wait = ms => new Promise(ok => setTimeout(ok, ms));
  // along a curve, nose first; k0 and k1 its size at both ends
  async function fly(kind, a, b, { ms = 1500, up = 60, k0 = .7, k1 = .7 } = {}) {
    if (!alive()) return;
    const g = group(use(BIRDS[kind][1], BIRDS[kind][2]), 'jfly'), q = [a.x + (b.x - a.x) * .35, Math.min(a.y, b.y) - up], f = [], N = 26, d = b.x >= a.x ? 1 : -1;
    for (let i = 0; i <= N; i++) { const t = i / N, w = 1 - t, x = w * w * a.x + 2 * w * t * q[0] + t * t * b.x, y = w * w * a.y + 2 * w * t * q[1] + t * t * b.y + Math.sin(t * 16) * 2.4, tx = 2 * w * (q[0] - a.x) + 2 * t * (b.x - q[0]), ty = 2 * w * (q[1] - a.y) + 2 * t * (b.y - q[1]), an = Math.max(-38, Math.min(30, Math.atan2(ty, Math.abs(tx) + 30) * 57.3)), k = k0 + (k1 - k0) * t; f.push({ transform: `translate(${r1(x)}px, ${r1(y)}px) scale(${d}, 1) rotate(${r1(an)}deg) scale(${k.toFixed(3)})` }); }
    try { await g.animate(f, { duration: ms, easing: 'cubic-bezier(.35,.05,.55,.95)', fill: 'both' }).finished; } catch { /* taken off the page */ }
    g.remove();
  }
  const edge = (y, d) => ({ x: d > 0 ? W + 80 : -80, y: Math.max(20, y) });
  for (const b of birds) {
    air.insertAdjacentHTML('beforeend', `<span class="jo jbird ${b.dim ? 'dim' : ''}"><img alt="" class="perch" style="animation-delay:-${r1(R() * 7)}s" src="${one(use(BIRDS[b.kind][0], BIRDS[b.kind][2]))}"><i></i></span>`); b.g = air.lastElementChild; b.g.style.transform = spot(b.x, b.y, b.d * b.k, b.k);
    if (b.r === fr) b.g.style.display = 'none';
    b.go = async () => { if (b.away || still || b.g.style.display === 'none') return; b.away = true; b.g.style.display = 'none'; chirp(); const d = b.d; await fly(b.kind, { x: b.x, y: b.y - 18 }, edge(b.y - 150 - Math.random() * 120, d), { ms: 1500, up: 40 }); await wait(2600 + Math.random() * 4000); if (!alive()) return; await fly(b.kind, edge(b.y - 170, d), { x: b.x, y: b.y - 18 }, { ms: 1700, up: 10 }); b.g.style.display = ''; b.away = false; };
    b.g.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); b.go(); });
  }
  // hummingbirds and butterflies pass behind the labels
  hums.forEach((h, q) => { const g = group(h.hum ? `<g class="hover">${use('hummer')}</g>` : `<g class="wander w${q % 3}">${use('flutter', PETALS.flutter[(q + h.r.i) % 4])}</g>`, h.r === fr ? 'late' : '', low); g.style.transform = h.hum ? spot(h.x, h.y, h.d * .62, .62) : spot(h.x, h.y, .42, .42); h.g = g; });
  // a branch is drawn when it comes near the screen, and moves only while it is on it
  const of = el => rows.find(r => r.el === el), bits = r => [...(r.sheets || []), ...birds.filter(b => b.r === r).map(b => b.g), ...hums.filter(h => h.r === r).map(h => h.g)];
  if (near) {
    const io = new IntersectionObserver(es => { if (!alive()) return io.disconnect(); for (const e of es) if (e.isIntersecting) { const r = of(e.target); fill(r); io.unobserve(e.target); } }, { rootMargin: '900px 0px' });
    const mv = new IntersectionObserver(es => { if (!alive()) return mv.disconnect(); for (const e of es) { const r = of(e.target); fill(r); for (const x of bits(r)) { x.classList.toggle('off', !e.isIntersecting); x.classList.toggle('on', e.isIntersecting && !still); } } }, { rootMargin: '220px 0px' });
    rows.forEach(r => { bits(r).forEach(x => x.classList.add('off')); io.observe(r.el); mv.observe(r.el); });
  } else rows.forEach(fill);
  // now and then one takes off, goes for a round and comes home
  (async () => { while (!still && alive()) { await wait(5200 + Math.random() * 6500); if (!alive()) return; if (document.hidden) continue; const see = birds.filter(b => { const t = tree.getBoundingClientRect().top + b.y; return !b.away && !b.dim && t > 90 && t < innerHeight - 90; }); if (see.length) see[Math.floor(Math.random() * see.length)].go(); } })();

  /* ---- the moment a step is passed: its branch bursts into life ---- */
  function show() { tree.querySelectorAll('.bud').forEach(g => g.classList.remove('bud')); tree.querySelectorAll('.late').forEach(g => g.classList.remove('late')); birds.forEach(b => { if (b.r === fr) b.g.style.display = ''; }); setLife(yNew); }
  // how high the green has climbed
  function setLife(y) {
    const a = jb.querySelector('.lifec'), g = jb.querySelector('.lifeg'), t = y - 60, h = H - t, gr = jb.querySelector('#jgGlow'), st = gr.children;
    a.setAttribute('y', y); a.setAttribute('height', H - y + 40); g.setAttribute('y', t); g.setAttribute('height', h);
    gr.setAttribute('y1', t); st[1].setAttribute('offset', Math.min(.45, 90 / h)); st[2].setAttribute('offset', Math.max(.5, 1 - 60 / h));
    life = y; far.querySelectorAll('.jdeep').forEach(d => d.classList.toggle('up', +d.dataset.y > y + 30));
  }
  async function burst() {
    if (!fr || !alive()) return; fill(fr); if (still) return show();
    const t0 = performance.now(), bx = cx + fr.s * 5;
    (function rise(now) { const u = Math.min(1, (now - t0) / 1500), e = 1 - (1 - u) ** 3; if (!alive()) return; setLife(yOld + (yNew - yOld) * e); if (u < 1) requestAnimationFrame(rise); })(t0);
    const spring = [{ transform: 'scale(0) rotate(-55deg)' }, { transform: 'scale(1.16) rotate(7deg)', offset: .62 }, { transform: 'scale(.95) rotate(-2deg)', offset: .82 }, { transform: 'scale(1) rotate(0deg)' }];
    let nth = 0; tree.querySelectorAll('.js.bud').forEach(g => { const f = g.closest('.jlf') ? 200 : 0; g.querySelectorAll('.jl').forEach(x => x.animate(spring, { duration: 640 + (nth % 4) * 70, delay: f + nth++ * 40, fill: 'backwards', easing: 'ease-out' })); g.classList.remove('bud'); });
    // leaves and petals thrown into the air
    for (let q = 0; q < 48; q++) {
      const a = -Math.PI * (.08 + .84 * Math.random()), v = 80 + Math.random() * 150, x0 = bx + (Math.random() - .5) * 120, y0 = fr.y - 6, x1 = x0 + Math.cos(a) * v, y1 = y0 + Math.sin(a) * v, x2 = x1 + (Math.random() - .5) * 90, y2 = y1 + 150 + Math.random() * 130, r0 = Math.random() * 360, sp = (Math.random() - .5) * 700, k = .14 + Math.random() * .16, pet = q % 3 === 0;
      const g = pic(pet ? path('M0 0C-8 -6 -8 -18 0 -24C8 -18 8 -6 0 0Z', ['#ff4d6d', '#ffb52e', '#ff7fc0', '#fff1c8', '#c06be8'][q % 5], '#5a1020', 1.4) : `<g transform="translate(0 30) scale(.6)">${use(pick(Math.random, ['heart', 'long', 'mon', 'long']), wearing(pick(Math.random, [...TINT, 'cordy', 'croton'])))}</g>`), kk = pet ? k * 2.6 : k * 1.65;
      const T = (x, y, r, s) => `translate(${r1(x)}px, ${r1(y)}px) rotate(${r1(r)}deg) scale(${s.toFixed(2)})`;
      g.animate([{ transform: T(x0, y0, r0, .02), opacity: 1 }, { transform: T(x1, y1, r0 + sp * .4, kk), opacity: 1, offset: .32, easing: 'ease-in-out' }, { transform: T((x1 + x2) / 2 + 16, (y1 + y2) / 2, r0 + sp * .7, kk), opacity: 1, offset: .68 }, { transform: T(x2, y2, r0 + sp, kk * .9), opacity: 0 }], { duration: 1700 + Math.random() * 1100, delay: 120 + Math.random() * 520, fill: 'both', easing: 'cubic-bezier(.15,.75,.35,1)' }).finished.then(() => g.remove(), () => g.remove());
    }
    // and the birds that slept in it
    const flock = ['scarlet', 'turq', 'bluegold', 'toucan', 'sun', 'jade']; chirp();
    [[1, 150, 620], [-1, 120, 760], [1, 250, 900], [-1, 260, 1040], [1, 60, 1180], [-1, 40, 1360], ...(n === rows.length ? [[1, 320, 1500], [-1, 330, 1640], [1, 180, 1780], [-1, 200, 1900]] : [])].forEach(([d, up, delay], q) => setTimeout(() => { if (alive()) { if (q % 2) chirp(); fly(flock[(fr.i + q) % 6], { x: bx + d * 14, y: fr.y - 16 }, edge(fr.y - up - 60, d), { ms: 1500 + q * 130, up: up * .5, k0: .2, k1: 1.05 }); } }, delay));
    await wait(1500); if (!alive()) return;
    tree.querySelectorAll('.late').forEach(g => g.classList.remove('late'));
    const mine = birds.find(b => b.r === fr); if (mine) setTimeout(async () => { if (!alive()) return; mine.away = true; await fly(mine.kind, edge(mine.y - 160, mine.d), { x: mine.x, y: mine.y - 18 }, { ms: 1800, up: 10 }); mine.g.style.display = ''; mine.away = false; }, 2600);
    // all open: from here on it is a set of pictures, like the others
    await wait(1800); if (!alive()) return;
    fr.sheets = await Promise.all(fr.sheets.map(async g => { if (g.tagName !== 'svg') return g; const im = new Image(); im.alt = ''; im.className = g.getAttribute('class'); im.style.cssText = g.style.cssText; im.src = g.bake(); try { await im.decode(); } catch { return g; } g.replaceWith(im); return im; }));
    opening = false;
  }
  // turned the phone, or the letters came in late: everything has moved, so dress it again
  let opening = !!fr;
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => { if (!alive()) return ro.disconnect(); if (opening) return; const b = tree.getBoundingClientRect(); if (Math.abs(b.width - W) > 1 || Math.abs(b.height - H) > 2) { ro.disconnect(); dressTree(tree, { still, chirp }); } }); ro.observe(tree); }
  return { burst };
}
