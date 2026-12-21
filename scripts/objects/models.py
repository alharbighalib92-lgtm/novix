"""One function per object. Each builds the model and returns anim(u): u runs 0..1 as the visitor scrolls or drags."""
import math, os
from kit import *

sin, cos, pi = math.sin, math.cos, math.pi
rad = math.radians


def ease(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def web(root):
    """A browser window with a globe rolling out of it."""
    g = group(root, (-0.12, 0, 0.1))
    panel(2.3, 1.62, 0.2, 0.2, white(), 0.045, parent=g)
    panel(2.08, 1.14, 0.05, 0.1, ink(), 0.015, parent=g, loc=(0, -0.1, -0.12))
    for i, m in enumerate((violet(), lav(), ink())):
        ball(0.055, m, g, (-0.93 + i * 0.17, -0.1, 0.62), (1, 0.6, 1))
    panel(0.95, 0.1, 0.05, 0.05, lav(), 0.02, parent=g, loc=(0.3, -0.11, 0.62))
    # page content, lifted off the screen
    a = panel(1.0, 0.44, 0.09, 0.08, violet(), 0.025, parent=g, loc=(-0.43, -0.17, 0.16))
    b = [panel(w, 0.075, 0.06, 0.037, white(), 0.02, parent=g, loc=(-0.93 + w / 2, -0.16, z)) for w, z in ((0.8, -0.2), (0.55, -0.34))]
    c = panel(0.36, 0.13, 0.07, 0.065, lav(), 0.025, parent=g, loc=(-0.75, -0.17, -0.52))
    gl = group(root, (0.72, -0.55, -0.42))
    s = ball(0.62, violet(), gl)
    for k in range(3):
        ring(0.628, 0.018, white(), gl, rot=(0, 0, rad(60 * k)))
    for z in (-0.3, 0, 0.3):
        r = math.sqrt(0.628**2 - z * z)
        ring(r, 0.018, white(), gl, (0, 0, z), (rad(90), 0, 0))

    def anim(u):
        gl.rotation_euler = (rad(18), 0, rad(-70 + 140 * u))
        k = sin(pi * u)
        a.location.y = -0.16 - 0.14 * k
        c.location.y = -0.16 - 0.2 * k
    return anim


def bag(m, x, w=1.35, h=1.45, d=0.62, parent=None, loc=(0, 0, 0)):
    g = group(parent, loc)
    t = w * 0.46
    b = w * 0.5
    r = 0.07
    out = [(-b + r, -h / 2), (b - r, -h / 2), (b, -h / 2 + r), (t, h / 2 - 0.02), (t - 0.02, h / 2), (-t + 0.02, h / 2), (-t, h / 2 - 0.02), (-b, -h / 2 + r)]
    shape([out], d, m, 0.035, g)
    panel(t * 1.8, 0.03, d * 0.8, 0.012, ink(), 0.004, parent=g, loc=(0, 0, h / 2 - 0.005))
    hs = []
    for s in (-1, 1):
        p = group(g, (0, s * d * 0.36, h / 2 - 0.05))
        tube([(-0.32, 0, -0.06), (-0.3, 0, 0.3), (0, 0, 0.52), (0.3, 0, 0.3), (0.32, 0, -0.06)], 0.038, white() if s < 0 else lav(), p)
        hs.append(p)
    return g, hs


def shop(root):
    """A shopping bag, a parcel hopping in behind it."""
    g, hs = bag(violet(), 0, parent=root, loc=(0.12, 0, -0.18))
    xmark(0.52, 0.12, ink(), white(), g, (0, -0.36, -0.05))
    b = group(root, (-0.95, -0.42, -0.62))
    box((0.6, 0.6, 0.56), white(), 0.05, b)
    box((0.13, 0.62, 0.58), lav(), 0.02, b)
    c = ball(0.2, lav(), root, (1.02, -0.5, -0.72))
    t = shape([circ(0.19), circ(0.12)], 0.09, chrome(), 0.03, root, (1.0, -0.25, 0.62))

    def anim(u):
        for i, h in enumerate(hs):
            h.rotation_euler = (rad(-14 + 28 * u) * (1 if i else -1), 0, 0)
        b.location.z = -0.62 + 0.3 * sin(pi * u)
        b.rotation_euler = (0, 0, rad(-20 + 50 * u))
        c.location.x = 1.0 + 0.12 * sin(TAU * u)
        t.rotation_euler = (0, 0, rad(-90 + 180 * u))
        t.location.z = 0.62 + 0.1 * sin(TAU * u)
    return anim


def star(r, d, m, bevel=0.05, **kw):
    """Four-pointed spark with curved sides (an astroid with blunted tips)."""
    e, cut, n, pts = 3.4, 0.24, 24, []
    for q in range(4):
        a0 = pi / 2 * q
        for i in range(n + 1):
            t = cut + (pi / 2 - 2 * cut) * i / n
            x, y = r * cos(t) ** e, r * sin(t) ** e
            pts.append((x * cos(a0) - y * sin(a0), x * sin(a0) + y * cos(a0)))
    return shape([pts], d, m, bevel, **kw)


def ai(root):
    """A glass brain: a glowing spark held in glass, with orbits."""
    ball(0.88, glass(), root)
    s = group(root)
    star(0.84, 0.24, mat("spark", "#7a3cff", 0.25, coat=1.0, emit=0.9), 0.03, parent=s)
    star(0.24, 0.12, white(), 0.015, parent=s, loc=(0.36, -0.12, 0.36))
    o1, o2 = group(root), group(root)
    ring(1.14, 0.032, chrome(), o1, rot=(rad(74), 0, 0))
    ring(1.24, 0.02, lav(), o2, rot=(rad(62), 0, 0))
    a, b, c = group(o1, rot=(rad(-16), 0, 0)), group(o2, rot=(rad(-28), 0, 0)), None
    ball(0.13, violet(), a, (1.14, 0, 0))
    ball(0.085, white(), a, (-1.14, 0, 0))
    ball(0.1, ink(), b, (0, -1.24, 0))

    def anim(u):
        s.rotation_euler = (0, rad(-20 + 40 * u), rad(-35 + 70 * u))
        k = 1 + 0.08 * sin(TAU * u)
        s.scale = (k, k, k)
        o1.rotation_euler = (0, rad(24), 0)
        o2.rotation_euler = (0, rad(-32), 0)
        a.rotation_euler = (rad(-16), 0, rad(-60 + 210 * u))
        b.rotation_euler = (rad(-28), 0, rad(-50 + 150 * u))
    return anim


def gear(n, r, d, m, hub, hole=0.34, **k):
    """Involute-looking gear with n teeth, pitch radius r."""
    p = TAU / n
    h = pi * r / n * 0.6
    pts = []
    for i in range(n):
        a = i * p
        for f, rr_ in ((-0.27, r - h), (-0.155, r + h), (0.155, r + h), (0.27, r - h)):
            pts.append(((rr_) * cos(a + f * p), rr_ * sin(a + f * p)))
        for j in range(1, 4):
            t = a + (0.27 + 0.46 * j / 4) * p
            pts.append(((r - h) * cos(t), (r - h) * sin(t)))
    g = group(**k)
    shape([pts, circ(r * hole)], d, m, 0.03, g)
    shape([circ(r * hole + 0.09), circ(r * hole - 0.03)], d + 0.12, hub, 0.03, g)
    return g


def flow(root):
    """Gears that really mesh: 14, 9 and 7 teeth on the same pitch."""
    mod = 0.098
    r1, r2, r3 = 14 * mod / 2 * 1.02, 9 * mod / 2 * 1.02, 7 * mod / 2 * 1.02
    r1, r2, r3 = r1 * 1.06, r2 * 1.06, r3 * 1.06
    c1 = (-0.36, -0.22)
    a2, a3 = rad(38), rad(-32)
    c2 = (c1[0] + (r1 + r2) * cos(a2), c1[1] + (r1 + r2) * sin(a2))
    c3 = (c1[0] + (r1 + r3) * cos(a3), c1[1] + (r1 + r3) * sin(a3))
    s = 1.28
    w = group(root)
    w.scale = (s, s, s)
    g1 = gear(14, r1, 0.3, violet(), white(), parent=w, loc=(c1[0], 0, c1[1]))
    g2 = gear(9, r2, 0.3, white(), ink(), parent=w, loc=(c2[0], 0, c2[1]))
    g3 = gear(7, r3, 0.3, lav(), ink(), 0.4, parent=w, loc=(c3[0], 0, c3[1]))
    # a wire carrying work from the small gear back over the top
    tube([(c1[0] - 0.05, 0.3, c1[1]), (-1.0, 0.34, 0.25), (-0.5, 0.34, 0.86), (0.1, 0.3, 0.8), (c2[0], 0.3, c2[1])], 0.028, chrome(), w)
    ball(0.085, violet(), w, (-0.5, 0.34, 0.86))

    def anim(u):
        t = rad(-40 + 80 * u)
        g1.rotation_euler = (0, -t, 0)
        # neighbours: opposite way, teeth offset so tooth meets gap
        g2.rotation_euler = (0, -(a2 + pi + pi / 9 - (t - a2) * 14 / 9), 0)
        g3.rotation_euler = (0, -(a3 + pi + pi / 7 - (t - a3) * 14 / 7), 0)
    return anim


def ui(root):
    """A screen pulled apart into its layers, under a cursor."""
    g = group(root, (-0.05, 0.1, 0.02), (rad(-6), 0, rad(-34)))
    L = [group(g) for _ in range(3)]
    panel(1.75, 1.75, 0.1, 0.22, ink(), 0.03, parent=L[0])
    for i in range(5):
        for j in range(5):
            ball(0.022, lav(), L[0], (-0.62 + i * 0.31, -0.055, -0.62 + j * 0.31), (1, 0.5, 1))
    panel(1.75, 1.75, 0.08, 0.22, frost(), 0.03, parent=L[1])
    panel(0.62, 1.4, 0.07, 0.1, lav(), 0.025, parent=L[1], loc=(-0.44, -0.08, 0))
    panel(1.0, 1.0, 0.1, 0.14, white(), 0.03, parent=L[2], loc=(0.28, 0, 0.24))
    panel(0.8, 0.46, 0.07, 0.09, violet(), 0.025, parent=L[2], loc=(0.28, -0.08, 0.42))
    panel(0.8, 0.07, 0.05, 0.035, lav(), 0.02, parent=L[2], loc=(0.28, -0.07, 0.07))
    panel(0.5, 0.07, 0.05, 0.035, lav(), 0.02, parent=L[2], loc=(0.13, -0.07, -0.07))
    panel(0.9, 0.26, 0.12, 0.13, violet(), 0.04, parent=L[2], loc=(0.34, 0, -0.56))
    cur = [(0, 0), (0, -0.62), (0.15, -0.48), (0.25, -0.7), (0.36, -0.65), (0.26, -0.44), (0.46, -0.43)]
    c = shape([cur], 0.14, white(), 0.035, root, (0.62, -1.0, -0.28), (0, rad(8), rad(-14)))

    def anim(u):
        k = 0.34 + 0.42 * sin(pi * (0.12 + 0.76 * u))
        for i, l in enumerate(L):
            l.location = (0, (1 - i) * k, 0)
        c.location = (0.52 + 0.22 * sin(TAU * u), -1.05, -0.3 + 0.12 * cos(TAU * u))
    return anim


def pen(root):
    """A pen nib tracing the NOVIX X on a bezier path."""
    x, p, q = xmark(1.15, 0.3, white(), violet(), root, (-0.4, 0.12, 0.16), (0, 0, rad(12)))
    path = [(-1.05, -0.42, -0.92), (-0.5, -0.5, -0.62), (-0.05, -0.55, -1.0), (0.42, -0.55, -0.72)]
    tube(path, 0.026, lav(), root)
    for a in (path[0], path[2]):
        box((0.13, 0.13, 0.13), white(), 0.02, root, a)
    n = group(root)
    nib = [(0, 0), (0.1, 0.17), (0.2, 0.42), (0.17, 0.62), (-0.17, 0.62), (-0.2, 0.42), (-0.1, 0.17)]
    shape([nib, circ(0.05, 0, 0.38, 32)], 0.09, chrome(), 0.022, n)
    panel(0.012, 0.3, 0.1, 0.004, ink(), 0.001, parent=n, loc=(0, -0.002, 0.18))
    lathe([(0.17, 0.58), (0.19, 0.6), (0.2, 0.66), (0.2, 0.72)], violet(), n)
    lathe([(0.2, 0.72), (0.215, 0.74), (0.215, 0.82), (0.2, 0.84)], chrome(), n)
    lathe([(0.2, 0.84), (0.22, 0.95), (0.235, 1.3), (0.225, 1.7), (0.2, 1.78), (0.12, 1.83), (0.001, 1.84)], ink(), n)

    def anim(u):
        k = sin(pi * u)
        n.location = (0.42 - 0.03 * k, -0.57, -0.72 + 0.1 * k)
        n.scale = (0.86,) * 3
        n.rotation_euler = (rad(10), rad(24 + 10 * u), rad(-14))
        x.rotation_euler = (0, 0, rad(4 + 20 * u))
    return anim


def rocket(root):
    """Lift-off."""
    r = group(root, (0, 0, 0.1), (0, rad(20), 0))
    body = [(0.2, -0.62), (0.29, -0.55), (0.37, -0.3), (0.4, 0.0), (0.385, 0.25), (0.33, 0.52)]
    nose = [(0.332, 0.52), (0.27, 0.72), (0.18, 0.9), (0.08, 1.02), (0.001, 1.06)]
    lathe(body, white(), r, smooth=True)
    lathe(nose, violet(), r, smooth=True)
    lathe([(0.334, 0.49), (0.35, 0.5), (0.35, 0.54), (0.332, 0.55)], chrome(), r)
    ring(0.17, 0.045, chrome(), r, (0, -0.375, 0.16), (rad(-3), 0, 0))
    ball(0.155, ink(), r, (0, -0.355, 0.16), (1, 0.4, 1))
    fin = [(0.3, -0.02), (0.44, -0.12), (0.62, -0.42), (0.64, -0.78), (0.5, -0.68), (0.28, -0.52)]
    for k in range(3):
        f = group(r, (0, 0, 0), (0, 0, rad(-30 + 120 * k)))
        shape([fin], 0.1, violet(), 0.035, f)
    lathe([(0.17, -0.6), (0.23, -0.74), (0.2, -0.75), (0.15, -0.62)], ink(), r)
    f1 = lathe([(0.001, -1.35), (0.05, -1.2), (0.13, -0.98), (0.17, -0.8), (0.15, -0.7), (0.001, -0.66)], glow(), r, smooth=True)
    f2 = lathe([(0.001, -1.1), (0.04, -1.0), (0.09, -0.85), (0.08, -0.7), (0.001, -0.66)], warm(), r)
    puffs = [ball(s, m, root, l) for s, m, l in (
        (0.36, white(), (-0.72, -0.1, -1.0)), (0.28, lav(), (-0.3, -0.35, -1.12)), (0.32, white(), (0.18, 0.1, -1.1)),
        (0.22, white(), (-1.05, 0.05, -1.1)), (0.2, lav(), (0.52, -0.2, -1.14)))]
    base = [tuple(p.location) for p in puffs]

    def anim(u):
        k = ease(u)
        r.location = (-0.12 + 0.2 * k, 0, -0.02 + 0.24 * k)
        r.rotation_euler = (0, rad(20), 0)
        z = 0.75 + 0.45 * k + 0.06 * sin(TAU * 3 * u)
        for f in (f1, f2):
            f.scale = (1, 1, 1)
            f.location.z = 0.66 * (z - 1)
            f.scale.z = z
        for i, p in enumerate(puffs):
            s = 0.82 + 0.26 * k + 0.04 * sin(TAU * u + i * 2)
            p.scale = (s, s, s)
            p.location = (base[i][0] * (0.9 + 0.12 * k), base[i][1], base[i][2])
    return anim


def care(root):
    """A wrench turning a nut."""
    c = (-0.42, -0.34)
    nut = group(root, (c[0], 0, c[1]))
    hexa = [(0.5 * cos(rad(60 * i)), 0.5 * sin(rad(60 * i))) for i in range(6)]
    shape([hexa, circ(0.25)], 0.42, violet(), 0.05, nut)
    ring(0.27, 0.035, white(), nut, (0, -0.2, 0))
    lathe([(0.23, -0.5), (0.23, 0.36), (0.19, 0.42), (0.001, 0.42)], ink(), nut, rot=(rad(90), 0, 0))
    w = group(root, (c[0], -0.02, c[1]))
    # open jaw around the hex, long handle, ring end
    jaw = []
    R = 0.86
    for i in range(41):
        a = rad(52 + (308 - 52) * i / 40)
        jaw.append((-R * cos(a) * -1, R * sin(a)))
    h = 0.445
    jaw = [(R * cos(rad(a)), R * sin(rad(a))) for a in [215 - 0 + i * (505 - 215) / 48 for i in range(49)]]
    jaw += [(-0.52, h), (0.16, h), (0.42, 0.24), (0.42, -0.24), (0.16, -h), (-0.52, -h)]
    shape([jaw], 0.24, chrome(), 0.045, w)
    panel(1.25, 0.36, 0.17, 0.1, chrome(), 0.045, parent=w, loc=(1.32, 0, 0))
    panel(0.8, 0.16, 0.2, 0.08, violet(), 0.03, parent=w, loc=(1.3, 0, 0))
    shape([circ(0.34, 1.98), circ(0.17, 1.98)], 0.24, chrome(), 0.045, w)
    ball(0.13, lav(), root, (0.95, -0.4, -0.75))
    ball(0.08, white(), root, (-1.05, -0.4, 0.8))

    def anim(u):
        a = rad(24 + 30 * ease(u))
        w.scale = nut.scale = (0.82, 0.82, 0.82)
        w.rotation_euler = (0, -a, 0)
        nut.rotation_euler = (0, -a, 0)
    return anim


def store(logo):
    def build(root):
        """A little shop with the platform's sign on the roof."""
        g = group(root, (0, 0, -0.18))
        box((1.7, 1.0, 1.05), white(), 0.05, g, (0, 0.1, -0.28))
        box((1.95, 1.3, 0.1), lav(), 0.035, g, (0, 0.05, -0.84))
        box((1.84, 1.12, 0.14), ink(), 0.03, g, (0, 0.1, 0.3))
        # window with a warm light, door
        panel(0.86, 0.56, 0.05, 0.06, ink(), 0.015, parent=g, loc=(-0.3, -0.405, -0.36))
        panel(0.78, 0.48, 0.05, 0.05, warm(), 0.01, parent=g, loc=(-0.3, -0.415, -0.36))
        for x, h, m in ((-0.53, 0.2, violet()), (-0.3, 0.28, ink()), (-0.08, 0.16, violet())):
            panel(0.15, h, 0.08, 0.03, m, 0.015, parent=g, loc=(x, -0.45, -0.6 + h / 2 + 0.01))
        panel(0.42, 0.76, 0.06, 0.05, violet(), 0.02, parent=g, loc=(0.52, -0.41, -0.42))
        ball(0.035, white(), g, (0.38, -0.46, -0.42))
        # striped, scalloped awning
        n = 7
        wd = 1.8 / n
        aw = group(g, (0, -0.4, 0.24), (rad(-32), 0, 0))
        for i in range(n):
            pts = [(wd / 2 - 0.004, 0), (-wd / 2 + 0.004, 0), (-wd / 2 + 0.004, -0.42)] + [(-(wd / 2 - 0.004) * cos(rad(180 * k / 16)), -0.42 - (wd / 2) * sin(rad(180 * k / 16))) for k in range(1, 16)] + [(wd / 2 - 0.004, -0.42)]
            shape([pts], 0.07, violet() if i % 2 == 0 else white(), 0.018, aw, (-0.9 + wd * (i + 0.5), 0, 0))
        sg = group(g, (0, -0.05, 0.98))
        tile(0.96, 0.24, 0.24, picture(logo, os.path.join(HERE, "tiles", logo + ".png")), bevel=0.05, parent=sg)
        for x in (-0.25, 0.25):
            lathe([(0.04, 0.33), (0.04, 0.6)], chrome(), g, (x, 0, 0))
        b = group(root, (1.0, -0.72, -0.78))
        box((0.42, 0.42, 0.4), white(), 0.04, b)
        box((0.1, 0.43, 0.41), violet(), 0.015, b)
        b2 = group(root, (-1.02, -0.62, -0.84))
        box((0.3, 0.3, 0.28), violet(), 0.03, b2)
        box((0.07, 0.31, 0.29), white(), 0.01, b2)

        def anim(u):
            sg.rotation_euler = (0, 0, rad(16 - 32 * u))
            sg.location.z = 0.98 + 0.05 * sin(TAU * u)
            b.rotation_euler = (0, 0, rad(-30 + 40 * u))
            b.location.z = -0.78 + 0.22 * max(0, sin(TAU * u))
            b2.rotation_euler = (0, 0, rad(30 - 40 * u))
            b2.location.z = -0.84 + 0.2 * max(0, -sin(TAU * u))
        return anim
    return build


# ---------------------------------------------------------------- brand values, login, empty state, 404
def clear(root):
    """Clarity: a lens held over the fine print."""
    p = group(root, (0.12, 0.35, 0.02), (0, rad(6), 0))
    panel(1.5, 1.95, 0.1, 0.16, white(), 0.03, parent=p)
    panel(0.62, 0.62, 0.05, 0.1, lav(), 0.02, parent=p, loc=(-0.3, -0.07, 0.52))
    for i, w in enumerate((0.42, 0.3)):
        panel(w, 0.08, 0.05, 0.04, violet(), 0.02, parent=p, loc=(0.16 + w / 2, -0.07, 0.68 - 0.18 * i))
    for i, w in enumerate((1.18, 1.18, 0.96, 1.1, 0.7)):
        panel(w, 0.07, 0.05, 0.035, lav(), 0.02, parent=p, loc=(-0.6 + w / 2, -0.07, 0.02 - 0.18 * i))
    g = group(root)
    ring(0.6, 0.075, violet(), g)
    ball(0.56, glass(), g, scale=(1, 0.16, 1))
    xmark(0.62, 0.1, ink(), violet(), g, (0, 0.16, 0))
    lathe([(0.001, 0.62), (0.07, 0.62), (0.07, 0.8), (0.115, 0.84), (0.125, 1.45), (0.09, 1.53), (0.001, 1.55)], ink(), g, rot=(0, rad(140), 0))

    def anim(u):
        g.location = (-0.42 + 0.34 * u, -0.55, 0.24 - 0.2 * u)
        g.rotation_euler = (0, 0, rad(-6 + 12 * u))
    return anim


def craft(root):
    """Craft: a cut gem on a caliper."""
    g = group(root, (0, 0, 0.12), (rad(8), rad(-12), 0))
    n = 8
    t, w, b = 0.52, 0.9, -0.95
    vs = [(t * cos(TAU * (i + 0.5) / n), t * sin(TAU * (i + 0.5) / n), 0.42) for i in range(n)]
    vs += [(w * cos(TAU * i / n), w * sin(TAU * i / n), 0.12) for i in range(n)]
    vs += [(0, 0, b)]
    fs = [tuple(range(n))]
    for i in range(n):
        j = (i + 1) % n
        fs += [(i, n + i, n + j), (i, n + j, j)] if True else []
        fs += [(n + i, 2 * n, n + j)]
    me = bpy.data.meshes.new("gem")
    me.from_pydata(vs, [], fs)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new("gem", me), mat("gem", "#7b3cff", 0.0, trans=1.0, ior=1.75), g)
    m = o.modifiers.new("b", "BEVEL"); m.width = 0.018; m.segments = 2
    r = ring(1.12, 0.045, chrome(), root, (0, 0, 0.1))
    dots = [ball(0.08, white(), root), ball(0.055, lav(), root)]

    def anim(u):
        g.rotation_euler = (rad(8), rad(-12), rad(-45 + 90 * u))
        r.rotation_euler = (rad(70), rad(18), 0)
        for i, d in enumerate(dots):
            a = rad(-140 + 120 * u + 170 * i)
            v = (1.12 * cos(a), 1.12 * sin(a))
            d.location = (v[0] * cos(rad(18)), v[1] * sin(rad(20)) - 0.9 if False else v[1] * 0.94, 0.1 - v[0] * sin(rad(18)) + v[1] * 0.342)
    return anim


