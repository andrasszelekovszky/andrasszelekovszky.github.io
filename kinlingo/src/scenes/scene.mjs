// The three tiles of a picture: a café, a street with the city's landmark, an office.
import { INK, P, add, path, poly, line, tube, tube3, X, Y, Z, archX, archY, discX, discY, box, prismX, prismY, loft, cyl, cone, dome, ball, ell, pin, at, strip, slab, origin, lite, dark, mix, W, F } from './iso.mjs';
import * as p from './props.mjs';
import { L } from './landmarks.mjs';
const { K } = p;
const range = (a, b, n) => Array.from({ length: n }, (_, i) => [a + (b - a) * i / n, a + (b - a) * (i + 1) / n]);
const sheen = (x, y0, y1, z0, z1) => poly([[x, y0 + (y1 - y0) * .62, z1], [x, y0 + (y1 - y0) * .4, z1], [x, y0 + (y1 - y0) * .2, z0], [x, y0 + (y1 - y0) * .42, z0]], '#e6effa', 0);
/** a window in a wall that faces x: frame, glass, one bar */
const winX = (x, y0, y1, z0, z1, frame = '#fff', bars = 1) => { X(x, y0, y1, z0, z1, frame, .4, W); const m = 1.8, w = (y1 - y0 - m) / (bars + 1); for (let i = 0; i <= bars; i++) { const a = y0 + m + i * w, b = a + w - m; X(x, a, b, z0 + m, z1 - m, K.glass, .2, F); sheen(x, a, b, z0 + m, z1 - m); X(x, a, b, z0 + m, z1 - m, 'none', .2, F); } };
const doorX = (x, y0, y1, z1, c, glass = true) => { X(x, y0, y1, 0, z1, c, .3, W); const m = 2; if (glass) { X(x, y0 + m, y1 - m, z1 * .42, z1 - m, K.glass, .3, F); sheen(x, y0 + m, y1 - m, z1 * .42, z1 - m); X(x, y0 + m, y1 - m, z1 * .42, z1 - m, 'none', .3, F); X(x, y0 + m, y1 - m, m, z1 * .36, lite(c, .14), .3, 1.1); } else { X(x, y0 + m, y1 - m, m, z1 - m, lite(c, .14), .3, 1.1); } discX(x + .1, y0 + 1.5, z1 * .39, .8, K.yellow, 1); };
/** a striped awning over y0..y1, hung at height z, with a scalloped edge */
const awning = (x, y0, y1, z, [a, b], n = 8, out = 15, drop = 11) => {
  poly([[x, y1, z], [x + out, y1, z - drop], [x + out, y1, z - drop - 4], [x, y1, z - 6]], dark(a, .22));
  range(y0, y1, n).forEach(([u, v], i) => { const c = i % 2 ? b : a; poly([[x, u, z], [x, v, z], [x + out, v, z - drop], [x + out, u, z - drop]], lite(c, .06), F); const e = [[x + out, u, z - drop], [x + out, v, z - drop]]; for (let j = 0; j <= 8; j++) { const t = j * Math.PI / 8, m = (u + v) / 2, r = (v - u) / 2; e.push([x + out, m + r * Math.cos(t), z - drop - 3 - 1.8 * Math.sin(t)]); } poly(e, dark(c, .08), F); });
  line([[x, y0, z], [x, y1, z], [x + out, y1, z - drop], [x + out, y0, z - drop], [x, y0, z]], W);
};
const tiles = (x, y0, y1, z, c = '#5d7391', n = 11, out = 9) => { poly([[x - 5, y1, z], [x + out, y1, z - 5], [x + out, y1, z - 7], [x - 5, y1, z - 2]], dark(c, .2)); poly([[x - 5, y0, z], [x - 5, y1, z], [x + out, y1, z - 5], [x + out, y0, z - 5]], c); for (const [u] of range(y0, y1, n).slice(1)) line([[x - 5, u, z], [x + out, u, z - 5]], 1, lite(c, .45)); poly([[x + out, y0, z - 5], [x + out, y1, z - 5], [x + out, y1, z - 7], [x + out, y0, z - 7]], dark(c, .25)); };
const lantern = (x, y, z, c = K.red, k = 1) => { line([[x, y, z + 6 * k], [x, y, z + 11 * k]], 1.3); at(x, y, z, () => { add(`<g transform="scale(${k})">`); path('M-9 0C-9 -9 9 -9 9 0C9 9 -9 9 -9 0Z', c, W); path('M-3.4 -6.6C-6 -3 -6 3 -3.4 6.6M3.4 -6.6C6 -3 6 3 3.4 6.6', 'none', 1.1); path('M-4 -9H4V-6.4H-4ZM-4 6.4H4V9H-4Z', K.yellow, F); path('M0 9V15', 'none', 2, K.yellow); add('</g>'); }); };
const bulb = (x, y, z) => { line([[x - 5, y, z + 4], [x, y, z + 4], [x, y, z + 2]], 2); dome(x, y, z, 2.6, 3, K.navy, F); ball(x, y, z - .6, 1.4, '#fff6da', 1.1); };
const flowers = (x, y0, y1, z, cols = [K.red, '#fff', K.yellow]) => { box(x, y0, z, 3.4, y1 - y0, 3, K.wood, F); const n = 6; for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + .5) / n; at(x + 1.8, y, z + 3.4, () => { path('M-5 1C-6 -5 6 -5 5 1Z', '#6aa77f', 1.1); add(`<circle cx="0" cy="-4.6" r="2.9" fill="${cols[i % cols.length]}" stroke="${INK}" stroke-width="1.1"/>`); }); } };
const vine = (y0, y1, z, c) => { const pts = range(y0, y1, 7); for (const [i, [u]] of pts.entries()) at(6, u + 3, z - (i % 2 ? 3 : 0), () => { path('M-9 3C-13 -4 -5 -11 1 -8C8 -12 13 -3 8 2C6 8 -5 9 -9 3Z', i % 2 ? '#6aa77f' : '#7db78f', F); for (const [a, b] of [[-4, -2], [3, 1], [1, -5]]) add(`<circle cx="${a}" cy="${b}" r="2.4" fill="${c}" stroke="${INK}" stroke-width=".9"/>`); }); };

