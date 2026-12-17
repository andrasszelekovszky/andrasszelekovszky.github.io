/**
 * Train: a sentence as a little train on its rails, an engine pulling four
 * wagons, one wagon a word. The pointer picks the wagon nearest it along the
 * row; the couplings on either side of it stretch open, the wagons riding away
 * from it in turn, so the chosen word stands apart with its bright outline.
 * At rest the train is coupled up and wagon 2, the verb's place, is bright.
 * The slider is how far the couplings open, in world units.
 */
const {
  Cam, circ, facing, fit, poly, prism, proj, rings, ringAt, seg, open,
  tdone, tset, tval, tween, disposer, mk, place, pointer, put, register, solid,
} = HL;

const L = 34, LE = 42, G = 5, Y0 = 2, Y1 = 17, WR = 4.4, WZ = 4.6, ZB = 6, ZT = 20;
// back to front along x: wagons 4, 3, 2, 1, then the engine
const CARS = [4, 3, 2, 1, 0];
const X = []; { let x = 0; for (const k of CARS) { X.push(x); x += (k ? L : LE) + G; } }
const END = X[4] + LE;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const C = Cam(45, 0.5, 1.5);
  const span = 2 * 18 * 2;
  fit(C, [[-span / 2 - 14, Y0 - 4, 0], [END + span / 2 + 14, Y1 + 4, 0], [-span / 2, Y0, ZT + 14], [END + span / 2, Y1, ZT + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // rails and sleepers, under everything
  let d = "";
  for (let x = -span / 2 - 10; x <= END + span / 2 + 10; x += 9) d += seg(P(x, Y0 - 3, 0), P(x, Y1 + 3, 0));
  mk("path", { class: "nf lo", d }, g);
  mk("path", { class: "nf", d: open([P(-span / 2 - 14, Y0, 0), P(END + span / 2 + 14, Y0, 0)]) + open([P(-span / 2 - 14, Y1, 0), P(END + span / 2 + 14, Y1, 0)]) }, g);

  const cars = CARS.map((k, i) => {
    const grp = mk("g", {}, g);
    const hitch = mk("path", { class: "nf" }, grp);
    const body = solid(grp), parts = k ? [] : [solid(grp), solid(grp)];
    const wheels = [0, 1, 2].slice(0, k ? 2 : 3).map(() => mk("path", { class: "sil" }, grp));
    const hubs = wheels.map(() => mk("circle", { r: 0.9, class: "dot m" }, grp));
    return { k, i, x0: X[i], len: k ? L : LE, body, parts, wheels, hubs, hitch, dx: tween(0), drawn: NaN };
  });

  const wheel = (x, y) => poly(circ(WR, 16).map((q) => P(x + q.u, y, WZ + q.v)));
  function draw(c, dx) {
    if (dx === c.drawn) return;
    c.drawn = dx;
    const x0 = c.x0 + dx, x1 = x0 + c.len;
    if (c.k) {
      const [r, n] = rings(x0, Y0, x1, Y1, 3, 1.2);
      put(c.body, prism(P, front, r, n, ZB, ZT));
    } else {
      // the engine: a long low boiler, a tall cab at the back, a chimney at the front
      const [r, n] = rings(x0 + 13, Y0 + 1.5, x1, Y1 - 1.5, 6, 1.4);
      put(c.body, prism(P, front, r, n, ZB, ZT - 3));
      const [cr, cn] = rings(x0, Y0, x0 + 14, Y1, 3, 1.2);
      put(c.parts[0], prism(P, front, cr, cn, ZB, ZT + 9));
      const ch = circ(2.6, 12).map((q) => ({ ...q, u: q.u + x1 - 8, v: q.v + (Y0 + Y1) / 2 }));
      const chi = circ(1.6, 12).map((q) => ({ ...q, u: q.u + x1 - 8, v: q.v + (Y0 + Y1) / 2 }));
      put(c.parts[1], prism(P, front, ch, chi, ZT - 3, ZT + 6));
      c.body.g.after(c.parts[0].g); c.parts[0].g.after(c.parts[1].g);
    }
    const wx = c.k ? [x0 + 7, x1 - 7] : [x0 + 7, x0 + 21, x1 - 8];
    c.wheels.forEach((el, j) => { el.setAttribute("d", wheel(wx[j], Y1 + 0.5)); place(c.hubs[j], P(wx[j], Y1 + 0.6, WZ)); });
    // the coupling to the car in front: a bar that stretches as the gap opens
    const nx = cars[c.i + 1];
    c.hitch.setAttribute("d", nx ? seg(P(x1, (Y0 + Y1) / 2, 8), P(nx.x0 + tval(nx.dx, performance.now()), (Y0 + Y1) / 2, 8)) : "");
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cars) { c.drawn = NaN; draw(c, tval(c.dx, now)); if (!tdone(c.dx, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // hit: the car whose RESTING centre on screen is nearest the pointer's x, inside a band round the train
  const mid = cars.map((c) => P(c.x0 + c.len / 2, (Y0 + Y1) / 2, ZB));
  function hit([sx, sy]) {
    let b = null, bd = 1e9;
    cars.forEach((c, i) => { const dd = Math.abs(sx - mid[i][0]); if (dd < bd) { bd = dd; b = c; } });
    return b && Math.abs(sy - mid[b.i][1]) < 34 && bd < 30 ? b : null;
  }

  let act = null;
  const lit = (c, on) => { c.body.sil.classList.toggle("hi", on); c.parts.forEach((p) => p.sil.classList.toggle("hi", on)); };
  function setActive(c) {
    if (c === act) return;
    const now = performance.now(), from = (c || act || cars[2]).i;
    act = c;
    for (const q of cars) {
      const off = !c || q === c ? 0 : q.i < c.i ? -gap * (1 + (c.i - q.i - 1) * 0.35) : gap * (1 + (q.i - c.i - 1) * 0.35);
      tset(q.dx, off, now, Math.abs(q.i - from) * 50);
      lit(q, c ? q === c : q.k === 2);
    }
    read.textContent = c ? (c.k ? `wagon ${c.k}` : "engine") : "rest";
    B.wake();
  }
  lit(cars[2], true);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gap = v; const a = act; act = undefined; setActive(a); }, destroy: bag.dispose };
}

hairline({
  name: "train",
  means: "A sentence as a train of word wagons: the wagon under the pointer is uncoupled and stands apart.",
  rules: [1, 2, 4, 9],
  range: [6, 12, 18],
  tour: [[150, 130], [205, 158], [262, 186], null],
  mount,
});