def aim(root):
    """Purpose: an arrow in the centre of a target."""
    t = group(root, (-0.08, 0.1, -0.05), (0, 0, rad(-18)))
    for i, (r, m) in enumerate(((1.05, white()), (0.8, violet()), (0.55, white()), (0.3, violet()))):
        shape([circ(r)], 0.2 + i * 0.09, m, 0.05, t)
    a = group(t)
    d = group(a, rot=(rad(60), 0, rad(62)))
    lathe([(0.001, 0), (0.09, 0.24), (0.03, 0.26), (0.03, 1.35), (0.001, 1.35)], ink(), d)
    for k in range(4):
        f = group(d, rot=(0, 0, rad(45 + 90 * k)))
        shape([[(0.03, 1.02), (0.2, 1.16), (0.2, 1.46), (0.03, 1.36)]], 0.035, lav() if k % 2 else violet(), 0.012, f)

    def anim(u):
        k = 1 - ease(min(1, u * 2.2))
        a.location = (0.95 * k, -0.24 - 0.5 * k, 0.62 * k)
        w = math.exp(-6 * max(0, u - 0.45)) * sin(26 * max(0, u - 0.45)) * 6 if u > 0.45 else 0
        d.rotation_euler = (rad(60 + w), 0, rad(62))
    return anim