/* ---------- the café: a wall with a front of its own style ---------- */
const FRONT = {
  awning(o) { doorX(5.1, 48, 62, 33, o.door || K.wood); winX(5.1, 12, 42, 12, 33, '#fff', 1); awning(5.1, 8, 65, 51, o.cloth || [K.blue, '#ffffff']); },
  // a wooden shop front in one colour, a board above it, small lamps
  shop(o) { const c = o.door || '#2f6f64'; X(5.1, 7, 65, 0, 44, c, 0, W); doorX(5.2, 49, 62, 35, lite(c, .1)); winX(5.2, 11, 45, 11, 35, lite(c, .16), 2); X(5.2, 11, 45, 2, 8.6, lite(c, .1), .3, F); box(5, 5.6, 38, 3, 60.8, 7, c); X(8.1, 22, 50, 40, 43, '#f7ead2', .8, 1.1); for (const y of [16, 36, 56]) bulb(12, y, 45); },
  // shutters, a little awning over the door, flower box
  shutters(o) { const c = o.shutter || '#4f8f73'; doorX(5.1, 49, 61, 32, o.door || K.wood); awning(5.1, 46.4, 63.6, 45, o.cloth || [K.red, '#fff'], 4, 11, 8); winX(5.1, 18, 34, 17, 40, '#fff', 1); for (const [a, b] of [[10.4, 17.4], [34.6, 41.6]]) { X(5.2, a, b, 16.6, 40.4, c, .2, W); for (let i = 1; i < 7; i++) line([[5.2, a + 1.2, 16.6 + i * 3.4], [5.2, b - 1.2, 16.6 + i * 3.4]], 1); } flowers(5, 17, 35, 11.4, o.bloom); },
  // whitewashed: arched door, blue wood, bougainvillea
  island(o) { const c = o.door || '#3f78c2'; X(5.1, 4, 66, 0, 3.4, lite(c, .5), 0, 1.1); archX(5.1, 47, 62, 0, 36, c, W); line([[5.2, 54.5, 0], [5.2, 54.5, 35.6]], 1.1); discX(5.2, 52.6, 15, .8, K.yellow, 1); archX(5.1, 16, 36, 14, 38, '#fff', W); archX(5.2, 18, 34, 16, 36, K.glass, F); line([[5.2, 26, 16], [5.2, 26, 36]], F); for (const [a, b] of [[9, 15.6], [36.4, 43]]) X(5.2, a, b, 14, 33, c, .2, W); vine(8, 64, 55, o.bloom || '#e06a9a'); },
  // Japan: tiled eave, sliding lattice, a curtain over the door, paper lantern
  noren(o) { const c = o.door || '#8a5f45'; X(5.1, 46, 64, 0, 34, '#f4ead6', 0, W); for (const y of [52, 58]) line([[5.2, y, 0], [5.2, y, 34]], 1.1); range(46, 64, 4).forEach(([u, v]) => X(6, u + .3, v - .3, 21, 35.4, o.cloth?.[0] || K.navy, .2, F)); discX(6.1, 55, 28.4, 3.2, '#fff', 1); tube3([[6, 45, 35.8], [6, 65, 35.8]], K.wood, 1.8, 1.2); X(5.1, 8, 41, 9, 35, c, .2, W); range(9.6, 39.4, 8).forEach(([u, v]) => X(5.2, u + .5, v - .5, 11, 33, '#fbf3e2', 0, 1.1)); line([[5.2, 9.6, 22], [5.2, 39.4, 22]], 1.1); tiles(5.1, 3, 67, 49, '#5d7391'); lantern(13, 13, 28, o.lamp || K.red, .9); },
  // China and Korea: a red door, a round window, tiles, two lanterns
  moon(o) { const c = o.door || '#b8433a'; X(5.1, 46, 63, 0, 34, c, .2, W); line([[5.2, 54.5, 0], [5.2, 54.5, 34]], F); for (const y of [52, 57]) discX(5.3, y, 17, 1.3, K.yellow, 1); discX(5.1, 25, 23, 11, o.ring || '#f4ead6', W); discX(5.2, 25, 23, 9, K.glass, F); for (const d of [-3.4, 3.4]) { line([[5.3, 25 + d, 14.8], [5.3, 25 + d, 31.2]], 1.1); line([[5.3, 16.8, 23 + d], [5.3, 33.2, 23 + d]], 1.1); } tiles(5.1, 3, 67, 49, o.tile || '#5d7391'); lantern(13, 10, 28, o.lamp || K.red, .9); lantern(13, 65, 30, o.lamp || K.red, .9); },
  // horseshoe door in a tiled frame, a pointed window, a metal lamp
  keyhole(o) { const t = o.shutter || '#4f9a9a', ks = (y0, y1, z1, f, x) => { const m = (y0 + y1) / 2, r = (y1 - y0) / 2, q = [[m - r * .8, 0], [m + r * .8, 0]]; for (let i = 0; i <= 20; i++) { const a = (-36 + i * 12.6) * Math.PI / 180; q.push([m + r * Math.cos(a), z1 - r + r * Math.sin(a)]); } poly(q.map(([a, b]) => [x, a, b]), f); }; X(5.1, 44, 65, 0, 41, t, 0, W); X(5.2, 45.8, 63.2, 0, 39.2, '#f7ead2', 0, F); ks(47.6, 61.4, 33, o.door || '#8a5a3c', 5.3); line([[5.4, 54.5, 0], [5.4, 54.5, 32.6]], 1.1); archX(5.1, 16, 34, 12, 38, t, W, .3); archX(5.2, 18, 32, 14, 36, '#f7ead2', F, .3); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) discX(5.3, 20.2 + i * 3.2, 17 + j * 3.2, 1, K.glass, .9); lantern(11, 10, 33, K.yellow, .8); X(5.1, 4, 66, 46, 50, t, 0, F); range(4, 66, 16).forEach(([u, v], i) => i % 2 || X(5.2, u + .6, v - .6, 46.8, 49.2, '#f7ead2', .1, .8)); },
  // painted boards, white trim
  timber(o) { const c = o.wall; for (let i = 1; i < 12; i++) line([[5.1, 4, i * 5], [5.1, 66, i * 5]], 1, dark(c, .34)); X(5.1, 46.4, 63.6, 0, 37, '#fff', 0, W); doorX(5.2, 48.4, 61.6, 35, o.door || K.navy); winX(5.1, 11, 38, 12, 36, '#fff', 2); prismY([[5, 41], [16, 37.4], [16, 39.4], [5, 43.4]], 44.6, 65.4, o.roof || '#5d7391'); flowers(5, 11.6, 37.4, 7, o.bloom); },
  // painted tiles all over, stone round the openings
  azulejo(o) { const t = o.shutter || '#4f86c8'; const N = 11, H = 9; for (let i = 0; i < N; i++) for (let j = 0; j < H; j++) { const w = 62 / N, h = 55 / H, y = 4 + i * w + w / 2, z = 3 + j * h + h / 2; poly([[5.1, y - w * .36, z], [5.1, y, z - h * .36], [5.1, y + w * .36, z], [5.1, y, z + h * .36]], (i + j) % 2 ? lite(t, .3) : lite(t, .62), 0); } X(5.2, 45.6, 64, 0, 38, '#f7efe2', 0, W); doorX(5.3, 48, 61.6, 35, o.door || '#3f7f4f'); X(5.2, 12, 40, 9, 38, '#f7efe2', 0, W); winX(5.3, 14, 38, 11.4, 35.6, '#fff', 1); awning(5.1, 10, 42, 49, o.cloth || ['#f0bf4c', '#fff'], 5, 13, 9); },
  // brick, big glass, a round blank sign on an arm
  brick(o) { const c = o.wall; for (let j = 1; j < 15; j++) for (let i = 0; i < 8; i++) { const y = 6 + i * 7.8 + (j % 2) * 3.6; if ((i * 7 + j * 5) % 3 === 0) line([[5.1, y, j * 4], [5.1, Math.min(y + 4.6, 65), j * 4]], 1.2, dark(c, .36)); } doorX(5.1, 48, 62, 35, o.door || '#33507f'); winX(5.1, 10, 42, 9, 35, '#33507f', 2); X(5.1, 8.6, 43.4, 36, 39.6, '#f1e2cb', 0, F); X(5.1, 46.6, 63.4, 36, 39.6, '#f1e2cb', 0, F); line([[5, 9, 52], [15, 9, 52]], 2.4); at(15, 9, 44, () => { path('M0 -14V-9', 'none', 1.4); add(`<circle r="9.6" fill="${o.lamp || K.yellow}" stroke="${INK}" stroke-width="${W}"/>`); path('M-4.4 -3H3V1.4Q3 4.4 0 4.4H-1.6Q-4.4 4.4 -4.4 1.4ZM3 -1.6Q6 -1.8 5.4 .4Q5 2.2 2.8 2', '#fff', F); }); },
};
export const cafe = o => {
  slab(100, o.floor || K.floor, o.rim || K.blue);
  const c = o.wall || '#f3d9bb'; poly([[0, 66, 0], [5, 66, 0], [5, 66, 58], [0, 66, 58]], lite(c, .1)); X(5, 4, 66, 0, 58, c, 0, W); poly([[0, 4, 58], [5, 4, 58], [5, 66, 58], [0, 66, 58]], lite(c, .5));
  FRONT[o.front || 'awning'](o);
  const [a, b] = o.people, glass = o.drink === 'glass';
  p.pot(90, 15, 5.4, o.pot || 'bush', o.clay);
  p.seated(77, 29, { chair: o.chair, ...b, flip: true }); p.table(57, 49, 11.6, 23, o.top || K.white); for (const [x, y] of [[53, 53], [61, 45]]) p.cup(x, y, 24.8, K.white, glass); if (o.plate) { ell(57.4, 48.6, 25.1, 2.8, '#fff', F); o.plate(57.4, 48.6, 25.4); }
  p.seated(38, 68, { chair: o.chair, ...a });
  if (o.by === 'scooter') p.scooter(30, 92, o.bikeCol); else if (o.by === 'pots') p.pot(17, 85, 5.6, o.pot2 || o.pot || 'lavender'); else p.bike(25, 92, o.bikeCol);
  p.bubble(36, -30, 'lines', 57, 49, 58, .84); p.bubble(68, 2, 'heart', 57, 49, 58, .78);
};

