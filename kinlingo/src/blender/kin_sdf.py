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
CASQUE_R = rot_y(np.radians(-34))
EYE_C = {s: v3(0.50, 0.168 * s, 0.775) for s in (1, -1)}            # eyeball centres
EYE_N = {s: (lambda n: n / np.linalg.norm(n))(v3(0.85, 1.0 * s, 0.15)) for s in (1, -1)}  # where they look at rest
EYE_R = 0.104

LEGS = {
    'FL': (v3(0.16, 0.12, 0.36), v3(0.22, 0.225, 0.19), v3(0.2, 0.215, 0.055)),
    'FR': (v3(0.16, -0.12, 0.36), v3(0.22, -0.225, 0.19), v3(0.2, -0.215, 0.055)),
    'BL': (v3(-0.15, 0.12, 0.35), v3(-0.24, 0.235, 0.2), v3(-0.21, 0.215, 0.055)),
    'BR': (v3(-0.15, -0.12, 0.35), v3(-0.24, -0.235, 0.2), v3(-0.21, -0.215, 0.055)),
}


def tail_path(n=44):
    pts, rad = [], []
    # from the rump, back and down to the top of the spiral
    a, b = v3(-0.22, 0, 0.43), v3(-0.43, 0, 0.36)
    for i in range(8):
        t = i / 8
        q = a + (b - a) * t
        q[2] += 0.035 * np.sin(np.pi * t)
        pts.append(q)
        rad.append(0.088 - 0.024 * t)
    C = v3(-0.43, 0, 0.21)
    th0, th1 = np.pi / 2, np.pi / 2 + 2 * np.pi * 1.22
    R0, R1 = 0.15, 0.052
    for i in range(n):
        t = i / (n - 1)
        th = th0 + (th1 - th0) * t
        R = R0 + (R1 - R0) * t ** 0.9
        pts.append(v3(C[0] + R * np.cos(th), -0.04 * t, C[2] + R * np.sin(th)))
        rad.append(0.064 - 0.042 * t ** 0.8)
    return np.array(pts, dtype=f32), np.array(rad, dtype=f32)


TAIL_P, TAIL_R = tail_path()


def parts(p):
    """Distance to each named group of parts (before carving)."""
    d = {}
    torso = ell(p, v3(0.0, 0, 0.385), v3(0.265, 0.19, 0.2))
    torso = smin(torso, ell(p, v3(0.04, 0, 0.32), v3(0.235, 0.195, 0.175)), 0.08)   # round belly
    torso = smin(torso, ell(p, v3(0.17, 0, 0.47), v3(0.16, 0.16, 0.16)), 0.08)   # chest
    ridge = None
    for i in range(10):
        x = -0.22 + i * 0.04
        zt = 0.385 + 0.2 * np.sqrt(max(0.0, 1 - (x / 0.275) ** 2)) - 0.004
        r = 0.03 - 0.008 * abs(i - 4.5) / 4.5
        b = ball(p, v3(x, 0, zt), r)
        ridge = b if ridge is None else np.minimum(ridge, b)
    d['torso'] = smin(torso, ridge, 0.025)

    head = ell(p, v3(0.40, 0, 0.70), v3(0.215, 0.185, 0.19))
    head = smin(head, ell(p, v3(0.575, 0, 0.66), v3(0.125, 0.135, 0.098)), 0.06)   # snout
    head = smin(head, ell(p, v3(0.46, 0, 0.575), v3(0.17, 0.155, 0.085)), 0.06)     # jaw and throat
    cas = ell(p, v3(0.3, 0, 0.905), v3(0.12, 0.052, 0.125), CASQUE_R)
    cas = smin(cas, ell(p, v3(0.235, 0, 0.995), v3(0.05, 0.035, 0.05), CASQUE_R), 0.04)
    head = smin(head, cas, 0.06)                                                    # the helmet
    for s in (1, -1):
        head = smin(head, ell(p, v3(0.46, 0.13 * s, 0.84), v3(0.08, 0.045, 0.035)), 0.03)  # brows
        head = smin(head, ell(p, EYE_C[s] - EYE_N[s] * 0.012, v3(0.11, 0.11, 0.112)), 0.04)  # turrets
    d['head'] = head

    for k, (s, e, w) in LEGS.items():
        leg = smin(rcone(p, s, e, 0.07, 0.052), rcone(p, e, w, 0.052, 0.04), 0.03)
        palm = v3(w[0] + 0.015, w[1], 0.034)
        foot = ell(p, palm, v3(0.046, 0.04, 0.026))
        side = 1 if w[1] > 0 else -1
        for ang in (-38, 0, 38):
            a = np.radians(ang)
            dirn = v3(np.cos(a), np.sin(a) * side * 0.9 + 0.25 * side, 0)
            dirn /= np.linalg.norm(dirn)
            tip = palm + dirn * 0.072
            tip[2] = 0.027
            toe = smin(rcone(p, palm, tip, 0.021, 0.015), ball(p, tip, 0.027), 0.01)
            foot = smin(foot, toe, 0.012)
        d[k] = smin(leg, foot, 0.02)

    tail = None
    for i in range(len(TAIL_P) - 1):
        seg = rcone(p, TAIL_P[i], TAIL_P[i + 1], TAIL_R[i], TAIL_R[i + 1])
        tail = seg if tail is None else smin(tail, seg, 0.012)
    tail = smin(tail, ball(p, TAIL_P[-1], TAIL_R[-1] * 1.05), 0.01)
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
    o = v3(0.44, 0, 0.63)
    pts = []
    for i in range(n):
        s = -1 + 2 * i / (n - 1)
        g = v3(0.70 - 0.19 * s * s, 0.175 * s, 0.618 + 0.05 * s * s)
        pts.append(surface_point(o, g))
    return np.array(pts, dtype=f32)