def twin(root):
    """Two languages: ع and A, passing each other."""
    a, b = group(root), group(root)
    for g, ch, font, m, tm, s in ((a, "ع", "readex.ttf", violet(), white(), 1.0), (b, "A", "unbounded-600.ttf", white(), ink(), 0.62)):
        panel(1.2, 1.2, 0.3, 0.32, m, 0.06, parent=g)
        text(ch, s, 0.12, tm, font, 0.02, parent=g, loc=(0, -0.2, 0))

    def anim(u):
        t = rad(-24 + 48 * u)
        a.location = (-0.42 - 0.1 * sin(t), -0.42 + 0.3 * u, 0.32)
        b.location = (0.44 + 0.1 * sin(t), 0.1 - 0.5 * u, -0.34)
        a.rotation_euler = (0, rad(-7), rad(12 - 30 * u))
        b.rotation_euler = (0, rad(7), rad(-22 + 34 * u))
    return anim


def lock(root):
    """A padlock whose keyhole is the X."""
    b = group(root, (0, 0, -0.32))
    panel(1.5, 1.25, 0.62, 0.3, violet(), 0.09, parent=b)
    shape([circ(0.4)], 0.12, white(), 0.04, b, (0, -0.33, 0))
    xmark(0.36, 0.1, ink(), violet(), b, (0, -0.42, 0))
    s = group(root)
    tube([(-0.46, 0, -0.1), (-0.46, 0, 0.45), (-0.33, 0, 0.8), (0, 0, 0.94), (0.33, 0, 0.8), (0.46, 0, 0.45), (0.46, 0, -0.1)], 0.115, chrome(), s)

    def anim(u):
        k = 1 - ease(u * 1.5)
        s.location.z = 0.3 * k + 0.0
        s.rotation_euler = (0, 0, 0)
        b.rotation_euler = (0, 0, 0)
    return anim


