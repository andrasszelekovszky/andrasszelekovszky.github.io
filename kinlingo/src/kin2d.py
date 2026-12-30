# Kin, drawn as a naturalist illustration in profile (facing left). Generates the SVG markup that
# fx.js uses: gradients and patterns get a per-instance id (written here as @), colours come from
# the CSS variables --kc, --kband, --kstripe, --kbelly so every language has its own Kin.
import math

f = lambda v: f"{v:.2f}".rstrip('0').rstrip('.')


def bez(p0, p1, p2, p3, t):
    u = 1 - t
    return tuple(u**3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t**3 * d for a, b, c, d in zip(p0, p1, p2, p3))


def bez_d(p0, p1, p2, p3, t):
    u = 1 - t
    return tuple(3 * u * u * (b - a) + 6 * u * t * (c - b) + 3 * t * t * (d - c) for a, b, c, d in zip(p0, p1, p2, p3))


# ---------- body outline ----------
BACK = [((43, 59), (47, 50), (56, 45), (68, 44)), ((68, 44), (80, 43), (91, 47), (97, 56))]
TORSO = "M43 59C47 50 56 45 68 44C80 43 91 47 97 56C100.5 61.5 99.4 67.6 95.4 71.6C90 76.6 80 79.8 70 80.6C61.6 81.2 53.6 80.4 48.8 77.8C44.2 75.2 42 68 43 59Z"
HEAD = ("M11.5 63.2C11.4 59.6 15.6 56.6 22.5 53.6C28.4 51 32.6 47.6 36.6 43.6C39.8 40.2 43 36.2 46.4 32.4"
        "C49.6 37.6 52.2 45.4 52.6 53.4C51.4 61 50.6 67.4 48.4 72.6C42.4 75.8 32 75.4 24 72.4C17.6 70.2 12.6 67 11.5 63.2Z")


def crest():
    pts = []
    for seg in BACK:
        for i in range(14):
            t = i / 14
            x, y = bez(*seg, t)
            dx, dy = bez_d(*seg, t)
            L = math.hypot(dx, dy)
            nx, ny = dy / L, -dx / L          # outward (up)
            pts.append((x, y, nx, ny, dx / L, dy / L))
    out = []
    pts = [p for p in pts if 47 < p[0] < 94.5]
    for i, (x, y, nx, ny, tx, ty) in enumerate(pts[::1]):
        mid = 1 - abs(x - 68) / 32
        h = 1.0 + 1.3 * mid
        w = 0.95
        a = (x - tx * w, y - ty * w)
        b = (x + nx * h - tx * 0.35, y + ny * h - ty * 0.35)
        c = (x + tx * w, y + ty * w)
        out.append(f"M{f(a[0])} {f(a[1])}L{f(b[0])} {f(b[1])}L{f(c[0])} {f(c[1])}")
    return ''.join(out)


def gular():
    out = []
    for i in range(9):
        x = 17 + i * 2.7
        # follow the jaw underside
        t = (x - 12) / 37
        y = 67.4 + 6.8 * math.sin(min(1, t) * math.pi / 2) - 0.3
        h = 1.6 - i * 0.08
        out.append(f"M{f(x - 0.9)} {f(y - 0.2)}L{f(x - 0.2)} {f(y + h)}L{f(x + 0.9)} {f(y + 0.1)}")
    return ''.join(out)


# ---------- the branch (centre line, radius) ----------
BR = "M6 100Q60 92 118 98"
R = 5.5


def by(x):
    lo, hi = 0.0, 1.0
    for _ in range(40):
        t = (lo + hi) / 2
        xt = (1 - t) ** 2 * 6 + 2 * t * (1 - t) * 60 + t * t * 118
        lo, hi = (t, hi) if xt < x else (lo, t)
    t = (lo + hi) / 2
    return (1 - t) ** 2 * 100 + 2 * t * (1 - t) * 92 + t * t * 98


