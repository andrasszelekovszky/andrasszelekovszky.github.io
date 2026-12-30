// The jungle on the grammar tree. The tree, the ground and every plant come from one painting (see src/jungle):
// the wood stands bare, and each plant is a sheet of its own that grows from the point where it is rooted.
// All places are in the painting's units (it is 672 wide; one unit is --u on the page). Birds are drawn here.
const r1 = v => Math.round(v * 10) / 10;
const P = (...a) => a.map(r1).join(' ');
const path = (d, fill, stroke = '', w = 0, extra = '') => `<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''} ${extra}/>`;
const spline = (p, closed) => {
  const n = p.length, g = i => (closed ? p[(i + n) % n] : p[Math.min(n - 1, Math.max(0, i))]); let d = `M${P(...p[0])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; d += `C${P(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1])}`; }
  return d;
};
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

const SYM = { toucan, macaw, tanager, parrotFly, toucanFly, hummer, flutter };
const BIRDS = {
  scarlet: ['macaw', 'parrotFly', '--bd:#e2352b;--w1:#ffc531;--w2:#1f6fd6'], bluegold: ['macaw', 'parrotFly', '--bd:#1c86d8;--w1:#ffc531;--w2:#0d5a9e'], jade: ['macaw', 'parrotFly', '--bd:#2fb457;--w1:#ff5a4a;--w2:#1a7f8f'],
  toucan: ['toucan', 'toucanFly', '--bd:#1b2733;--w1:#46627c;--w2:#24384a'], sun: ['tanager', 'parrotFly', '--bd:#ffb52e;--w1:#ff6a3a;--w2:#d2452a'], turq: ['tanager', 'parrotFly', '--bd:#25c3c9;--w1:#ffe04a;--w2:#1b6fb8'],
};
const WINGS = ['--p:#2b8ff0;--q:#1b5fc8', '--p:#f3a54a;--q:#d9693a', '--p:#f1dc7a;--q:#e0a94a'];
let laid = false;
function lay() {
  if (laid || !document.body) return; laid = true;
  const d = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML = `<svg width="0" height="0"><defs><linearGradient id="jgBeak"><stop offset="0" stop-color="#ffd23f"/><stop offset=".6" stop-color="#ff8f1f"/><stop offset="1" stop-color="#e2502c"/></linearGradient>${Object.entries(SYM).map(([k, f]) => `<symbol id="jg-${k}" overflow="visible">${f()}</symbol>`).join('')}</defs></svg>`;
  document.body.prepend(d);
}
const use = (n, style = '') => `<use href="#jg-${n}"${style ? ` style="${style}"` : ''}/>`;

/* ---- the painting ---- */
const IMG = n => `img/jungle/${n}.webp?v=9`;
// each plant: width, height, and where its root is on it (0 to 1)
const ART = { clumpA: [248, 170.5, 0.836, 0.792], clumpB: [253.5, 153.5, 0.77, 0.703], clumpC: [146, 103.5, 0.236, 0.698], flower: [25, 24, 0.48, 0.51], clumpBn: [253.5, 153.5, 0.77, 0.703], clumpCn: [146, 103.5, 0.236, 0.698], orchid: [45, 101, 0.561, 0.02], coral: [30, 84, 0.358, 0.033], bromRed: [83.5, 82.5, 0.527, 0.728], star: [56, 50, 0.5, 0.62], bromPink: [56, 57.5, 0.5, 0.643], pine: [39.5, 69, 0.5, 0.203], airA: [54, 58, 0.5, 0.483], airB: [66, 115, 0.5, 0.278], mossA: [44, 72, 0.5, 0.083], mossB: [43.5, 34, 0.494, 0.184], mossC: [36, 71.5, 0.486, 0.084], leavesA: [32.5, 30.5, 0.115, 0.057], leavesB: [31, 32, 0.056, 0.406], leavesC: [38, 37, 0.046, 0.486], leaf: [19.5, 21.5, 0.115, 0.093] };
const FOOT = 1268, JOIN = 200, SECTION = 490, CROWN = 285, KIN = 152;
const u = v => `calc(var(--u) * ${r1(v)})`;
/** Where step number `p` (0 is the first) sits: which side, and the wood under his feet. */
const spot = p => (p === 0 ? { s: -1, x: 255, y: 859 } : p % 2 ? { s: 1, x: 425, y: 600.5 - SECTION * (p - 1) / 2 } : { s: -1, x: 218, y: 364 - SECTION * (p - 2) / 2 });
const sectionsFor = n => Math.max(0, Math.ceil((n - 3) / 2));
const topOf = n => JOIN - SECTION * sectionsFor(n) - CROWN;
const kinBox = (x, y, s) => `left:${u(x - KIN * (s > 0 ? 58 : 62) / 120)};top:${u(y - KIN * .728)};width:${u(KIN)};height:${u(KIN)}`;

/** The tree as HTML. steps: from the first to the last, { id, st, title, sub, aria, color, sign } */
export function treeHTML(steps, kin, icon) {
  const n = steps.length, T = topOf(n), k = sectionsFor(n), H = FOOT - T, at = y => u(y - T), pic = (f, y, h, c = '') => `<img class="jw ${c}" alt="" decoding="async" src="${IMG(f)}" style="top:${at(y)};height:${u(h)}">`;
  const wood = pic('ground', 640, 628) + (k ? pic('top', JOIN - 116 - SECTION * k, 116 + SECTION) + Array.from({ length: k - 1 }, (_, i) => pic('section', JOIN - SECTION * (i + 1), SECTION)).join('') + pic('trunk', JOIN, 810) : pic('small', JOIN - 116, 926));
  const all = steps.every(x => x.st === 'done'), free = kin.replace('<svg ', '<svg data-free ');
  const rows = steps.map((x, p) => {
    const { s, x: X, y } = spot(p), tag = x.st === 'later' ? 'button type="button"' : `a href="#/k/${x.id}"`, end = x.st === 'later' ? 'button' : 'a';
    return `${x.sign ? `<div class="tlev" style="top:${at(y + 153)}"><b>${x.sign[0]}</b><span>${x.sign[1]}</span></div>` : ''}<${tag} class="tb ${s < 0 ? 'left' : 'right'} ${x.st}" data-k="${x.id}" data-i="${p}" data-best="${x.best}" aria-label="${x.aria}" style="--tc:${x.color};top:${at(y - 112)}">
      <span class="tbr" style="${kinBox(X, 112, s)}">${x.st === 'now' ? free : ''}</span>
      <span class="tn"><i>${x.st === 'done' ? icon : p + 1}</i></span><span class="tc"><b>${x.title.replace(/(^|\s)(-\p{L}+,?)/gu, '$1<span class="nb">$2</span>')}</b><small>${x.sub}</small></span></${end}>`;
  }).reverse().join('');
  return `<div class="gtree" data-n="${n}" style="--H:${r1(H)}"><div class="jmist"><i></i></div><div class="jwood" aria-hidden="true">${wood}</div><div class="jlay jgrow" aria-hidden="true"></div><div class="jlay jmask" aria-hidden="true"><div class="jfog"></div></div>
    ${all ? `<span class="ktop tbr right" style="${kinBox(452, 146 - SECTION * k - T, 1)}">${free}</span>` : ''}${rows}<div class="jlay air" aria-hidden="true"></div></div>`;
}

/* ---- what grows on each step: [plant, x, y, size, mirrored, from which score] ---- */
const FIRST = [['clumpC', 172, 846, .86, 1], ['mossB', 238, 849, .84], ['bromPink', 297, 860, .95], ['orchid', 205, 852, .62, 0, 80], ['star', 300, 800, .8, 1]];
const RIGHT = [
  [['clumpC', 516, 566, 1], ['clumpA', 194, 632, 1.05], ['mossA', 158, 636, 1], ['airA', 226, 636, 1], ['star', 273, 548, 1], ['orchid', 96, 632, 1, 0, 80], ['mossB', 470, 594, .7, 1, 95]],
  [['clumpB', 508, 572, .66, 1], ['clumpB', 196, 634, 1.02], ['mossC', 150, 634, .95], ['airB', 214, 634, .84], ['bromPink', 268, 560, 1, 1], ['coral', 92, 628, 1.05, 1, 80], ['airA', 466, 592, .8, 0, 95]],
  [['clumpC', 516, 566, 1.12], ['clumpA', 191, 632, 1.04], ['mossA', 172, 636, .86, 1], ['bromRed', 224, 630, .62], ['star', 271, 552, .9], ['mossB', 110, 624, .9, 0, 80], ['orchid', 474, 600, .66, 1, 95]],
];
const LEFT = [
  [['clumpB', 206, 346, 1], ['clumpA', 496, 402, 1, 1], ['mossB', 238, 356, 1], ['bromPink', 287, 366, 1], ['bromRed', 410, 424, 1], ['mossC', 472, 412, 1], ['airB', 549, 424, 1], ['coral', 594, 416, 1, 0, 80]],
  [['clumpC', 176, 352, 1.12, 1], ['clumpB', 500, 398, 1.1, 1], ['airA', 246, 356, .86], ['star', 304, 340, .84, 1], ['bromPink', 404, 424, 1.25, 1], ['mossA', 480, 412, .92, 1], ['orchid', 572, 418, .9, 1, 80], ['mossB', 540, 418, .9, 0, 95]],
  [['clumpB', 214, 348, .92], ['clumpA', 502, 400, 1.04, 1], ['mossB', 236, 356, .9, 1], ['pine', 380, 330, .8, 1], ['airB', 430, 424, .95], ['mossC', 520, 416, .92, 1], ['coral', 588, 418, .95, 1, 80], ['bromPink', 288, 366, .9, 0, 95]],
];
// what a branch carries before its turn: young leaves on the ends of its twigs, [plant, x, y, size, the way the twig points, x at the foot of the tree]
const BUDS = {
  right: [['leavesC', 76, 612, 1, 214], ['leavesB', 130, 620, .85, 242, 128], ['leavesB', 181.7, 619, .85, 246, 172.7], ['leavesB', 524, 556, .85, -64], ['leavesC', 540, 572, .9, 8]],
  left: [['leavesC', 134, 359, 1, 160], ['leavesB', 160, 383, .85, 158], ['leavesB', 201.7, 338.5, .85, 238, 198.5], ['leavesB', 475, 380, .9, -74, 478], ['leavesB', 548, 388, .95, -8], ['leavesC', 601.5, 393, 1, -58], ['mossC', 470, 414, .5]],
};
// the crown, from the back to the front; the last number says in which order it fills as the tree is climbed
const TOP = [['clumpBn', 372, 56, 1.35, 0, 14], ['leavesC', 68, 162, 1.1, 0, 0, 228], ['leavesB', 98, 206, 1, 0, 1, 176], ['leavesB', 112, 152, .9, 0, 2, 244], ['leavesC', 600, 113, 1.1, 0, 3, -44], ['leavesB', 574, 116, 1, 0, 4, -40], ['leavesB', 526, 170, .9, 0, 5, 26], ['clumpA', 216, 182, 1.16, 0, 6], ['clumpA', 456, 137, 1.16, 1, 7], ['clumpBn', 296, 100, 1.18, 0, 8], ['clumpBn', 376, 94, 1.18, 1, 9], ['clumpCn', 236, 50, 1.4, 0, 15], ['clumpCn', 396, 96, 1.5, 1, 10], ['clumpCn', 324, 110, .95, 0, 11], ['mossB', 186, 180, 1, 0, 12], ['mossA', 128, 189, .72, 0, 13], ['mossB', 484, 140, .9, 1, 13], ['mossC', 548, 143, .7, 1, 13], ['clumpCn', 474, 122, .9, 0, 16], ['flower', 186, 66, 1, 0, 10], ['flower', 369, 90, .85, 1, 11], ['flower', 488, 60, 1, 1, 12], ['flower', 428, 22, .8, 1, 14], ['flower', 272, 40, .85, 0, 15], ['flower', 330, 20, .75, 0, 16]];
const LEAF = new Set(['clumpA', 'clumpB', 'clumpC', 'clumpBn', 'clumpCn']), HANG = new Set(['orchid', 'mossA', 'mossB', 'mossC', 'airB', 'coral']);
const pick = a => a[Math.floor(Math.random() * a.length)];

export function dressTree(tree, { fresh = null, still = false, chirp = () => {}, read = null } = {}) {
  lay();
  const total = +tree.dataset.n, T = topOf(total), one = tree.getBoundingClientRect().width / 672, W = 672 * one, px = v => v * one, Py = y => (y - T) * one;
  const grow = tree.querySelector('.jgrow'), air = tree.querySelector('.air'), fog = tree.querySelector('.jfog'), alive = () => tree.isConnected && air.isConnected;
  const rows = [...tree.querySelectorAll('.tb')].map(el => { const p = +el.dataset.i; return { el, p, ...spot(p), best: +el.dataset.best || 0, id: el.dataset.k, st: el.classList.contains('done') ? 'done' : el.classList.contains('now') ? 'now' : 'later', bits: [] }; });
  if (!rows.length) return null;
  const done = rows.filter(r => r.st === 'done'), fr = rows.find(r => r.id === fresh) || null, share = list => list.length / rows.length;

  /* ---- the plants ---- */
  const plant = (host, [n, x, y, k, flip], dy, cls = '', turn = 0) => {
    const [w, h, ax, ay] = ART[n];
    host.insertAdjacentHTML('beforeend', `<img alt="" class="js ${LEAF.has(n) ? 'leafy' : HANG.has(n) ? 'hang' : 'tuft'} ${flip ? 'flip' : ''} ${cls}" src="${IMG(n)}" style="left:${u(x - w * k * ax)};top:${u(y + dy - h * k * ay - T)};width:${u(w * k)};height:${u(h * k)};transform-origin:${r1(ax * 100)}% ${r1(ay * 100)}%;--d:-${r1((x * 3 + y) % 70 / 10)}s${turn ? `;rotate:${flip ? -turn : turn}deg` : ''}">`);
    const e = host.lastElementChild; e.n = n; return e;
  };
  // a sprig on the end of a twig: it goes on the way the twig points, a little of its own wood over the tip
  const sprig = ([n, x, y, k], dy, cls, way = 0, X = x) => { if (n[0] === 'm') return plant(grow, [n, X, y, k], dy, cls); const a = way * Math.PI / 180, left = Math.cos(a) < 0; return plant(grow, [n, X - Math.cos(a) * 2.5, y - Math.sin(a) * 2.5, k, left ? 1 : 0], dy, cls, left ? 180 - way : way); };
  const listOf = r => { if (!r.p) return FIRST; const j = Math.floor((r.p - 1) / 2), set = r.p % 2 ? RIGHT : LEFT; return set[j % set.length]; };
  for (const r of done) {
    const dy = r.p ? -SECTION * Math.floor((r.p - 1) / 2) : 0;
    // the bough above the last step has no step of its own: it grows with it
    const own = r.p === total - 1 && r.p % 2 ? [...listOf(r), ...listOf({ p: total })] : listOf(r);
    for (const it of own) if (r.best >= (it[5] || 0)) r.bits.push(plant(grow, it, dy, r === fr ? 'bud' : ''));
  }
  // the boughs above the last step wait in young leaf too
  const last = rows.find(r => r.p === total - 1), young = (r, side) => { const j = Math.floor((r.p - 1) / 2); for (const it of BUDS[side]) r.bits.push(sprig(it, -SECTION * j, '', it[4], j ? it[1] : it[5] || it[1])); };
  if (last.p % 2 && last.st !== 'done') young(last, 'left');
  for (const r of rows) if (r.p && (r.st !== 'done' || r === fr)) young(r, r.s > 0 ? 'right' : 'left');
  const crowned = f => 14 + Math.round(f * (TOP.length - 14)), up = -SECTION * sectionsFor(total), was = crowned(share(done.filter(r => r !== fr))), is = crowned(share(done));
  const crown = TOP.filter(it => it[5] < is).map(it => (it[6] === undefined ? plant(grow, it, up, it[5] >= was ? 'bud' : '') : sprig(it, up, it[5] >= was ? 'bud' : '', it[6])));

  /* ---- the mist lies on everything above the last step passed ---- */
  const now = rows.find(r => r.st === 'now'), lifeOf = r => (r ? r.y + (r.p % 2 ? -170 : -150) : FOOT - 420), yNew = now ? lifeOf(now) : T - 400, yOld = fr ? lifeOf(fr) : yNew;
  fog.style.height = u(yNew - T + 420); if (fr && !still) fog.style.transform = `translateY(${r1(px(yOld - yNew))}px)`;
  if (now) { tree.querySelectorAll('.jlight').forEach(e => e.remove()); tree.querySelector('.jwood').insertAdjacentHTML('beforebegin', `<div class="jlight ${fr ? 'late' : ''}" style="left:${u(now.x - 150)};top:${u(now.y - 330 - T)}"></div>`); }

  /* ---- birds, one on every other step passed; now and then a hummingbird or a butterfly ---- */
  const g = (html, cls = '') => { air.insertAdjacentHTML('beforeend', `<svg class="jo ${cls}" viewBox="-70 -70 140 140">${html}</svg>`); return air.lastElementChild; };
  const set = (x, y, dx, dy) => `translate(${r1(x)}px, ${r1(y)}px) scale(${Math.round(dx * 100) / 100}, ${Math.round(dy * 100) / 100})`;
  const wait = ms => new Promise(ok => setTimeout(ok, ms)), size = Math.min(1.25, one / .58);
  const KINDS = ['turq', 'toucan', 'sun', 'scarlet', 'turq', 'bluegold'], birds = [];
  for (const r of done) {
    if (r.p % 2 === 0) {
      const kind = KINDS[r.p / 2 % KINDS.length], k = (BIRDS[kind][0] === 'tanager' ? .86 : .62) * size, b = { r, kind, k, d: 1, x: px(r.x - 6), y: Py(r.y - 6) };
      b.g = g(`<g class="perch" style="--d:-${r.p * 1.3 % 6}s">${use(BIRDS[kind][0], BIRDS[kind][2])}</g><rect class="hit" x="-26" y="-60" width="58" height="62"/>`, 'jbird'); b.g.style.transform = set(b.x, b.y, b.d * k, k); birds.push(b); r.bits.push(b.g);
    } else if (r.p % 4 === 3) { const h = g(`<g class="hover">${use('hummer')}</g>`); h.style.transform = set(px(150), Py(r.y + 128), .52 * size, .52 * size); r.bits.push(h); } else { const h = g(`<g class="wander">${use('flutter', WINGS[r.p % 3])}</g>`); h.style.transform = set(px(520), Py(r.y - 96), .3 * size, .3 * size); r.bits.push(h); }
    if (r === fr) r.bits.at(-1).classList.add('late');
  }
  // along a curve, nose first; k0 and k1 its size at both ends
  async function fly(kind, a, b, { ms = 1500, bow = 60, k0 = .7, k1 = .7 } = {}) {
    if (!alive()) return;
    const e = g(use(BIRDS[kind][1], BIRDS[kind][2]), 'jfly'), q = [a.x + (b.x - a.x) * .35, Math.min(a.y, b.y) - bow], f = [], N = 26, d = b.x >= a.x ? 1 : -1;
    for (let i = 0; i <= N; i++) { const t = i / N, w = 1 - t, x = w * w * a.x + 2 * w * t * q[0] + t * t * b.x, y = w * w * a.y + 2 * w * t * q[1] + t * t * b.y + Math.sin(t * 16) * 2.4, tx = 2 * w * (q[0] - a.x) + 2 * t * (b.x - q[0]), ty = 2 * w * (q[1] - a.y) + 2 * t * (b.y - q[1]), an = Math.max(-38, Math.min(30, Math.atan2(ty, Math.abs(tx) + 30) * 57.3)), k = (k0 + (k1 - k0) * t) * size; f.push({ transform: `translate(${r1(x)}px, ${r1(y)}px) scale(${d}, 1) rotate(${r1(an)}deg) scale(${k.toFixed(3)})` }); }
    try { await e.animate(f, { duration: ms, easing: 'cubic-bezier(.35,.05,.55,.95)', fill: 'both' }).finished; } catch { /* taken off the page */ }
    e.remove();
  }
  const edge = (y, d) => ({ x: d > 0 ? W + 80 : -80, y: Math.max(20, y) });
  for (const b of birds) {
    b.go = async () => { if (b.away || still || b.g.classList.contains('late')) return; b.away = true; b.g.style.visibility = 'hidden'; chirp(); const d = Math.random() < .5 ? 1 : -1, o = { x: b.x, y: b.y - 16 }; await fly(b.kind, o, edge(b.y - 130 - Math.random() * 120, d), { ms: 1500, bow: 40 }); await wait(2600 + Math.random() * 4000); if (!alive()) return; await fly(b.kind, edge(b.y - 170, -b.d), o, { ms: 1700, bow: 10 }); b.g.style.visibility = ''; b.away = false; };
    b.g.querySelector('.hit').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); b.go(); });
  }
  // only what is on the screen moves
  const groups = [...rows.map(r => [r.el, r]), [tree.querySelector('.jwood').children[1], { bits: crown }]];
  if ('IntersectionObserver' in window) {
    const watch = (margin, act) => { const io = new IntersectionObserver(es => { if (!alive()) return io.disconnect(); for (const e of es) act(groups.find(x => x[0] === e.target)[1], e.isIntersecting); }, { rootMargin: margin }); groups.forEach(x => io.observe(x[0])); };
    watch('300px 0px', (r, near) => r.bits.forEach(b => b.classList.toggle('off', !near)));
    if (!still) watch('-20px 0px', (r, seen) => r.bits.forEach(b => b.classList.toggle('on', seen)));
  }
  (async () => { while (!still && alive()) { await wait(6200 + Math.random() * 7500); if (!alive()) return; if (document.hidden) continue; const top = tree.getBoundingClientRect().top, see = birds.filter(b => !b.away && top + b.y > 90 && top + b.y < innerHeight - 90); if (see.length) pick(see).go(); } })();
  // a step that is not open yet: it shakes its head and says what opens it
  // a second tap reads its rule all the same
  tree.querySelectorAll('.tb.later').forEach(el => el.addEventListener('click', () => {
    if (read && el.querySelector('.tlock')) return read(el.dataset.k);
    tree.querySelectorAll('.tlock').forEach(e => e.remove()); const c = el.querySelector('.tc'); if (!still) c.animate([0, -5, 5, -4, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 320, easing: 'ease-out' });
    c.insertAdjacentHTML('beforeend', `<span class="tlock" role="status">Finish step ${el.dataset.i} to open this one${read ? '. Tap again to read the rule' : ''}</span>`); const t = c.lastElementChild; setTimeout(() => t.remove(), read ? 3600 : 2400);
  }));

  /* ---- a step is passed: the mist lifts and its branch comes to life ---- */
  async function burst() {
    if (!fr || !alive()) return;
    const mine = [...fr.bits, ...crown].filter(b => b.classList.contains('bud'));
    if (still) { tree.querySelectorAll('.bud, .late').forEach(e => e.classList.remove('bud', 'late')); fog.style.transform = ''; return; }
    fog.animate([{ transform: fog.style.transform }, { transform: 'translateY(0)' }], { duration: 2100, easing: 'cubic-bezier(.3,.1,.2,1)' }); fog.style.transform = '';
    mine.forEach(b => b.classList.remove('off'));
    mine.sort((a, b) => (LEAF.has(a.n) ? 0 : HANG.has(a.n) ? 1 : 2) - (LEAF.has(b.n) ? 0 : HANG.has(b.n) ? 1 : 2));
    let t = 0; for (const b of mine) {
      const leafy = LEAF.has(b.n), hang = HANG.has(b.n), f = leafy ? [{ transform: 'scale(.04) rotate(-16deg)', opacity: 0 }, { transform: 'scale(.3) rotate(-10deg)', opacity: 1, offset: .16 }, { transform: 'scale(1.07) rotate(2.5deg)', offset: .68 }, { transform: 'scale(.98) rotate(-.8deg)', offset: .85 }, { transform: 'none' }] : hang ? [{ transform: 'scale(.5, .02)', opacity: 0 }, { transform: 'scale(.9, .4)', opacity: 1, offset: .35 }, { transform: 'scale(1, 1.08)', offset: .75 }, { transform: 'none' }] : [{ transform: 'scale(.1) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1.14) rotate(5deg)', opacity: 1, offset: .62 }, { transform: 'none' }];
      b.classList.remove('bud'); b.animate(f, { duration: leafy ? 1150 : hang ? 950 : 620, delay: t, fill: 'backwards', easing: 'cubic-bezier(.3,.7,.3,1)' }); t += leafy ? 240 : 130;
    }
    // leaves and petals shaken loose
    const src = fr.bits.filter(b => LEAF.has(b.n)).map(b => [b.offsetLeft + b.offsetWidth / 2, b.offsetTop + b.offsetHeight / 2, b.offsetWidth]);
    for (let q = 0; q < 46 && src.length; q++) {
      const [cx, cy, w] = src[q % src.length], x0 = cx + (Math.random() - .5) * w * .8, y0 = cy + (Math.random() - .5) * 30, a = -Math.PI * (.1 + .8 * Math.random()), v = 40 + Math.random() * 100, x1 = x0 + Math.cos(a) * v, y1 = y0 + Math.sin(a) * v, x2 = x1 + (Math.random() - .5) * 110, y2 = y1 + 150 + Math.random() * 150, s0 = Math.random() * 360, sp = (Math.random() - .5) * 620, k = (.55 + Math.random() * .75) * size, petal = q % 5 === 4;
      if (petal) air.insertAdjacentHTML('beforeend', `<i class="jpetal" style="background:${pick(['#f6e3a6', '#f0b3c4', '#fff4d8'])}"></i>`); else air.insertAdjacentHTML('beforeend', `<img alt="" class="jbit" src="${IMG('leaf')}">`);
      const e = air.lastElementChild, M = (x, y, r, z) => `translate(${r1(x)}px, ${r1(y)}px) rotate(${r1(r)}deg) scale(${z.toFixed(2)})`;
      e.animate([{ transform: M(x0, y0, s0, .05), opacity: 0 }, { transform: M(x1, y1, s0 + sp * .35, k), opacity: 1, offset: .26, easing: 'ease-in-out' }, { transform: M((x1 + x2) / 2 + 14, (y1 + y2) / 2, s0 + sp * .68, k), opacity: 1, offset: .66 }, { transform: M(x2, y2, s0 + sp, k * .9), opacity: 0 }], { duration: 2100 + Math.random() * 1500, delay: 260 + Math.random() * 900, fill: 'both', easing: 'cubic-bezier(.15,.75,.35,1)' }).finished.then(() => e.remove(), () => e.remove());
    }
    chirp(); const all = done.length === rows.length, home = { x: px(fr.x), y: Py(fr.y - 60) };
    [[1, 170, 700], [-1, 130, 900], [1, 270, 1120], [-1, 250, 1330], ...(all ? [[1, 60, 1500], [-1, 330, 1650], [1, 360, 1800]] : [])].forEach(([d, h, delay], q) => setTimeout(() => { if (alive()) { if (q % 2) chirp(); fly(['turq', 'scarlet', 'sun', 'toucan', 'bluegold', 'jade'][(fr.p + q) % 6], { x: home.x + d * 14, y: home.y }, edge(home.y - h, d), { ms: 1600 + q * 140, bow: h * .4, k0: .16, k1: .8 }); } }, delay));
    await wait(1900); if (!alive()) return; const b = birds.find(z => z.r === fr);
    tree.querySelectorAll('.late').forEach(e => { if (!b || e !== b.g) e.classList.remove('late'); });
    if (b) { await wait(1600); if (!alive()) return; b.away = true; await fly(b.kind, edge(b.y - 170, -b.d), { x: b.x, y: b.y - 16 }, { ms: 1800, bow: 10 }); b.g.classList.remove('late'); b.away = false; }
  }
  return { burst };
}