def parcel(root):
    """An open box with the X rising out of it."""
    b = group(root, (0, 0, -0.5))
    t = 0.07
    w, h = 1.4, 0.9
    for x, y, sx, sy in ((0, -w / 2, w, t), (0, w / 2, w, t), (-w / 2, 0, t, w), (w / 2, 0, t, w)):
        box((sx + (t if sx > sy else 0), sy + (t if sy > sx else 0), h), white(), 0.025, b, (x, y, 0))
    box((w, w, t), ink(), 0.02, b, (0, 0, -h / 2 + 0.05))
    panel(0.2, h * 0.98, 0.03, 0.02, violet(), 0.01, parent=b, loc=(0, -w / 2 - 0.045, 0))
    fl = []
    for ax, s in (("x", -1), ("x", 1), ("y", -1), ("y", 1)):
        g = group(b, (s * w / 2 if ax == "x" else 0, s * w / 2 if ax == "y" else 0, h / 2))
        box((w * 0.48, w, 0.05) if ax == "x" else (w, w * 0.48, 0.05), lav() if ax == "x" else white(), 0.02, g, (s * w * 0.24 if ax == "x" else 0, s * w * 0.24 if ax == "y" else 0, 0))
        fl.append((g, ax, s))
    x, _, _ = xmark(0.8, 0.24, white(), violet(), root)

    def anim(u):
        k = ease(u)
        for g, ax, s in fl:
            a = rad(8 + 34 * k)
            g.rotation_euler = (-s * a, 0, 0) if ax == "y" else (0, s * a, 0)
        x.location = (0, 0, 0.22 + 0.42 * k)
        x.rotation_euler = (0, 0, rad(-40 + 70 * u))
    return anim