def limb(pts, w0, w1, cls):
    """A tapered limb as a filled shape through shoulder, elbow, wrist."""
    L, Rr = [], []
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        if i == 0: dx, dy = pts[1][0] - x, pts[1][1] - y
        elif i == n - 1: dx, dy = x - pts[i - 1][0], y - pts[i - 1][1]
        else: dx, dy = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]
        l = math.hypot(dx, dy); nx, ny = -dy / l, dx / l
        w = (w0 + (w1 - w0) * i / (n - 1)) / 2
        L.append((x + nx * w, y + ny * w)); Rr.append((x - nx * w, y - ny * w))
    d = f"M{f(L[0][0])} {f(L[0][1])}" + ''.join(f"L{f(a)} {f(b)}" for a, b in L[1:])
    e = Rr[-1]
    d += f"Q{f(pts[-1][0] + (pts[-1][0] - pts[-2][0]) * 0.15)} {f(pts[-1][1] + (pts[-1][1] - pts[-2][1]) * 0.15)} {f(e[0])} {f(e[1])}"
    d += ''.join(f"L{f(a)} {f(b)}" for a, b in reversed(Rr[:-1])) + 'Z'
    return f'<path class="{cls}" d="{d}"/>'


def smooth_pts(ctrl, n=10):
    # quadratic through 3 points (shoulder, elbow, wrist) -> polyline
    (x0, y0), (x1, y1), (x2, y2) = ctrl
    out = []
    for i in range(n + 1):
        t = i / n
        if t < 0.5:
            s = t / 0.5; out.append((x0 + (x1 - x0) * s, y0 + (y1 - y0) * s))
        else:
            s = (t - 0.5) / 0.5; out.append((x1 + (x2 - x1) * s, y1 + (y2 - y1) * s))
    return out


def foot(px, far):
    yb = by(px); top = yb - R
    k = 0.88 if far else 1.0
    py = top + (0.4 if far else 1.6)
    o = []
    for i in (-1, 1):
        x = px + i * 1.5 * k
        o.append(f'<path class="toe-o" d="M{f(px)} {f(py)}L{f(x - 0.4)} {f(top + 0.3)}" stroke-width="{f(3.4 * k)}"/><path class="toe tb" d="M{f(px)} {f(py)}L{f(x - 0.4)} {f(top + 0.3)}" stroke-width="{f(2 * k)}"/>')
    o.append(f'<ellipse class="cshadow" cx="{f(px + 1.2)}" cy="{f(yb + 0.8)}" rx="{f(4 * k)}" ry="{f(R - 0.6)}"/>')
    for dx in (-1.15, 1.15):
        x0 = px + dx * k; x1 = x0 + 0.9 * k
        d = f"M{f(x0)} {f(py)}C{f(x0 + 0.6)} {f(yb - 2)} {f(x1 + 0.5)} {f(yb + 1.5)} {f(x1)} {f(yb + R - 0.8)}"
        o.append(f'<path class="toe-o" d="{d}" stroke-width="{f(3.5 * k)}"/><path class="toe" d="{d}" stroke-width="{f(2.2 * k)}"/>')
        o.append(f'<path class="nail" d="M{f(x1 - 0.2)} {f(yb + R - 0.3)}q-.3 1.3-1.5 1.4"/>')
    o.append(f'<ellipse class="palm" cx="{f(px)}" cy="{f(py)}" rx="{f(2.8 * k)}" ry="{f(1.7 * k)}"/>')
    return f'<g class="foot4{" far" if far else ""}">' + ''.join(o) + '</g>'


