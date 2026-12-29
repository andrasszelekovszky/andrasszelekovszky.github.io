# Kin, sculpted with signed distance fields (the way shader artists model characters):
# every part is a smooth primitive, parts melt into each other with smooth unions, and the
# smile, nostrils and eye sockets are carved out. X points forward (the snout), Y to Kin's
# left, Z up; the ground is z = 0. Units: Kin is about 1.05 tall.
import numpy as np

f32 = np.float32


def v3(*a):
    return np.array(a, dtype=f32)


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def rot_y(ang):
    c, s = np.cos(ang), np.sin(ang)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], dtype=f32)


def ell(p, c, r, R=None):
    q = p - c
    if R is not None:
        q = q @ R  # rows are points: q·R == R^T q
    k0 = np.sqrt(((q / r) ** 2).sum(-1))
    k1 = np.sqrt(((q / (r * r)) ** 2).sum(-1))
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def ball(p, c, r):
    return np.sqrt(((p - c) ** 2).sum(-1)) - r


def rcone(p, a, b, r1, r2):
    # Inigo Quilez's exact round cone: a capsule whose radius goes from r1 to r2
    ba = b - a
    l2 = float(ba @ ba)
    rr = r1 - r2
    a2 = l2 - rr * rr
    il2 = 1.0 / l2
    pa = p - a
    y = pa @ ba
    z = y - l2
    w = pa * l2 - y[..., None] * ba
    x2 = (w * w).sum(-1)
    y2 = y * y * l2
    z2 = z * z * l2
    k = np.sign(rr) * rr * rr * x2
    d3 = (np.sqrt(np.maximum(x2 * a2 * il2, 0)) + y * rr) * il2 - r1
    d1 = np.sqrt(x2 + z2) * il2 - r2
    d2 = np.sqrt(x2 + y2) * il2 - r1
    return np.where(np.sign(z) * a2 * z2 > k, d1, np.where(np.sign(y) * a2 * y2 < k, d2, d3))


# ---------- the parts ----------
CASQUE_R = rot_y(np.radians(-40))
EYE_C = {s: v3(0.475, 0.15 * s, 0.78) for s in (1, -1)}             # turret centres
EYE_N = {s: (lambda n: n / np.linalg.norm(n))(v3(0.7, 1.0 * s, 0.12)) for s in (1, -1)}
EYE_R = 0.106                                                          # turret radius (drawn by the engine)
ZB, RB = 0.03, 0.048                                                   # the branch: centre height, radius
PALM_Z = ZB + RB + 0.01

LEGS = {  # shoulder, elbow, wrist, palm on the branch
    'FL': (v3(0.15, 0.08, 0.37), v3(0.25, 0.165, 0.23), v3(0.25, 0.035, 0.115), v3(0.26, 0, PALM_Z)),
    'FR': (v3(0.15, -0.08, 0.37), v3(0.12, -0.165, 0.23), v3(0.12, -0.035, 0.115), v3(0.13, 0, PALM_Z)),
    'BL': (v3(-0.15, 0.08, 0.36), v3(-0.2, 0.17, 0.25), v3(-0.25, 0.035, 0.115), v3(-0.24, 0, PALM_Z)),
    'BR': (v3(-0.15, -0.08, 0.36), v3(-0.1, -0.17, 0.25), v3(-0.12, -0.035, 0.115), v3(-0.11, 0, PALM_Z)),
}


