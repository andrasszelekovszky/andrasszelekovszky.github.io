/**
 * Notebook: a phrase notebook with four tabbed sections between two covers.
 * The pointer picks a tab by where it falls along the book's tabbed edge;
 * everything above that section lifts open on its spine, staggered outwards
 * from it, so the chosen section's ruled page is shown and its tab is bright.
 * At rest the cover stands a little ajar and its blank label plate is bright.
 * The slider is the stagger, in ms.
 */
const {
  Cam, clamp, fillet, fit, poly, proj, rad, seg, unproj,
  tdone, tset, tval, tween, disposer, mk, pointer, register,
} = HL;

const W = 112, D = 84, TL = 8, TW = 15, OPEN = 33, AJAR = 9;
// bottom to top: back cover, four sections (tab 4 to tab 1), front cover
const PL = [
  { k: 0, z0: 0, t: 2.2, cover: true },
  { k: 4, z0: 2.2, t: 4, tab: 64 }, { k: 3, z0: 6.2, t: 4, tab: 45 },
  { k: 2, z0: 10.2, t: 4, tab: 26 }, { k: 1, z0: 14.2, t: 4, tab: 7 },
  { k: 0, z0: 18.2, t: 2.2, cover: true },
];
const TOP = 20.4;

/** A plate's outline in its own (u, v): covers overhang the pages; sections carry a tab on the far-from-spine edge. */
function outline(p) {
  if (p.cover) return fillet([[-1, -2], [W + 2, -2], [W + 2, D + 2], [-1, D + 2]], [1.5, 5, 5, 1.5]);
  const a = p.tab;
  return fillet([[0, 0], [W, 0], [W, a], [W + TL, a + 2], [W + TL, a + TW - 2], [W, a + TW], [W, D], [0, D]],
    [1, 3, 1.4, 2.4, 2.4, 1.4, 3, 1]);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.6);
  const lift = TOP + W * Math.sin(rad(OPEN + 12));
  fit(C, [[-4, -4, 0], [W + TL + 4, D + 4, 0], [W + TL, -4, 0], [-4, D + 4, 0], [0, 0, lift], [W * 0.75, D, lift]], 200, 170);
  const P = proj(C);

  const g = mk("g", {}, svg);
  // the table line the book rests on: a shadowless footprint guide, behind everything
  mk("path", { class: "nf dash", d: poly([P(-6, -6, 0), P(W + TL + 6, -6, 0), P(W + TL + 6, D + 6, 0), P(-6, D + 6, 0)]) }, g);

  const plates = PL.map((p, i) => {
    const grp = mk("g", {}, g);
    const back = mk("path", { class: "lo" }, grp), face = mk("path", { class: "sil" }, grp);
    const lines = mk("path", { class: "nf lo" }, grp), tabEl = p.cover ? null : mk("path", { class: "nf" }, grp);
    return { ...p, i, shape: outline(p), back, face, lines, tabEl, a: tween(i === PL.length - 1 ? AJAR : 0), drawn: NaN, hz: TOP };
  });
  // the label plate on the front cover: a real notebook's, left blank
  const label = mk("path", { class: "nf" }, plates[PL.length - 1].lines.parentNode);

  /** Plate p turned th degrees about the spine (x = 0) at hinge height hz. */
  function draw(p, th) {
    if (th === p.drawn && p.hz === p.dh) return;
    p.drawn = th; p.dh = p.hz;
    const s = Math.sin(rad(th)), c = Math.cos(rad(th));
    const w = (u, v, dz) => P(u * c - dz * s, v, p.hz + u * s + dz * c);
    const zt = p.z0 + p.t - p.hz, zb = p.z0 - p.hz;
    p.face.setAttribute("d", poly(p.shape.map(([u, v]) => w(u, v, zt))));
    p.back.setAttribute("d", poly(p.shape.map(([u, v]) => w(u, v, zb))));
    if (p.cover) {
      if (p.i) label.setAttribute("d", poly(fillet([[W * 0.42, D * 0.3], [W * 0.78, D * 0.3], [W * 0.78, D * 0.7], [W * 0.42, D * 0.7]], [2, 2, 2, 2]).map(([u, v]) => w(u, v, zt))));
      p.lines.setAttribute("d", seg(w(5, 0, zt), w(5, D, zt)));
    } else {
      let d = "";
      for (let r = 0; r < 5; r++) d += seg(w(12, 14 + r * 13, zt), w(W - 10, 14 + r * 13, zt));
      p.lines.setAttribute("d", d);
      p.tabEl.setAttribute("d", seg(w(W + 2.5, p.tab + 4, zt), w(W + 2.5, p.tab + TW - 4, zt)));
    }
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of plates) { draw(p, tval(p.a, now)); if (!tdone(p.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // hit: the pointer on the plane at the book's mid height, read against the RESTING book; the band along y picks the tab
  const sections = plates.filter((p) => !p.cover);
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP / 2);
    if (x < -20 || x > W + TL + 30 || y < -12 || y > D + 12) return null;
    return sections.reduce((b, p) => (Math.abs(y - (p.tab + TW / 2)) < Math.abs(y - (b.tab + TW / 2)) ? p : b));
  }

  let act = null;
  function setActive(p) {
    if (p === act) return;
    const now = performance.now(), from = (p || act || plates[PL.length - 1]).i;
    act = p;
    for (const q of plates) {
      const up = p ? q.i > p.i : q.i === PL.length - 1;
      const th = !up ? 0 : p ? OPEN + (q.i - p.i - 1) * 3 : AJAR;
      q.hz = p ? p.z0 + p.t : TOP - 2.2; // hinge on top of the chosen section
      if (!p && q.i === PL.length - 1) q.hz = q.z0;
      tset(q.a, th, now, Math.abs(q.i - from) * stag);
      q.face.classList.toggle("hi", false);
      if (q.tabEl) q.tabEl.classList.toggle("hi", q === p);
    }
    if (p) p.face.classList.add("hi");
    label.classList.toggle("hi", !p);
    read.textContent = p ? `tab ${p.k}` : "rest";
    B.wake();
  }

  // rest: the cover ajar on its own hinge, the top tab bright
  for (const q of plates) q.hz = q.cover && q.i ? q.z0 : TOP;
  label.classList.add("hi");

  bag.add(pointer(stage, { move: (pt) => setActive(hit(pt)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "notebook",
  means: "A phrase notebook with tabbed sections: the tab under the pointer opens the book at its page.",
  rules: [1, 2, 5, 10],
  range: [0, 45, 90],
  tour: [[300, 170], [262, 200], [222, 228], null],
  mount,
});