/* ---------- the street: landmark, something that drives, a small square ---------- */
export const street = o => {
  slab(100, o.floor || K.sand, o.rim || '#e9cfae');
  if (o.way === 'water') strip(69, 93, '#a9ccf0'); else if (o.way === 'rails') { strip(71, 91, '#eadfcf'); p.rails(75, 87); } else { strip(70, 92, '#dbe3ef'); for (const x of [6, 26]) line([[x, 81, 0], [x + 9, 81, 0]], 2, '#ffffff'); }
  L[o.land]();
  if (o.flag) p.flag(72, 9, 54, p.FLAG[o.flag], 20, 13);
  if (o.trees) o.trees();
  if (o.right) o.right(74, 28);
  if (o.left) o.left(3, 41);
  if (o.way === 'water') for (const [x, y] of [[8, 75], [22, 86], [93, 74], [30, 73]]) at(x, y, 0, () => path('M-7 0q3.5 -3 7 0t7 0', 'none', F, '#6fa3dd'));
  o.ride(72);
  if (o.lamp !== false) p.lamp(20, 95.6, 31, o.lampCol);
};

/* ---------- the office ---------- */
const desk = (c = K.wood) => { const x0 = 37, x1 = 64, y0 = 38, y1 = 63, z = 20; box(x0 + 1.6, y0 + 1.6, 0, 6, y1 - y0 - 3.2, z, c); box(x1 - 9, y0 + 1.6, 0, 7.4, y1 - y0 - 3.2, z, c); for (const k of [6.6, 13.2]) line([[x1 - 9, y1 - 1.6, k], [x1 - 1.6, y1 - 1.6, k]], F); box(x0, y0, z, x1 - x0, y1 - y0, 2, lite(c, .16)); };
const laptop = () => { const z = 22.1; poly([[45, 57, z], [53, 57, z], [53, 47, z], [45, 47, z]], '#c9d6e8', F); poly([[53, 57, z], [53, 47, z], [56, 47, z + 9], [56, 57, z + 9]], '#dfe7f1', F); };
export const office = o => {
  slab(100, o.floor || K.sand, o.rim || K.orange); const c = o.wall || '#f7dfc4', H = 60;
  // two walls meeting at the back, their tops showing how thick they are
  X(4, 4, 93, 0, H, c, 0, W); Y(4, 4, 93, 0, H, lite(c, .34), 0, W); poly([[0, 93, 0], [4, 93, 0], [4, 93, H], [0, 93, H]], lite(c, .2)); poly([[93, 0, 0], [93, 4, 0], [93, 4, H], [93, 0, H]], dark(c, .14));
  poly([[0, 0, H], [93, 0, H], [93, 4, H], [4, 4, H], [4, 93, H], [0, 93, H]], lite(c, .62));
  if (o.window === 'arch') { archX(4.1, 40, 68, 22, 53, '#fff', W); archX(4.2, 42, 66, 24, 51, K.glass, F); sheen(4.2, 44, 62, 24, 40); line([[4.3, 54, 24], [4.3, 54, 51]], F); line([[4.3, 42, 38], [4.3, 66, 38]], F); }
  else if (o.window === 'paper') { X(4.1, 38, 72, 21, 51, '#8a5f45', .2, W); for (const [u, v] of range(39.4, 70.6, 5)) for (const [a, b] of range(22.6, 49.4, 3)) X(4.2, u + .5, v - .5, a + .5, b - .5, '#fdf8ea', 0, 1); }
  else { winX(4.1, 39, 71, 23, 49, '#fff', 1); X(5, 37.6, 72.4, 20.8, 23, '#fff', .3, F); }
  discY(4.1, 33, 43, 8, '#fff', W); discY(4.2, 33, 43, 6.2, '#f4f8fd', 1.1); line([[33, 4.3, 47.6], [33, 4.3, 43], [36.2, 4.3, 41.6]], 2);
  // the cash machine
  const m = o.atm || K.blue, A = 76, B = 91; prismX([[5, 0], [18, 0], [18, 17], [15, 21], [15, 41], [5, 41]], A, B, m); Y(15.1, A + 2, B - 2, 24, 34, '#b9d4f4', .8, F); Y(15.1, A + 2, B - 2, 36, 39, lite(m, .55), .4, 1.1); poly([[A + 2, 18.1, 17], [B - 2, 18.1, 17], [B - 2, 15.1, 20.8], [A + 2, 15.1, 20.8]], lite(m, .5), F); Y(18.1, A + 3, B - 3, 10.4, 12.6, '#33435f', .5, F); Y(18.1, A + 3, B - 3, 4, 7.6, lite(m, .2), .4, 1.1);
  p.pot(13, 84, 5, o.pot || 'leaves', o.clay);
  const [a, b] = o.people; p.seated(70, 30, { office: true, ...b, flip: true }); desk(o.desk); laptop(); poly([[56, 46, 22.2], [62, 46, 22.2], [62, 40, 22.2], [56, 40, 22.2]], '#fff', F); if (o.top) o.top(63, 59, 22);
  p.seated(32, 74, { office: true, ...a }); p.bubble(0, 0, 'lines', 50, 50, 57, .84);
};