def lost(root):
    """404: the X with one bar knocked loose."""
    g = group(root, (0, 0, 0.12))
    L, w = 2.5, 0.48
    shape([rr(L, w, 0.05)], 0.5, white(), 0.07, g, rot=(0, rad(45), 0))
    v = shape([rr(L, w, 0.05)], 0.5, violet(), 0.07, g)
    bits = [box((s, s, s), m, s * 0.12, root, l) for s, m, l in ((0.2, violet(), (-0.9, -0.5, -0.85)), (0.13, lav(), (-0.6, -0.8, -1.0)), (0.16, white(), (1.05, -0.4, -0.2)))]

    def anim(u):
        k = ease(u)
        v.location = (0.3 * (1 - k), -0.16 - 0.25 * (1 - k), -0.42 * (1 - k))
        v.rotation_euler = (rad(-10) * (1 - k), rad(-45 + 33 * (1 - k)), 0)
        for i, b in enumerate(bits):
            b.rotation_euler = (rad(60 * u + 30 * i), rad(40 * u), rad(80 * u))
    return anim


def build(root):
    """The scroll piece: loose blocks swirl in and lock into the NOVIX X."""
    import random
    rnd = random.Random(7)
    s, n = 0.27, 11
    blocks = []
    for bar, (ang, m, y) in enumerate(((45, ink(), 0.05), (-45, violet(), -0.05))):
        for i in range(n):
            for j in range(2):
                for k in range(2):
                    d = (i - (n - 1) / 2) * s
                    if bar == 0 and abs(d) < s * 1.1 and k == 0:
                        continue
                    px, pz = d, (j - 0.5) * s
                    a = rad(ang)
                    end = (px * cos(a) + pz * sin(a), y + (k - 0.5) * s, -px * sin(a) + pz * cos(a))
                    mm = m if rnd.random() > 0.16 else (lav() if bar else white())
                    o = box((s * 0.955,) * 3, m, 0.035, root)
                    th, ph, R = rnd.uniform(0, TAU), rnd.uniform(-0.9, 0.9), rnd.uniform(1.35, 2.05)
                    blocks.append((o, end, a, th, ph, R, abs(d) / (n * s / 2), rnd.uniform(0.55, 1.15), [rnd.uniform(-3, 3) for _ in range(3)]))
    halo = ring(1.62, 0.022, violet(), root, (0, 0.3, 0))
    pearls = [ball(r, m, root) for r, m in ((0.11, white()), (0.075, violet()), (0.09, lav()))]

    def anim(u):
        for o, end, a, th, ph, R, far, sc, tw in blocks:
            t = ease((u - 0.02 - 0.42 * far) / 0.44)
            al = th + 1.5 * u * 2 + (1 - t) * 0.6
            src = (R * cos(al) * math.sqrt(1 - ph * ph * 0.5), R * sin(al) * 0.75, ph * 1.35 + 0.08 * sin(u * 9 + th))
            o.location = [src[q] * (1 - t) + end[q] * t for q in range(3)]
            o.rotation_euler = (tw[0] * (1 - t) * (1 + u), a * t + tw[1] * (1 - t), tw[2] * (1 - t))
            z = (sc * 0.8) * (1 - t) + t
            o.scale = (z, z, z)
        h = ease((u - 0.72) / 0.26)
        halo.scale = (0.001 + h,) * 3
        halo.rotation_euler = (rad(64), rad(14), 0)
        for i, p in enumerate(pearls):
            b = rad(-60 + 125 * i + 150 * u)
            p.scale = (0.001 + h,) * 3
            x, y = 1.62 * cos(b), 1.62 * sin(b)
            p.location = (x * cos(rad(14)) + 0, 0.3 + y * cos(rad(64 - 90 + 90)) if False else 0.3 + y * sin(rad(64)), y * cos(rad(64)) * 1.0 - x * sin(rad(14)))
    return anim