def bez(a, b, c, d, t):
    return (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d


def tail_path():
    pts, rad = [], []
    # from the rump, an S down to the branch...
    a, b, c, d = v3(-0.2, 0, 0.45), v3(-0.42, 0, 0.5), v3(-0.54, 0, 0.27), v3(-0.5, 0, ZB + RB + 0.05)
    n1 = 16
    for i in range(n1):
        t = i / n1
        pts.append(bez(a, b, c, d, t)); rad.append(0.085 - 0.037 * t)
    # ...then it wraps once and a bit around the branch
    n2 = 30
    for i in range(n2):
        t = i / (n2 - 1)
        ph = t * 2 * np.pi * 1.15
        r = 0.048 - 0.03 * t
        R = RB + r * 0.92
        pts.append(v3(-0.5 - 0.075 * t, R * np.sin(ph), ZB + R * np.cos(ph)))
        rad.append(r)
    return np.array(pts, dtype=f32), np.array(rad, dtype=f32)


TAIL_P, TAIL_R = tail_path()
TOP = lambda x: 0.42 + 0.215 * np.sqrt(max(0.0, 1 - (x / 0.275) ** 2))


def parts(p):
    """Distance to each named group of parts (before carving)."""
    d = {}
    torso = ell(p, v3(0.0, 0, 0.42), v3(0.27, 0.125, 0.215))                      # tall and narrow
    torso = smin(torso, ell(p, v3(0.03, 0, 0.36), v3(0.22, 0.122, 0.16)), 0.07)   # belly
    torso = smin(torso, ell(p, v3(0.16, 0, 0.49), v3(0.15, 0.115, 0.15)), 0.07)   # chest
    spikes = None
    for i in range(13):                                                           # the dorsal crest
        x = 0.2 - i * 0.037
        sz = 1 - abs(i - 4) / 10
        zt = TOP(x)
        sp = rcone(p, v3(x, 0, zt - 0.014), v3(x - 0.014, 0, zt + 0.032 * sz), 0.0135 * sz, 0.004)
        spikes = sp if spikes is None else np.minimum(spikes, sp)
    d['torso'] = smin(torso, spikes, 0.008)

    head = ell(p, v3(0.385, 0, 0.71), v3(0.19, 0.138, 0.168))
    head = smin(head, ell(p, v3(0.57, 0, 0.672), v3(0.145, 0.08, 0.074)), 0.06)     # snout, pointed
    for s in (1, -1):
        head = smin(head, rcone(p, v3(0.47, 0.085 * s, 0.79), v3(0.69, 0.025 * s, 0.705), 0.022, 0.012), 0.03)  # ridges from eye to snout
    head = smin(head, ell(p, v3(0.45, 0, 0.59), v3(0.17, 0.115, 0.078)), 0.06)    # jaw and throat
    cas = ell(p, v3(0.285, 0, 0.915), v3(0.135, 0.04, 0.14), CASQUE_R)
    cas = smin(cas, ell(p, v3(0.2, 0, 1.02), v3(0.065, 0.03, 0.055), CASQUE_R), 0.04)
    head = smin(head, cas, 0.06)                                                   # the casque
    for s in (1, -1):
        head = smin(head, ell(p, v3(0.47, 0.098 * s, 0.845), v3(0.095, 0.035, 0.03)), 0.03)   # brow ridges
        head = smin(head, ell(p, EYE_C[s] - EYE_N[s] * 0.035, v3(0.085, 0.085, 0.088)), 0.035)  # turret bases
    gular = None
    for i in range(8):                                                             # spikes under the chin
        x = 0.58 - i * 0.034
        u = (x - 0.45) / 0.165
        zb = 0.585 - 0.08 * np.sqrt(max(0.0, 1 - u * u))
        sz = 1 - i * 0.07
        g = rcone(p, v3(x, 0, zb + 0.012), v3(x - 0.006, 0, zb - 0.02 * sz), 0.01 * sz, 0.0035)
        gular = g if gular is None else np.minimum(gular, g)
    d['head'] = smin(head, gular, 0.006)

    for k, (s, e, w, palm) in LEGS.items():
        leg = smin(rcone(p, s, e, 0.058, 0.042), rcone(p, e, w, 0.042, 0.032), 0.03)
        foot = ell(p, palm, v3(0.04, 0.03, 0.022))
        for side in (1, -1):                                                       # two mitts hug the branch
            m1 = v3(palm[0] + 0.012 * side, side * (RB + 0.016) * np.sin(np.radians(62)), ZB + (RB + 0.016) * np.cos(np.radians(62)))
            m2 = v3(palm[0] + 0.018 * side, side * (RB + 0.013) * np.sin(np.radians(108)), ZB + (RB + 0.013) * np.cos(np.radians(108)))
            mitt = smin(rcone(p, palm, m1, 0.021, 0.017), rcone(p, m1, m2, 0.017, 0.014), 0.01)
            foot = smin(foot, smin(mitt, ball(p, m2, 0.016), 0.006), 0.012)
        d[k] = smin(leg, smin(rcone(p, w, palm, 0.032, 0.026), foot, 0.015), 0.02)

    tail = None
    for i in range(len(TAIL_P) - 1):
        seg = rcone(p, TAIL_P[i], TAIL_P[i + 1], TAIL_R[i], TAIL_R[i + 1])
        tail = seg if tail is None else smin(tail, seg, 0.01)
    tail = smin(tail, ball(p, TAIL_P[-1], TAIL_R[-1] * 1.05), 0.008)
    d['tail'] = tail
    return d


def body(p):
    d = parts(p)
    s = smin(d['torso'], d['head'], 0.09)
    s = smin(s, d['tail'], 0.05)
    for k in LEGS:
        s = smin(s, d[k], 0.05)
    return s


def surface_point(o, target, f=body):
    """First point where the ray from o through target meets the skin."""
    o = np.asarray(o, f32)
    dirn = np.asarray(target, f32) - o
    dirn /= np.linalg.norm(dirn)
    lo, hi = 0.0, 0.6
    for _ in range(40):
        m = (lo + hi) / 2
        if f((o + dirn * m)[None])[0] < 0:
            lo = m
        else:
            hi = m
    return o + dirn * lo


def smile_curve(n=31):
    o = v3(0.42, 0, 0.64)
    pts = []
    for i in range(n):
        s = -1 + 2 * i / (n - 1)
        g = v3(0.72 - 0.28 * s * s, 0.13 * s, 0.638 + 0.04 * s * s)
        pts.append(surface_point(o, g))
    return np.array(pts, dtype=f32)


SMILE = None
NOSTRILS = None


def carve_setup():
    global SMILE, NOSTRILS
    SMILE = smile_curve()
    o = v3(0.5, 0, 0.67)
    NOSTRILS = np.array([surface_point(o, v3(0.7, 0.026 * s, 0.71)) for s in (1, -1)], dtype=f32)


def dist_polyline(p, pts):
    best = None
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        ba = b - a
        t = np.clip(((p - a) @ ba) / float(ba @ ba), 0, 1)
        d = np.sqrt(((p - a - t[..., None] * ba) ** 2).sum(-1))
        best = d if best is None else np.minimum(best, d)
    return best


def kin(p):
    s = body(p)
    s = smax(s, -(dist_polyline(p, SMILE) - 0.0085), 0.010)          # the smile
    for c in NOSTRILS:
        s = smax(s, -ball(p, c, 0.0085), 0.006)
    return s


def masks(p, n):
    """Per-vertex paint masks, read by the skin shader:
    R belly (lighter), G darker accents (bands, crest, casque rim), B ink (smile, nostrils),
    A light stripes (the flank stripe and the lip stripe)."""
    d = parts(p)
    legs_d = np.minimum.reduce([d[k] for k in LEGS])
    on_head = d['head'] < np.minimum(d['torso'], d['tail']) + 0.02
    on_leg = legs_d < np.minimum(d['torso'], d['tail']) - 0.005
    on_tail = d['tail'] < np.minimum(d['torso'], legs_d) - 0.005
    on_torso = ~on_head & ~on_leg & ~on_tail
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    # underside: belly, throat, inner legs
    belly = np.clip((-n[:, 2] - 0.1) / 0.5, 0, 1) * (z < 0.5)
    throat = np.clip((0.64 - z) / 0.06, 0, 1) * on_head * np.clip((x - 0.3) / 0.08, 0, 1)
    belly = np.maximum(belly, throat)
    belly = np.where(on_leg, belly * 0.5, belly)
    belly = np.where(on_tail, belly * 0.3, belly)
    belly = np.where(on_head & (z < 0.53) & (np.abs(y) < 0.025), belly * 0.15, belly)   # the throat spikes keep his colour
    # dark: irregular vertical bands across body and tail, the spikes, the casque rim
    warp = 0.025 * np.sin(z * 31 + 1.3) + 0.015 * np.sin(z * 57)
    bands = np.clip(np.cos((x + warp + 0.04) * 2 * np.pi / 0.13) * 3.2 - 1.6, 0, 1) * on_torso * np.clip((z - 0.33) / 0.06, 0, 1)
    tail_bands = np.zeros(len(p), f32)
    if on_tail.any():
        seg_len = np.r_[0, np.cumsum(np.linalg.norm(np.diff(TAIL_P, axis=0), axis=1))]
        idx = np.argmin(((p[on_tail, None, :] - TAIL_P[None]) ** 2).sum(-1), axis=1)
        tail_bands[on_tail] = np.clip(np.cos(seg_len[idx] * 2 * np.pi / 0.11) * 3 - 1.5, 0, 1)
    spikes = on_torso * np.clip((z - np.array([TOP(v) for v in x]) + 0.004) / 0.012, 0, 1)
    cas = ell(p, v3(0.285, 0, 0.915), v3(0.135, 0.04, 0.14), CASQUE_R)
    rim = on_head * (cas < 0.02) * np.clip(1 - np.abs(y) / 0.02, 0, 1) * np.clip((z - 0.85) / 0.04, 0, 1)
    gul = on_head * np.clip((0.535 - z) / 0.02, 0, 1) * np.clip(1 - np.abs(y) / 0.02, 0, 1)
    dark = np.clip(np.maximum.reduce([bands * 0.85, tail_bands * 0.8, spikes, rim * 0.8, gul * 0.6]), 0, 1)
    # light stripes: one along the flank, one from the mouth corner back along the jaw
    zc = 0.375 + 0.012 * np.sin(x * 40)
    flank = on_torso * np.clip(1 - np.abs(z - zc) / 0.022, 0, 1) * np.clip((np.abs(y) - 0.07) / 0.03, 0, 1) * np.clip(1 - np.abs(x - 0.0) / 0.25, 0, 1)
    lip = np.zeros(len(p), f32)
    for s in (1, -1):
        c0 = SMILE[0 if s < 0 else -1]
        seg = dist_polyline(p, np.array([c0 + v3(0.0, 0, -0.012), c0 + v3(-0.09, 0.0, -0.05), c0 + v3(-0.19, -0.02 * s, -0.11)], dtype=f32))
        lip = np.maximum(lip, np.clip(1 - seg / 0.016, 0, 1))
    light = np.clip(np.maximum(flank * 1.2, lip * (np.abs(y) > 0.04)), 0, 1) * (1 - belly * 0.7)
    dark = dark * (1 - belly) * (1 - light)
    # ink: the mouth line and the nostrils
    ink = np.clip(1.4 - dist_polyline(p, SMILE) / 0.012, 0, 1)
    for c in NOSTRILS:
        ink = np.maximum(ink, np.clip(1 - np.sqrt(((p - c) ** 2).sum(-1)) / 0.011, 0, 1))
    return np.stack([belly, dark, ink, light], -1).astype(f32)


def build(step=0.0055):
    from skimage.measure import marching_cubes
    carve_setup()
    lo, hi = v3(-0.68, -0.25, -0.05), v3(0.75, 0.25, 1.13)
    xs = np.arange(lo[0], hi[0], step, dtype=f32)
    ys = np.arange(lo[1], hi[1], step, dtype=f32)
    zs = np.arange(lo[2], hi[2], step, dtype=f32)
    vol = np.empty((len(xs), len(ys), len(zs)), f32)
    for i in range(0, len(xs), 16):  # in slabs, to keep memory low
        X, Y, Z = np.meshgrid(xs[i:i + 16], ys, zs, indexing='ij')
        P = np.stack([X, Y, Z], -1).reshape(-1, 3)
        vol[i:i + 16] = kin(P).reshape(X.shape)
    verts, faces, _, _ = marching_cubes(vol, 0.0, spacing=(step, step, step))
    verts = verts.astype(f32) + lo
    return verts, faces.astype(np.int32)


if __name__ == '__main__':
    import time
    t = time.time()
    v, f = build()
    print(len(v), len(f), round(time.time() - t, 1), 's')
    np.savez('/home/claude/kin3d/kin_raw.npz', v=v, f=f)
