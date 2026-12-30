# Kin after a real panther chameleon (the photo András sent): long low body, back arched in the
# middle, thick legs folded close to the body, no black outlines (shading in his own colour),
# white flank patches, a fine crest, and a tail rolled into a tight spiral. Keeps the friendly
# head (and its rig) from the round Kin. Writes the kinCartoon() function for fx.js.
import math, sys
sys.path.insert(0, '/home/claude/kin3d')
import kin2d as K

f = K.f
by, R = K.by, K.R
ytop = lambda x: by(x) - R

TORSO = ("M40 52C48 44 56 41.5 66 41.5C78 41.6 88 46 95 54C98 58 100 62 100.4 66C99 70 96.5 72.5 93 73.6"
         "C86 76 72 77.6 60 77.2C50 76.8 43 74.4 40 70C37.6 64 38 57 40 52Z")
BACK = [((40, 52), (48, 44), (56, 41.5), (66, 41.5)), ((66, 41.5), (78, 41.6), (88, 46), (95, 54)), ((95, 54), (98, 58), (100, 62), (100.4, 66))]


def crest():
    out = []
    for si, sg in enumerate(BACK):
        n = 16 if si < 2 else 6
        for i in range(n):
            t = (i + 0.5) / n
            x, y = K.bez(*sg, t)
            dx, dy = K.bez_d(*sg, t)
            L = math.hypot(dx, dy); tx, ty = dx / L, dy / L; nx, ny = ty, -tx
            if x < 44: continue
            mid = max(0.0, 1 - abs(x - 68) / 34)
            h = 0.9 + 1.4 * mid
            w = 0.85
            out.append(f"M{f(x - tx * w)} {f(y - ty * w)}L{f(x + nx * h - tx * .3)} {f(y + ny * h - ty * .3)}L{f(x + tx * w)} {f(y + ty * w)}")
    return ''.join(out)


def quad(p0, p1, p2, t):
    u = 1 - t
    return (u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1])


def limb(sh, el, wr, w0, we, w1, bend=0.12):
    """A muscular limb as one filled shape: thick at the shoulder, an elbow, thinner to the wrist."""
    c1 = ((sh[0] + el[0]) / 2 + (el[1] - sh[1]) * bend, (sh[1] + el[1]) / 2 - (el[0] - sh[0]) * bend)
    c2 = ((el[0] + wr[0]) / 2 - (wr[1] - el[1]) * bend * 0.7, (el[1] + wr[1]) / 2 + (wr[0] - el[0]) * bend * 0.7)
    pts, ws = [], []
    for i in range(13):
        t = i / 12; pts.append(quad(sh, c1, el, t)); ws.append(w0 + (we - w0) * t)
    for i in range(1, 13):
        t = i / 12; pts.append(quad(el, c2, wr, t)); ws.append(we + (w1 - we) * t ** 0.8)
    L, Rr = [], []
    for i, (x, y) in enumerate(pts):
        a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1
        nx, ny = -dy / l, dx / l; w = ws[i] / 2
        L.append((x + nx * w, y + ny * w)); Rr.append((x - nx * w, y - ny * w))
    d = f"M{f(L[0][0])} {f(L[0][1])}" + ''.join(f"L{f(x)} {f(y)}" for x, y in L[1:])
    d += f"A{f(ws[-1] / 2)} {f(ws[-1] / 2)} 0 0 1 {f(Rr[-1][0])} {f(Rr[-1][1])}"
    d += ''.join(f"L{f(x)} {f(y)}" for x, y in reversed(Rr[:-1]))
    d += f"A{f(ws[0] / 2)} {f(ws[0] / 2)} 0 0 1 {f(L[0][0])} {f(L[0][1])}Z"
    hl = "M" + " L".join(f"{f(x)} {f(y)}" for x, y in L[1:20])
    return d, hl


def leg(sh, el, px, far, w0, we, w1):
    wr = (px, ytop(px) + (0.4 if far else 1.6))
    d, hl = limb(sh, el, wr, w0, we, w1)
    g = 'klf${id}' if far else 'kl${id}'
    o = f'<path class="leg3" d="{d}" fill="url(#{g})"/>'
    if not far:
        o += f'<path class="leg3h" d="{hl}" stroke-width=".9"/>'
    return f'<g class="leg3g{" far" if far else ""}">' + o + K.foot(px, far) + '</g>'