def word(root):
    """NOVIX in big glossy letters, for the foot of every page."""
    dark = mat("night", "#1b1433", 0.13, coat=1.0)
    t = text("NOVI", 1.0, 0.34, dark, "unbounded-600.ttf", 0.028, parent=root)
    cap = max(v.co.z for v in t.data.vertices) * 2
    w = t["w"]
    size = cap * 1.0
    total = w + 0.1 + size
    t.location = (-total / 2 + w / 2, 0, 0)
    x, _, _ = xmark(size, 0.34, white(), violet(), root, (total / 2 - size / 2, 0, 0))
    k = 4.72 / total
    root["fit"] = k
    beam = area((0, -2.6, 2.2), 0.9, 160, "#cdb6ff", sy=3)

    def anim(u):
        x.rotation_euler = (0, 0, rad(-34 + 68 * u))
        beam.location.x = -4 + 8 * u
        beam.rotation_euler = (Vector((beam.location.x * 0.75, 0, 0)) - beam.location).to_track_quat("-Z", "Y").to_euler()
    return anim


OBJECTS = {
    "website-development": web, "ecommerce-development": shop, "ai-solutions": ai, "ai-automation": flow,
    "ui-ux-design": ui, "brand-identity": pen, "landing-pages": rocket, "website-maintenance": care,
    "salla": store("salla"), "zid": store("zid"), "shopify": store("shopify"),
    "clear": clear, "craft": craft, "aim": aim, "twin": twin, "lock": lock, "parcel": parcel, "lost": lost,
    "build": build, "word": word,
}

# size in frame, sweep in degrees, picture size
FIT = {
    "website-development": 0.95, "ecommerce-development": 1.12, "ai-solutions": 0.98, "ai-automation": 0.86, "ui-ux-design": 1.02,
    "brand-identity": 1.02, "landing-pages": 1.06, "website-maintenance": 0.98, "salla": 1.0, "zid": 1.0, "shopify": 1.0,
    "clear": 1.0, "craft": 1.05, "aim": 1.1, "twin": 1.12, "lock": 1.12, "parcel": 0.95, "lost": 0.95, "build": 0.78,
}