/* ---------- what is far away ---------- */
const FAR = 'url(#f)', EDGE = 'url(#e)', SAND = 'url(#s)', RIDGE = 'url(#r)';
const fade = (id, c) => `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`;
export const DEFS = `<defs>${fade('f', '#dfe8f5')}${fade('e', '#a9bbd6')}${fade('s', '#f6e6cd')}${fade('r', '#d9bf98')}</defs>`;
export const BACK = {
  alps: () => { p.hills(742, 150, 92, 104); p.hills(330, 128, 62, 58); },
  hills: () => { for (const [cx, cy, w, h] of [[744, 150, 88, 66], [334, 134, 60, 40]]) { path(`M${cx - w} ${cy}C${cx - w * .7} ${cy - h * .9} ${cx - w * .3} ${cy - h} ${cx - w * .06} ${cy - h * .5}C${cx + w * .14} ${cy - h * 1.3} ${cx + w * .6} ${cy - h * 1.1} ${cx + w} ${cy}Z`, FAR, 1.6, EDGE); } },
  fuji: () => { path('M640 152C680 128 704 92 722 62H752C770 92 798 128 836 152Z', FAR, 1.6, EDGE); path('M722 62H752L762 80L754 77L748 86L739 78L730 87L724 77L713 80Z', '#fff', F, EDGE); },
  dunes: () => { path('M640 150C676 104 702 122 726 128C756 92 790 96 836 150Z', SAND, 1.6, RIDGE); path('M726 128C738 134 746 142 752 150', 'none', 1.4, RIDGE); path('M286 134C306 104 330 100 346 116C360 110 376 118 390 134Z', SAND, 1.6, RIDGE); },
  city: () => { for (const [x, y, hs] of [[660, 152, [38, 66, 50, 84, 58, 72, 34]], [292, 134, [26, 46, 34, 52, 30]]]) { const w = 19; let d = `M${x} ${y}`; hs.forEach((h, i) => { d += `V${y - h}H${x + (i + 1) * w}`; }); path(d + `V${y}Z`, FAR, 1.6, EDGE); hs.forEach((h, i) => { for (let r = 0; r < Math.min(2, Math.floor(h / 15)); r++) for (const q of [.3, .7]) path(`M${(x + (i + q) * w).toFixed(1)} ${y - h + 9 + r * 12}v3.6`, 'none', 2, '#c3d1e6'); }); } },
  roofs: () => { for (const [x, y, hs] of [[654, 152, [44, 62, 50, 72, 46]], [290, 134, [30, 44, 34, 40]]]) { const w = 28; let d = `M${x} ${y}`; hs.forEach((h, i) => { d += `V${y - h}L${x + (i + .5) * w} ${y - h - 14}L${x + (i + 1) * w} ${y - h}`; }); path(d + `V${y}Z`, FAR, 1.6, EDGE); hs.forEach((h, i) => { for (const q of [.32, .68]) path(`M${(x + (i + q) * w).toFixed(1)} ${y - h + 8}v5`, 'none', 2.6, '#c3d1e6'); }); } },
  sea: () => { for (const [x, y, k] of [[742, 118, 1], [334, 104, .8]]) { add(`<g transform="translate(${x} ${y}) scale(${k})">`); path('M-86 30C-60 14 -30 -4 0 6C34 -16 66 6 88 30Z', FAR, 1.6, EDGE); path('M6 -34V-4H30Q24 -24 6 -34Z', '#fff', 1.6, '#a9bbd6'); path('M2 -30V-4H-14Q-10 -20 2 -30Z', '#fff', 1.6, '#a9bbd6'); path('M-18 0H32Q26 10 18 10H-6Q-14 10 -18 0Z', '#fff', 1.6, '#a9bbd6'); add('</g>'); } },
};
export const W0 = 1062, H0 = 404;
export function scene(o) {
  BACK[o.back || 'city'](); p.cloud(720, 32, .8); p.cloud(346, 48, .62); p.cloud(1016, 34, .56);
  // the walk from one place to the next
  const dash = (d, c) => path(d, 'none', 2.4, c, ' stroke-dasharray="7 7"'); dash('M262 338C286 352 296 366 318 366C340 366 350 354 380 336', '#8fb2e6'); dash('M684 336C710 354 722 366 744 366C766 366 776 352 800 338', '#f0b48f');
  origin(160, 186, 1.75); cafe(o.cafe);
  origin(902, 186, 1.75); office(o.office);
  origin(531, 170, 2.05); street(o.street);
}
