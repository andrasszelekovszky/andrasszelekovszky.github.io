/**
 * Belt: phrase cards, folded like little tents, ride a conveyor out of one
 * hood, under a reading gate, and into the other. The belt never stops; the
 * pointer over it slows it right down so one card can be read, and the card
 * nearest the pointer takes the bright edge. At rest the gate is bright.
 * The slider is how slow the belt gets under the pointer, as a share of its pace.
 */
const {
  Cam, clamp, fit, poly, prism, proj, rings, seg, unproj, spring, stepS, reducedMotion,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const BL = 210, BW = 30, ZB = 10, H0 = 36, H1 = BL - 36, GX = 118, N = 6, GAP = 26, PACE = 16, CW = 7, CH = 11;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let slow = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-4, -6, 0], [BL + 4, BW + 6, 0], [BL, -6, 0], [0, BW + 6, 0], [GX, -6, 40], [0, 0, 30], [BL, BW, 30]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);

  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => { const s = solid(g); const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, () => true, o, i, z0, z1)); return s; };
  // the belt's frame, then its moving slats
  const frame = solid(g); { const [o, i] = rings(0, 0, BL, BW, 9, 1.6); put(frame, prism(P, (q) => q.nu + q.nv > -0.2, o, i, 2, ZB)); }
  const slats = mk("path", { class: "nf lo" }, g);
  box(4, 2, H0, BW - 2, ZB, 30, 6, 1.4); // the far hood the cards come out of
  box(GX - 3, -6, GX + 3, -2, 0, 40, 2, 0.8);

  const cards = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    const back = mk("path", { class: "lo" }, grp), face = mk("path", { class: "sil" }, grp), rule = mk("path", { class: "nf lo" }, grp);
    const dots = Array.from({ length: k + 1 }, () => mk("circle", { r: 0.8, class: "dot off" }, grp));
    cards.push({ k, grp, back, face, rule, dots });
  }
  box(H1, 2, BL - 4, BW - 2, ZB, 30, 6, 1.4); // the hood they go into
  box(GX - 3, BW + 2, GX + 3, BW + 6, 0, 40, 2, 0.8);
  const bar = box(GX - 3, -6, GX + 3, BW + 6, 36, 41, 2, 0.8); // the reading gate's bar
  bar.sil.classList.add("hi");

  const rate = spring(1);
  let phase = GAP * 0.4, over = null, act = -1;

  function drawCard(c, x) {
    const xa = clamp(x - CW, H0, H1), xb = clamp(x + CW, H0, H1), xr = clamp(x, H0, H1);
    const vis = xb - xa > 0.5;
    if (!vis) { for (const el of [c.back, c.face, c.rule]) el.setAttribute("d", ""); c.dots.forEach((el) => el.setAttribute("r", 0)); return; }
    c.dots.forEach((el) => el.setAttribute("r", 0.8));
    const ya = 5, yb = BW - 5, z = ZB, top = ZB + CH;
    c.back.setAttribute("d", poly([P(xa, ya, z), P(xr, ya, top), P(xr, yb, top), P(xa, yb, z)]));
    c.face.setAttribute("d", poly([P(xr, ya, top), P(xb, ya, z), P(xb, yb, z), P(xr, yb, top)]));
    const m = (xr + xb) / 2, zz = (top + z) / 2;
    c.rule.setAttribute("d", seg(P(m, ya + 4, zz + 1.4), P(m, yb - 4, zz + 1.4)));
    c.dots.forEach((el, j) => place(el, P(m + 1.2, ya + 5 + j * 3.2, zz - 2)));
  }

  const B = register(stage, (dt) => {
    stepS(rate, dt);
    if (!reducedMotion()) phase = (phase + rate.x * PACE * dt) % (GAP * N);
    let d = "";
    for (let x = (phase % 12) + H0; x < H1; x += 12) d += seg(P(x, 3, ZB), P(x, BW - 3, ZB));
    slats.setAttribute("d", d);
    const xs = cards.map((c) => H0 - 2 * CW + ((phase + c.k * GAP) % (GAP * N)));
    cards.forEach((c, i) => drawCard(c, xs[i]));
    if (over) {
      let b = -1, bd = 1e9;
      xs.forEach((x, i) => { const dd = Math.abs(x - over[0]); if (x > H0 && x < H1 && dd < bd) { bd = dd; b = i; } });
      if (b !== act) {
        act = b;
        cards.forEach((c, i) => c.face.classList.toggle("hi", i === b));
        bar.sil.classList.toggle("hi", b < 0);
        read.textContent = b < 0 ? "rest" : `card ${cards[b].k + 1}`;
      }
    }
    return !reducedMotion() || stepS(rate, 0);
  });
  bag.add(B.unregister);

  function aim(p) {
    const w = p && unproj(C, p[0], p[1], ZB);
    over = w && w[0] > H0 - 10 && w[0] < H1 + 10 && w[1] > -12 && w[1] < BW + 12 ? w : null;
    rate.t = over ? slow : 1;
    if (!over && act !== -1) { act = -1; cards.forEach((c) => c.face.classList.remove("hi")); bar.sil.classList.add("hi"); read.textContent = "rest"; }
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { slow = v; if (over) rate.t = v; }, destroy: bag.dispose };
}

hairline({
  name: "belt",
  means: "Phrase cards ride a belt under a reading gate; the pointer slows the belt so one card can be read.",
  rules: [1, 4, 7, 8],
  range: [0.04, 0.12, 0.3],
  tour: [[170, 150], [215, 175], [255, 196], null],
  mount,
});