def tail():
    C = (104.6, 107.4); start = (110.6, 99.4)
    R0 = math.hypot(start[0] - C[0], start[1] - C[1]); th0 = math.atan2(start[1] - C[1], start[0] - C[0])
    pts = []
    N = 140
    for i in range(N + 1):
        t = i / N; th = th0 + t * 2 * math.pi * 2.4; Rr = R0 * (1 - t) ** 0.8 + 0.8 * t
        pts.append((C[0] + Rr * math.cos(th), C[1] + Rr * math.sin(th)))
    parts = [("M97.4 63.6C104.4 64.4 109.6 70 110.6 77.4C111.6 85 111.2 93 110.6 99.4", 7.4)]
    ns = 9
    for k in range(ns):
        q = pts[k * N // ns:(k + 1) * N // ns + 1]
        parts.append(("M" + " L".join(f"{f(x)} {f(y)}" for x, y in q), 5.6 - 3.4 * k / (ns - 1)))
    o = '<g class="tailg"><ellipse class="cshadow" cx="112.4" cy="96.6" rx="3.2" ry="4.6"/>'
    o += ''.join(f'<path class="tl2" d="{d}" stroke-width="{f(w)}"/>' for d, w in parts)
    o += ''.join(f'<path class="tl2b" d="{d}" stroke-width="{f(w)}" stroke-dasharray="1.8 3.4"/>' for d, w in parts)
    o += f'<path class="tl2h" d="{parts[0][0]}" stroke-width="1.3"/></g>'
    return o


def body():
    return f'''<g class="lower">
      <path class="skin2" d="{TORSO}" fill="url(#kb${{id}})"/>
      <g clip-path="url(#kc${{id}})">
        <path class="kbands" d="M52 40C53 52 54.6 64 55.6 80L58.4 80C58 64 57.6 52 57.6 40ZM63.6 39C64.4 52 65.4 64 66.6 80L69 80C69 64 69 52 69.6 39ZM75 39C75.8 51 76.6 63 77.8 79L80.2 79C80.2 63 80.6 51 81.4 40ZM86 43C86.8 53 87.6 62 88.6 76L90.8 75C90.6 62 90.8 53 91.6 45Z"/>
        <path class="kflank" d="M44 60.6C56 58 72 57.4 97 59.4" stroke-width="3.4" pathLength="100" stroke-dasharray="6 5 9 6 4 5 11 6 7 5 8 30"/><path class="kflank" d="M45 61.6C57 59.4 72 59 96 60.8" stroke-width="2" pathLength="100" stroke-dasharray="0 9 5 8 7 9 4 8 6 9 5 40" opacity=".8"/>
        <g class="kspots"><circle cx="55" cy="49" r="1.1"/><circle cx="70" cy="47" r=".9"/><circle cx="83" cy="51" r="1"/><circle cx="62" cy="69" r=".9"/><circle cx="77" cy="68" r="1"/><circle cx="90" cy="64" r=".8"/><circle cx="48" cy="66" r=".8"/></g>
        <path d="{TORSO}" fill="url(#kg${{id}})"/>
        <path class="krim2" d="M44 50C52 44 60 42.2 67 42.2C77 42.2 86 46 92 52" stroke-width="1.4"/>
      </g>
      <path class="kcrest2" d="{crest()}"/>
    </g>'''


def fn(old_seg):
    import re
    waves = re.search(r'<g class="waves".*?</g>', old_seg, re.S).group(0)
    branch = re.search(r'<g class="branch3">.*?</g>', old_seg, re.S).group(0)
    leaves = old_seg[old_seg.index('<g class="leaves">'):old_seg.index('<ellipse class="bshadow"')].rstrip()
    spark = re.search(r'<g class="spark".*?</g>', old_seg, re.S).group(0)
    dots = re.search(r'<g class="dots".*?</g>', old_seg, re.S).group(0)
    FL = leg((59, 64), (64.6, 80.6), 58, True, 6.4, 4.8, 3.2)
    FH = leg((85, 63), (79, 80.8), 78, True, 6.8, 5, 3.2)
    NL = leg((48.5, 61.5), (55.8, 80.2), 46, False, 8, 5.8, 3.8)
    NH = leg((88, 60.5), (80.8, 80.6), 89, False, 8.6, 6, 3.8)
    defs = f'''<defs><clipPath id="kc${{id}}"><path d="{TORSO}"/></clipPath>
    <linearGradient id="kb${{id}}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 70%, #000)"/><stop offset=".3" style="stop-color:var(--kc)"/><stop offset=".72" style="stop-color:color-mix(in srgb, var(--kc) 80%, var(--kbelly))"/><stop offset="1" style="stop-color:var(--kbelly)"/></linearGradient>
    <linearGradient id="kl${{id}}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 92%, #fff)"/><stop offset=".45" style="stop-color:var(--kc)"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--kc) 70%, #000)"/></linearGradient>
    <linearGradient id="klf${{id}}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb, var(--kc) 78%, #000)"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--kc) 58%, #000)"/></linearGradient>
    <pattern id="kg${{id}}" width="1.9" height="1.65" patternUnits="userSpaceOnUse" patternTransform="rotate(8)"><circle cx=".5" cy=".5" r=".55" fill="#fff" fill-opacity=".14"/><circle cx="1.45" cy="1.3" r=".55" fill="#fff" fill-opacity=".1"/><circle cx=".55" cy=".62" r=".6" fill="none" stroke="#000" stroke-opacity=".09" stroke-width=".22"/></pattern></defs>'''
    return f'''function kinCartoon(cls = 'idle') {{
  const id = `c${{++kinSeq}}`;
  return `<svg class="kin ${{cls}}" viewBox="0 0 120 120" aria-hidden="true">
  {defs}
  {waves}
  <g class="bd">
    <ellipse cx="60" cy="114" rx="46" ry="4.5" fill="var(--line)"/>
    {branch}
    {leaves}
    <ellipse class="bshadow" cx="70" cy="91" rx="28" ry="2.4"/>
    <g class="sway">{tail()}
    <g class="farlegs">{FL}{FH}</g>
    {body()}
    <g class="nearlegs">{NH}</g>
    <g transform="translate(-3 -2) scale(1)">${{headSVG(MOOD_T(cls))}}</g>
    <g class="nearlegs">{NL}</g></g>
  </g>
  {spark}
  {dots}
  </svg>`;
}}'''


if __name__ == '__main__':
    p = '/home/claude/andrasszelekovszky.github.io/kinlingo/js/fx.js'
    s = open(p).read()
    a = s.index("function kinCartoon("); b = s.index("\n}\n", a) + 2
    new = fn(s[a:b])
    s = s[:a] + new + s[b:]
    open(p, 'w').write(s)
    print('ok', len(new))
