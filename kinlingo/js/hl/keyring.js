/**
 * Keyring: five keys fanned out from a wire ring on the table, each with its
 * own cut. The pointer picks the key whose direction is nearest it, measured
 * round the ring; that key slides out and lifts, and the others swing away
 * from it, staggered by distance, so the chosen key lies clear of the bunch.
 * At rest the fan is uneven and the middle key is bright.
 * The slider is how far the others swing, in degrees.
 */
const {
  Cam, clamp, fillet, fit, poly, proj, rad, unproj,
  tdone, tset, tval, tween, disposer, mk, pointer, register,
} = HL;

const RR = 13, TK = 1.2, OUT = 11, LIFT = 3;
const REST = [6, 27, 50, 70, 96];
const CUTS = [[2.2, 1, 3, 1.6, 2.6], [1.2, 3, 2, 3.2, 1], [3, 2, 1, 2.4, 3.2], [1.6, 2.8, 3.2, 1, 2], [2.6, 1.4, 2.4, 3, 1.4]];

/** Key k's outline in its own (s, t): a round bow with its hole at s = 5, a blade, and its own five cuts. */
function shape(k) {
  const pts = [], a0 = Math.asin(2.6 / 9);
  for (let j = 0; j <= 14; j++) { const th = a0 + (j / 14) * (2 * Math.PI - 2 * a0); pts.push([8 + 9 * Math.cos(th), 9 * Math.sin(th)]); }
  pts.push([50, -2.6], [54, -0.6], [54, 1.2]);
  CUTS[k].forEach((d, j) => { const s = 47 - j * 6; pts.push([s + 2.4, 2.6], [s, 2.6 + d], [s - 2.4, 2.6]); });
  pts.push([20, 2.6], [17.4, 2.6]);
  return fillet(pts, pts.map((_, i) => (i <= 14 ? 0.2 : 0.6)), 2);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let spread = value;
  const C = Cam(45, 0.5, 3.0);
  const far = RR + 49 + OUT, ext = [];
  for (let a = -40; a <= 140; a += 5) ext.push([Math.cos(rad(a)) * far, Math.sin(rad(a)) * far, LIFT + 8]);
  fit(C, ext.concat([[-RR - 4, -RR - 4, 0], [RR + 4, -RR - 4, 0], [-RR - 4, RR + 4, 0]]), 200, 160);
  const P = proj(C);
  const g = mk("g", {}, svg);

  const keys = REST.map((a0, k) => {
    const grp = mk("g", {}, g);
    const back = mk("path", { class: "lo" }, grp), face = mk("path", { class: "sil" }, grp), hole = mk("path", { class: "nf" }, grp);
    return { k, a0, grp, back, face, hole, sh: shape(k), a: tween(a0), o: tween(0), drawn: "" };
  });
  // the wire ring, threaded through every bow: two thin circles, drawn over the keys
  const wire = mk("path", { class: "nf sil" }, g);
  const circle = (r, z, cx = 0, cy = 0) => poly(Array.from({ length: 40 }, (_, j) => P(cx + r * Math.cos((j / 40) * 2 * Math.PI), cy + r * Math.sin((j / 40) * 2 * Math.PI), z)));
  wire.setAttribute("d", circle(RR + 0.8, keys.length * TK + 1.5) + circle(RR - 0.8, keys.length * TK + 1.5));

  function draw(key, ang, o) {
    const id = ang + "," + o;
    if (id === key.drawn) return;
    key.drawn = id;
    const c = Math.cos(rad(ang)), s = Math.sin(rad(ang)), z = (key.k + 1) * TK + (o / OUT) * LIFT;
    const w = (u, t, zz) => { const r = RR + o + u - 5; return P(r * c - t * s, r * s + t * c, zz); };
    key.face.setAttribute("d", poly(key.sh.map(([u, t]) => w(u, t, z))));
    key.back.setAttribute("d", poly(key.sh.map(([u, t]) => w(u, t, z - TK))));
    key.hole.setAttribute("d", poly(Array.from({ length: 16 }, (_, j) => w(5 + 3.2 * Math.cos(j * Math.PI / 8), 3.2 * Math.sin(j * Math.PI / 8), z))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const key of keys) { draw(key, tval(key.a, now), tval(key.o, now)); if (!tdone(key.a, now) || !tdone(key.o, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // hit: the pointer on the table, read as an angle round the ring and matched to the RESTING directions
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 3), r = Math.hypot(x, y);
    if (r < RR - 4 || r > RR + 62) return null;
    const ang = Math.atan2(y, x) * 180 / Math.PI;
    let b = null, bd = 1e9;
    for (const key of keys) { const d = Math.abs(ang - key.a0); if (d < bd) { bd = d; b = key; } }
    return bd < 26 ? b : null;
  }

  let act = null;
  function setActive(key) {
    if (key === act) return;
    const now = performance.now(), from = (key || act || keys[2]).k;
    act = key;
    for (const q of keys) {
      const da = !key || q === key ? 0 : Math.sign(q.k - key.k) * spread * (1 + 0.25 * (Math.abs(q.k - key.k) - 1));
      tset(q.a, q.a0 + da, now, Math.abs(q.k - from) * 45);
      tset(q.o, q === key ? OUT : 0, now, 0);
      q.face.classList.toggle("hi", key ? q === key : q.k === 2);
    }
    // the lifted key is painted last, so it lies over the others; at rest the stack order returns
    if (key) g.insertBefore(key.grp, wire); else keys.forEach((q) => g.insertBefore(q.grp, wire));
    read.textContent = key ? `key ${key.k + 1}` : "rest";
    B.wake();
  }
  keys[2].face.classList.add("hi");

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { spread = v; const a = act; act = undefined; setActive(a); }, destroy: bag.dispose };
}

hairline({
  name: "keyring",
  means: "Five keys fanned from a ring: the key under the pointer slides clear, and the others swing aside.",
  rules: [1, 2, 3, 10],
  range: [6, 14, 24],
  tour: [[300, 190], [215, 240], [140, 230], null],
  mount,
});