def leg(ctrl, far, w0, w1):
    (sx, sy), (ex, ey), (wx, wy) = ctrl
    up = f"M{f(sx)} {f(sy)}Q{f((sx + ex) / 2 + (ey - sy) * 0.08)} {f((sy + ey) / 2 - (ex - sx) * 0.08)} {f(ex)} {f(ey)}"
    lo = f"M{f(ex)} {f(ey)}Q{f((ex + wx) / 2 - (wy - ey) * 0.06)} {f((ey + wy) / 2 + (wx - ex) * 0.06)} {f(wx)} {f(wy)}"
    c = 'far' if far else ''
    o = [f'<path class="lgo" d="{up}" stroke-width="{f(w0 + 1.1)}"/><path class="lgo" d="{lo}" stroke-width="{f(w1 + 1.1)}"/>',
         f'<path class="lgi" d="{up}" stroke-width="{f(w0)}"/><path class="lgi" d="{lo}" stroke-width="{f(w1)}"/>',
         f'<circle class="lgk" cx="{f(ex)}" cy="{f(ey)}" r="{f(w1 * 0.62)}"/>']
    if not far:
        o.append(f'<path class="lgh" d="{up}" stroke-width="{f(w0 * 0.28)}" transform="translate(-.5 -.5)"/><path class="lgh" d="{lo}" stroke-width="{f(w1 * 0.26)}" transform="translate(-.45 -.3)"/>')
    return f'<g class="leg2 {c}">' + ''.join(o) + foot(wx, far) + '</g>'