SMILE = None
NOSTRILS = None


def carve_setup():
    global SMILE, NOSTRILS
    SMILE = smile_curve()
    o = v3(0.5, 0, 0.67)
    NOSTRILS = np.array([surface_point(o, v3(0.68, 0.04 * s, 0.715)) for s in (1, -1)], dtype=f32)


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
    for side in (1, -1):                                               # sockets for the eyeballs
        s = smax(s, -ball(p, EYE_C[side] + EYE_N[side] * 0.05, 0.092), 0.012)
    return s


def masks(p, n):
    """Per-vertex paint masks, read by the skin shader:
    R belly (lighter), G darker accents (crest, ridge, bands, spots), B ink (smile, nostrils),
    A blush."""
    d = parts(p)
    head_like = d['head'] < np.minimum(d['torso'], d['tail']) + 0.03
    # underside: the round belly, the throat and the inner side of the legs
    belly = np.clip((-n[:, 2] - 0.05) / 0.55, 0, 1)
    throat = np.clip((0.66 - p[:, 2]) / 0.06, 0, 1) * head_like * np.clip((p[:, 0] - 0.3) / 0.08, 0, 1)
    belly = np.maximum(belly * (p[:, 2] < 0.5), throat)
    legs_d = np.minimum.reduce([d[k] for k in LEGS])
    on_leg = legs_d < np.minimum(d['torso'], d['tail']) - 0.005
    belly = np.where(on_leg, belly * 0.6, belly)
    belly = np.where(d['tail'] < np.minimum(d['torso'], legs_d) - 0.005, belly * 0.35, belly)
    # darker accents
    cas = ell(p, v3(0.3, 0, 0.905), v3(0.12, 0.052, 0.125), CASQUE_R)
    crest = np.clip(1 - np.abs(p[:, 1]) / 0.03, 0, 1) * (cas < 0.02) * np.clip((p[:, 2] - 0.86) / 0.05, 0, 1)
    ridge = np.clip(1 - np.abs(p[:, 1]) / 0.035, 0, 1) * (d['torso'] < d['head']) * (p[:, 2] > 0.55)
    on_torso = (d['torso'] < np.minimum(d['head'], d['tail']) + 0.01) & ~on_leg
    bands = (np.clip(np.cos((p[:, 0] + 0.06) * 2 * np.pi / 0.15) * 3.5 - 1.5, 0, 1) * on_torso
             * np.clip((p[:, 2] - 0.36) / 0.08, 0, 1))
    tp = TAIL_P
    tail_bands = np.zeros(len(p), f32)
    on_tail = d['tail'] < np.minimum(d['torso'], legs_d) - 0.005
    if on_tail.any():
        # bands along the tail, by distance along the path
        seg_len = np.r_[0, np.cumsum(np.linalg.norm(np.diff(tp, axis=0), axis=1))]
        idx = np.argmin(((p[on_tail, None, :] - tp[None]) ** 2).sum(-1), axis=1)
        tail_bands[on_tail] = np.clip(np.cos(seg_len[idx] * 2 * np.pi / 0.13) * 3 - 1.7, 0, 1)
    spots = np.zeros(len(p), f32)
    for c, r in ((v3(0.05, 0.18, 0.50), 0.03), (v3(-0.12, 0.17, 0.47), 0.025), (v3(0.0, -0.18, 0.50), 0.03),
                 (v3(-0.14, -0.17, 0.46), 0.025), (v3(0.33, 0.17, 0.72), 0.02), (v3(0.33, -0.17, 0.72), 0.02)):
        spots = np.maximum(spots, np.clip(1 - np.sqrt(((p - c) ** 2).sum(-1)) / r, 0, 1) * 1.6)
    dark = np.clip(np.maximum.reduce([crest, ridge * 0.9, bands * 0.8, tail_bands * 0.75, np.minimum(spots, 1) * 0.75]), 0, 1)
    dark = dark * (1 - belly)
    # ink: the smile line and the nostrils
    ink = np.clip(1.4 - dist_polyline(p, SMILE) / 0.012, 0, 1)
    for c in NOSTRILS:
        ink = np.maximum(ink, np.clip(1 - np.sqrt(((p - c) ** 2).sum(-1)) / 0.011, 0, 1))
    # blush on the cheeks, just behind the smile corners
    blush = np.zeros(len(p), f32)
    for s in (1, -1):
        c = SMILE[0 if s < 0 else -1] + v3(-0.03, 0.012 * s, 0.03)
        blush = np.maximum(blush, np.clip(1 - np.sqrt(((p - c) ** 2).sum(-1)) / 0.045, 0, 1))
    return np.stack([belly, dark, ink, blush], -1).astype(f32)


def build(step=0.0055):
    from skimage.measure import marching_cubes
    carve_setup()
    lo, hi = v3(-0.72, -0.33, -0.02), v3(0.78, 0.33, 1.12)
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