def svg():
    ytop = lambda x: by(x) - R
    FL = leg(((61, 75.5), (66.5, 84.5), (61, ytop(61) + 0.4)), True, 3.6, 2.5)
    FH = leg(((82, 75), (76.5, 84.5), (79, ytop(79) + 0.4)), True, 4, 2.6)
    NL = leg(((52.5, 72), (57.5, 83.2), (48, ytop(48) + 1.6)), False, 4.6, 3)
    NH = leg(((89, 70.5), (83, 83), (90, ytop(90) + 1.6)), False, 5.4, 3.1)
    tail_segs = [("M95 62C102 62.4 108.6 66 110.6 72.4C112.2 77.8 111 85 110.3 92", 7.2, 5),
                 ("M110.3 92C111.8 95 111.8 99.6 109.9 103.3", 5, 4),
                 ("M109.7 103.4C109 107 105.2 108.2 102.8 106.2", 4, 3)]
    tail = ''.join(f'<path class="tl" d="{d}" stroke-width="{w}"/>' for d, w, _ in tail_segs)
    tailb = ''.join(f'<path class="tlb" d="{d}" stroke-width="{w}" pathLength="24" stroke-dasharray=".9 1.5"/>' for d, w, _ in tail_segs)
    tailh = f'<path class="tlh" d="{tail_segs[0][0]}" stroke-width="1.2"/>'
    return f'''<svg class="kin kr @cls" viewBox="0 0 120 120" aria-hidden="true">
  <defs>
    <linearGradient id="kb@" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 62%, #000)"/><stop offset=".32" style="stop-color:var(--kc)"/>
      <stop offset=".7" style="stop-color:color-mix(in srgb, var(--kc) 78%, var(--kbelly))"/><stop offset="1" style="stop-color:var(--kbelly)"/></linearGradient>
    <linearGradient id="kh@" x1="0" y1="0" x2=".25" y2="1">
      <stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 70%, #000)"/><stop offset=".45" style="stop-color:var(--kc)"/>
      <stop offset=".78" style="stop-color:color-mix(in srgb, var(--kc) 70%, var(--kbelly))"/><stop offset="1" style="stop-color:var(--kbelly)"/></linearGradient>
    <radialGradient id="ke@" cx=".38" cy=".32" r=".75">
      <stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 60%, #fff)"/><stop offset=".55" style="stop-color:var(--kc)"/>
      <stop offset="1" style="stop-color:color-mix(in srgb, var(--kc) 55%, #000)"/></radialGradient>
    <linearGradient id="kw@" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b48a5e"/><stop offset=".28" stop-color="#8d6440"/><stop offset=".7" stop-color="#6b4a2e"/><stop offset="1" stop-color="#3f2a19"/></linearGradient>
    <pattern id="kg@" width="1.9" height="1.65" patternUnits="userSpaceOnUse" patternTransform="rotate(8)">
      <circle cx=".5" cy=".5" r=".55" fill="#fff" fill-opacity=".16"/><circle cx="1.45" cy="1.3" r=".55" fill="#fff" fill-opacity=".12"/>
      <circle cx=".55" cy=".62" r=".6" fill="none" stroke="#000" stroke-opacity=".1" stroke-width=".22"/><circle cx="1.5" cy="1.42" r=".6" fill="none" stroke="#000" stroke-opacity=".08" stroke-width=".22"/></pattern>
    <clipPath id="kt@"><path d="{TORSO}"/></clipPath>
    <clipPath id="kc@"><path d="{HEAD}"/></clipPath>
    <linearGradient id="kf@" x1="45" y1="0" x2="52.6" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
    <mask id="km@" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120"><rect width="120" height="50" fill="#fff"/><rect y="49.2" width="120" height="71" fill="url(#kf@)"/></mask>
  </defs>
  <g class="spark" fill="#ffc531" stroke="#161616" stroke-width="2"><path d="M14 10l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M104 6l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M112 54l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></g>
  <g class="bd">
    <ellipse cx="60" cy="114" rx="46" ry="3.5" fill="var(--line)" opacity=".7"/>
    <g class="branch3"><path class="branch" d="{BR}" fill="none" stroke="url(#kw@)" stroke-width="11"/>
      <path d="{BR}" fill="none" stroke="#7a5636" stroke-width="11" opacity=".0"/>
      <path d="{BR}" transform="translate(0 -4.3)" fill="none" stroke="#d9b48a" stroke-width=".9" opacity=".7"/>
      <path class="bark" d="M24 97.5q5-.6 10-1.6M40 95.4q6-.9 9-1.1M70 94.7q7 .1 11 .5M98 96.2q5 .4 9 .9M30 100q4-.8 7-1M84 98.4q5 .2 8 .7M52 97.6q4-.3 7-.4" fill="none" stroke="#4a3020" stroke-width=".8" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="6" cy="100" rx="2.4" ry="5.5" fill="#d2a86f" stroke="#6b4a2e" stroke-width=".9"/><ellipse cx="6" cy="100" rx="1.2" ry="2.8" fill="none" stroke="#a8783f" stroke-width=".6"/><ellipse cx="6" cy="100" rx=".4" ry="1" fill="#a8783f"/>
      <path d="M118 98q2 .2 2 0" fill="none" stroke="#6b4a2e" stroke-width="7" stroke-linecap="round"/></g>
    <g class="leaves"><path class="twig" d="M17 93q-3-6 0-11" fill="none" stroke="#7a5636" stroke-width="2.2" stroke-linecap="round"/>
      <g class="leaf l1"><path d="M17 82q-10-3-12-13 10 1 12 13z" fill="#4f9e35"/><path d="M17 82q-5-6-10-11" fill="none" stroke="#b6dc84" stroke-width=".8"/></g>
      <g class="leaf l2"><path d="M17 86q7-7 16-6-6 9-16 6z" fill="#6cb843"/><path d="M17 86q8-4 14-5" fill="none" stroke="#d2ec9c" stroke-width=".8"/></g>
      <g class="leaf l3"><path d="M14 104q-7 3-8 11 8-2 8-11z" fill="#3f8a2e"/></g>
      <g class="leaf l4"><path d="M113 101q6 5 6 13-7-4-6-13z" fill="#5aa63a"/></g></g>
    <ellipse class="bshadow" cx="70" cy="92.6" rx="27" ry="2.4"/>
    {FL}{FH}
    <g class="tailg"><ellipse class="cshadow" cx="111.8" cy="98.2" rx="3.2" ry="4.8"/>{tail}{tailb}{tailh}</g>
    <g class="torso">
      <path class="ksk" d="{TORSO}" fill="url(#kb@)"/>
      <g clip-path="url(#kt@)">
        <path class="kbands" d="M54 42C55.6 56 56.6 68 57.8 84L60 84C59.6 68 59.6 56 60.4 42ZM65.4 40C66.4 55 67 68 68.4 84L70.2 84C70.4 68 70.8 55 71.8 40ZM77 40C77.6 54 78.4 66 79.6 82L81.4 82C81.6 66 82.2 54 83.2 41ZM88 44C88.8 55 89.6 64 90.8 76L92.4 75C92.4 64 92.8 55 93.6 46Z"/>
        <path class="kstripe" d="M45.5 66.6C58 63.4 76 62.8 99 64.2" fill="none" stroke-width="2.4" pathLength="100" stroke-dasharray="17 3 9 2.5 22 3.5 13 2 30"/>
        <path class="kstripe" d="M50 73.2C62 71.8 78 72.2 94 70.8" fill="none" stroke-width=".9" opacity=".5" pathLength="100" stroke-dasharray="8 4 14 5 10 3 20"/>
        <g class="kspots"><circle cx="60" cy="55" r="1.6"/><circle cx="74" cy="52" r="1.3"/><circle cx="86" cy="56" r="1.5"/><circle cx="66" cy="76" r="1.1"/><circle cx="80" cy="75" r="1.2"/><circle cx="53" cy="60" r="1"/><circle cx="92" cy="66" r="1"/></g>
        <path d="{TORSO}" fill="url(#kg@)"/>
        <path class="krim" d="M46 54C54 47 62 45.4 70 45.2C80 45 90 48.6 96 56" fill="none" stroke-width="1.4"/>
      </g>
      <path class="kcrest" d="{crest()}"/>
      <path class="kout" d="{TORSO}" fill="none" stroke-width=".8"/>
    </g>
    {NH}
    <g class="hd2">
      <g mask="url(#km@)"><path class="ksk" d="{HEAD}" fill="url(#kh@)"/>
      <g clip-path="url(#kc@)">
        <path class="kband2" d="M44 34q3 18 0 40" fill="none" stroke-width="5"/>
        <path class="klip" d="M15.5 66.4C22 68.8 31 69.6 41 69.4" fill="none" stroke-width="1.9"/>
        <path d="{HEAD}" fill="url(#kg@)"/>
        <path class="krim" d="M16 57.6C24 53.4 31 50 37.4 43.6C41 39.8 43.6 36.6 46.2 33.6" fill="none" stroke-width="1.1"/>
      </g></g>
      <path class="kcas" d="M38.2 44.6C41.6 40.8 44 37.4 46.4 33.4M41 47.6C44 44.6 46.6 41.6 48.4 38.6M44.6 51C46.8 48.6 48.6 46.6 50 44.4" fill="none" stroke-width=".6"/>
      <path class="kgul" d="{gular()}"/>
      <path class="kout" d="M48.4 72.6C42.4 75.8 32 75.4 24 72.4C17.6 70.2 12.6 67 11.5 63.2C11.4 59.6 15.6 56.6 22.5 53.6C28.4 51 32.6 47.6 36.6 43.6C39.8 40.2 43 36.2 46.4 32.4C49.4 37.4 51.2 42.6 52 48" fill="none" stroke-width=".8" stroke-linecap="round"/>
      <path class="kmouth" d="M12.3 63.6C18.6 65.2 26 66.4 33.2 65.8C35.4 65.6 37 64.8 38 63.4" fill="none" stroke-width="1.05" stroke-linecap="round"/>
      <ellipse class="knos" cx="15.4" cy="60.1" rx=".75" ry=".55"/>
      <g class="eyeT" transform="translate(33.6 56.2)">
        <circle class="ktur" r="7.6" fill="url(#ke@)"/>
        <g class="kring" fill="none"><circle r="6.2" stroke-width=".5" stroke-dasharray=".7 .5"/><circle r="4.8" stroke-width=".5" stroke-dasharray=".6 .45"/></g>
        <circle class="kout" r="7.6" fill="none" stroke-width=".7"/>
        <g class="apt"><circle class="kapr" r="3"/><circle class="kpup" r="2"/><circle class="kgl" cx="-.7" cy="-.8" r=".6"/>
          <circle class="klid" r="3.15"/></g>
      </g>
    </g>
    {NL}
  </g>
  <g class="dots" fill="var(--brand)"><circle cx="96" cy="12" r="4"/><circle cx="106" cy="12" r="4"/><circle cx="116" cy="12" r="4"/></g>
</svg>'''


if __name__ == '__main__':
    import sys
    s = svg()
    open('/home/claude/kin3d/kin2d.svg.txt', 'w').write(s)
    print(len(s))
