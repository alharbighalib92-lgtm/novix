"""The twelve NOVIX product shots. Each function dresses the set and returns anim(u), u 0..1."""
from studio import *


# ---------------------------------------------------------------- things
def phone(img, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), e=1.0):
    """Screen up (+Z), top towards +Y. 7.2 x 15.4 cm."""
    p = group(loc, rot, parent)
    w, h = 0.72, 1.54
    slab(w, h, 0.105, 0.08, mat("phonebody", "#3a3940", 0.3, 1.0), bevel=0.018, parent=p)
    slab(w - 0.03, h - 0.03, 0.095, 0.004, gloss(), (0, 0, 0.0395), parent=p)
    # screen with rounded corners
    W, H, r = w - 0.056, h - 0.056, 0.082
    pts = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        pts += [(sx * (W / 2 - r) + r * cos(rad(a0 + 9 * i)), sy * (H / 2 - r) + r * sin(rad(a0 + 9 * i)), 0.0421) for i in range(11)]
    me = bpy.data.meshes.new("scr"); me.from_pydata(pts, [], [tuple(range(len(pts)))])
    uv = me.uv_layers.new()
    for l in me.loops:
        x, y, _ = pts[l.vertex_index]; uv.data[l.index].uv = (x / W + 0.5, y / H + 0.5)
    add("scr", me, mat("scr" + img, img=img, rough=0.09, emit=e), parent=p)
    slab(0.19, 0.052, 0.025, 0.002, gloss(), (0, h / 2 - 0.095, 0.0432), parent=p)
    return p


def standing_phone(img, loc, turn=0, lean=14, e=1.0):
    """On its bottom edge, leaning back on a small block."""
    g = group(loc, (0, 0, turn))
    p = phone(img, g, (0, 0, 0), (90 - lean, 0, 0), e)
    p.location = (0, 0.77 * sin(rad(lean)), 0.77 * cos(rad(lean)) + 0.04 * sin(rad(lean)))
    box((0.5, 0.26, 0.5), mat("plinth", "#1a181f", 0.6), (0, 0.42, 0.25), parent=g)
    return g


def laptop(img, loc=(0, 0, 0), turn=0):
    p = group(loc, (0, 0, turn))
    al, key = alu(), mat("key", "#141317", 0.55)
    slab(3.04, 2.14, 0.12, 0.10, al, (0, -1.07, 0.065), bevel=0.022, parent=p)
    slab(2.72, 1.02, 0.05, 0.004, mat("well", "#0a0a0c", 0.7), (0, -0.66, 0.1145), parent=p)
    me = None
    for r in range(6):
        for c in range(14):
            if r == 5 and 3 < c < 9:
                if c == 4: slab(0.93, 0.15, 0.02, 0.022, key, (-1.23 + 6.0 * 0.1893, -1.095, 0.122), bevel=0.004, parent=p)
                continue
            o = slab(0.163, 0.15, 0.02, 0.022, key, bevel=0.004, parent=p) if me is None else add("k", me, parent=p)
            me = o.data
            o.location = (-1.23 + c * 0.1893, -0.22 - r * 0.175, 0.122)
    slab(1.16, 0.72, 0.03, 0.003, mat("pad", "#b4b4bb", 0.3, 1.0), (0, -1.68, 0.1155), parent=p)
    lid = group((0, 0.02, 0.10), parent=p)
    slab(3.04, 2.05, 0.12, 0.045, al, (0, 1.03, 0), bevel=0.018, parent=lid)
    slab(2.98, 1.99, 0.10, 0.003, gloss(), (0, 1.03, 0.0225), parent=lid)
    face(2.86, 1.7875, mat("lap" + img, img=img, rough=0.12, emit=1.0), (0, 1.065, 0.0246), parent=lid)
    # lid lies open flat behind the hinge at 0; angle tips it up towards the viewer
    def open_(deg): lid.rotation_euler = (rad(180 - deg), 0, 0)
    return p, open_


def oud(loc, turn=0):
    """50 ml bottle: heavy glass, amber oil, black cap."""
    g = group(loc, (0, 0, turn))
    box((0.66, 0.34, 0.96), glass("flask", "#fdfaf6"), (0, 0, 0.48), bevel=0.05, parent=g, seg=6)
    box((0.60, 0.28, 0.70), glass("oil", "#a85410", 1.36), (0, 0, 0.43), bevel=0.05, parent=g, seg=5)
    lathe(rounded([(0, 0.96), (0.125, 0.96), (0.125, 1.03), (0, 1.03)], 0.01), mat("brass", "#c9a566", 0.22, 1.0), parent=g)
    box((0.30, 0.25, 0.34), black(), (0, 0, 1.20), bevel=0.012, parent=g)
    box((0.36, 0.006, 0.36), mat("oudl", img=None, color="#f4f1ec", rough=0.8), (0, -0.1735, 0.45), bevel=0, parent=g)
    face(0.36, 0.36, mat("oudt", img="oud.png", rough=0.8, grain=0.05), (0, -0.1768, 0.45), (90, 0, 0), g)
    return g


def coffee(loc, turn=0):
    """250 g flat-bottom bag, folded and closed with a tin tie."""
    g = group(loc, (0, 0, turn))
    W, D, H = 0.86, 0.52, 1.62
    rng = np.random.default_rng(5)
    ks = [(rng.uniform(2, 9), rng.uniform(1.5, 7), rng.uniform(0, 6.3), rng.uniform(0.3, 1)) for _ in range(16)]
    crease = lambda a, z: sum(k * sin(p * a + q * z * 1.4 + r) for p, q, r, k in ks) / 16
    def body(u, v, out=0.0):
        z = v * H
        t = ease(z, 0.75, H * 0.94)
        d = D * (1 - t) + 0.035 * t
        w = W * (1 + 0.05 * t)
        a = u * 2 * pi - pi / 2
        n = 7
        ca, sa = cos(a), sin(a)
        x = w / 2 * math.copysign(abs(ca) ** (2 / n), ca)
        y = d / 2 * math.copysign(abs(sa) ** (2 / n), sa)
        side = max(0, abs(x) / (w / 2) - 0.93) / 0.07
        x -= math.copysign(1, x) * side * t * (1 - t) * 4 * 0.10 * max(0, 1 - abs(y) / (d / 2))   # gusset
        bulge = 0.03 * sin(pi * min(1, z / 1.0)) * (1 - side)
        cr = 0.022 * crease(a, z) * (0.35 + t)
        y += math.copysign(1, y) * (bulge + cr + out)
        return (x, y, z)
    kraft = mat("bag", "#17151b", 0.62, grain=0.25, scale=26, vary=0.08)
    grid(body, 240, 120, kraft, parent=g)
    # label follows the front of the bag
    lw, z0, z1 = 0.60, 0.22, 0.94
    def label(u, v):
        x, z = (u - 0.5) * lw, z0 + v * (z1 - z0)
        lo, hi = -0.25, 0.25
        for _ in range(22):
            mid = (lo + hi) / 2
            if body(mid % 1, z / H)[0] < x: lo = mid
            else: hi = mid
        b = body(mid % 1, z / H, 0.004)
        return b
    grid(label, 40, 40, mat("coffeel", img="coffee.png", rough=0.8, grain=0.06), parent=g)
    # folded top
    f = group((0, -0.03, H - 0.03), (8, 0, 0), g)
    box((W * 1.05, 0.075, 0.2), kraft, (0, 0, 0), bevel=0.02, parent=f)
    box((W * 1.16, 0.09, 0.055), mat("tie", "#d9d3c6", 0.6), (0, 0, 0.0), bevel=0.01, parent=f)
    return g


def candle(loc, turn=0):
    g = group(loc, (0, 0, turn))
    lathe(rounded([(0, 0), (0.41, 0), (0.42, 0.92), (0.385, 0.92), (0.38, 0.72), (0, 0.72)], 0.018), mat("clay", "#1b1a1f", 0.55, grain=0.35, scale=40, vary=0.12), parent=g)
    lathe([(0, 0.735), (0.05, 0.733), (0.2, 0.745), (0.34, 0.748), (0.3795, 0.76)], mat("wax", "#f8e4c6", 0.42, Subsurface_Weight=0.6, Subsurface_Scale=0.12), parent=g)
    lathe([(0.0, 0.73), (0.013, 0.73), (0.012, 0.86), (0, 0.865)], mat("wick", "#15110e", 0.9), parent=g)
    fl = lathe([(0, 0)] + [(0.032 * sin(pi * k / 14) ** 0.8 * (1 - k / 22), 0.19 * k / 14) for k in range(1, 14)] + [(0, 0.19)], mat("flame", "#ffb45a", Emission_Color=(1, 0.48, 0.14, 1), Emission_Strength=9.0), (0, 0, 0.835), parent=g)
    fl.visible_shadow = False
    l = bpy.data.lights.new("fl", "POINT"); l.energy = 2.2; l.color = (1, 0.55, 0.22); l.shadow_soft_size = 0.05; add("fl", l, None, (0.012, 0, 0.98), parent=g)
    # paper label wrapped round the jar
    A = rad(82)
    grid(lambda u, v: (0.4215 * sin((u - 0.5) * A), -0.4215 * cos((u - 0.5) * A), 0.28 + 0.283 * v), 48, 2, mat("candlel", img="candle.png", rough=0.85, grain=0.05), parent=g)
    return g


def bank_card(loc, rot, s=1.0):
    """The NOVIX wallet card, 8.6 x 5.4 cm, standing on its long edge. The picture is the card of the site itself."""
    g = group(loc, rot); g.scale = (s,) * 3
    w, h, r = 0.86, 0.542, 0.052
    slab(w, h, r, 0.012, mat("cardside", "#7c45ff", 0.25, 0.6), bevel=0.003, parent=g)
    pts = [(sx * (w / 2 - r - 0.002) + r * cos(rad(a0 + 9 * i)), sy * (h / 2 - r - 0.002) + r * sin(rad(a0 + 9 * i)), 0.0066) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for i in range(11)]
    me = bpy.data.meshes.new("cardf"); me.from_pydata(pts, [], [tuple(range(len(pts)))])
    uv = me.uv_layers.new()
    for l in me.loops:
        x, y, _ = pts[l.vertex_index]; uv.data[l.index].uv = (x / w + 0.5, y / h + 0.5)
    add("cardf", me, mat("cardfront", img="wallet-card.png", rough=0.22, emit=0.75), parent=g)
    return g


def logo_x(size, depth, ink, violet, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    """The X of the logo as a solid: two crossed bars, one ink, one violet, lying in XY."""
    g = group(loc, rot, parent)
    L, w = size * 1.236, size * 0.175
    box((L, w, depth), ink, (0, 0, depth / 2), (0, 0, -45), bevel=0.012, parent=g)
    box((L, w, depth * 1.02), violet, (0, 0, depth * 0.51), (0, 0, 45), bevel=0.012, parent=g)
    return g


def logo_word(h, depth, ink, violet, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    """NOVIX as a solid, letters h tall, centred, lying in XY."""
    g = group(loc, rot, parent)
    c = bpy.data.curves.new("novi", "FONT"); c.body = "NOVI"; c.font = bpy.data.fonts.load(os.path.join(HERE, "unbounded-600.ttf"), check_existing=True)
    c.size, c.space_character, c.extrude, c.bevel_depth, c.bevel_resolution = 1, 0.96, depth / 2 / h * 0.72, 0.008, 3
    o = add("novi", c, ink, parent=g); bpy.context.view_layer.update()
    k = h / o.dimensions.y; o.scale = (k,) * 3
    c.extrude = depth / 2 / k - 0.008; bpy.context.view_layer.update()
    W = o.dimensions.x; gap = 0.12 * h; T = W + gap + h
    o.location = (-T / 2, 0, depth / 2)
    logo_x(h, depth, ink, violet, g, (T / 2 - h / 2, h / 2, 0))
    return g


# ---------------------------------------------------------------- shots
def web(q):
    """Our own site, on a real desk."""
    studio(*q, sweep="#dcd9e3", sun=2.6, fill=0.5, az=-58, el=40)
    p, open_ = laptop("site-desktop.png", (0, 0.55, 0), 16)
    phone("site-home.png", None, (2.2, -1.25, 0.04), (0, 0, -14), 0.95)
    c = Camera((0.36, -0.1, 0.74), 12.9, 2, 23, 85, 5.6, (0, 0.2, 0.8))
    def anim(u):
        open_(74 + 36 * ease(u, 0, 0.55)); c.turn(-7 + 14 * u)
    return anim


def shop(q):
    """The order, packed, and the store it came from."""
    studio(*q, sweep="#6b3ae2", sun=3.2, fill=0.5, az=-50, el=44)
    k = mat("kraft", "#b08d66", 0.86, grain=0.30, scale=26, stretch=(1, 1, 7), vary=0.05)
    b = group((-0.52, 0.30, 0), (0, 0, -20))
    W, D, H = 2.1, 1.5, 1.12
    box((W, D, H), k, (0, 0, H / 2), bevel=0.016, parent=b)
    box((W + 0.004, 0.006, 0.02), mat("gap", "#4a3320", 0.9), (0, 0, H - 0.001), bevel=0, parent=b)
    t = mat("tape", img="tape.png", rough=0.22, grain=0.05, scale=12)
    face(W, 0.21, t, (0, 0, H + 0.004), parent=b)
    face(0.34, 0.21, mat("tape2", "#5a1fe0", 0.22), (-W / 2 - 0.004, 0, H - 0.17), (90, 0, -90), b).rotation_euler = (rad(90), rad(90), rad(-90))
    face(0.9, 0.617, mat("label", img="label.png", rough=0.55, grain=0.04), (-0.40, -D / 2 - 0.004, 0.55), (90, 0, 0), b)
    face(0.34, 0.21, mat("tape2"), (W / 2 + 0.004, 0, H - 0.17), (0, 0, 0), b).rotation_euler = (rad(90), rad(90), rad(90))
    # the store beside it
    standing_phone("wallet.png", (1.42, -0.15, 0), -12, 14)
    # and the wallet card that pays for it, leaning on the parcel
    bank_card((0.02, -1.02, 0.27 * 1.25), (74, 0, 12), 1.25)
    c = Camera((0.16, -0.05, 0.60), 10.6, 2, 21, 85, 8, (0.2, -0.5, 0.6))
    return lambda u: c.turn(-9 + 18 * u)


def clock(loc, turn=0):
    """A twin-bell alarm clock at two in the morning. Built lying down (face up), then stood on its feet."""
    g = group((loc[0], loc[1], loc[2] + 0.80), (90, 0, turn))
    r, body, ch = 0.62, mat("enamel", "#a58bff", 0.22, vary=0.04, scale=5), steel()
    lathe(rounded([(0, -0.17), (r - 0.04, -0.17), (r + 0.05, -0.06), (r + 0.05, 0.10), (r + 0.01, 0.165), (r - 0.03, 0.165)], 0.03), body, parent=g)
    lathe(rounded([(r - 0.065, 0.10), (r - 0.065, 0.185), (r - 0.018, 0.185), (r - 0.014, 0.14)], 0.014), ch, parent=g)
    n = 96                                                                        # a round dial
    me = bpy.data.meshes.new("dial"); me.from_pydata([(0.565 * cos(2 * pi * i / n), 0.565 * sin(2 * pi * i / n), 0.1065) for i in range(n)], [], [tuple(range(n))])
    uv = me.uv_layers.new()
    for l in me.loops: uv.data[l.index].uv = (0.5 + 0.497 * cos(2 * pi * l.vertex_index / n), 0.5 + 0.497 * sin(2 * pi * l.vertex_index / n))
    add("dial", me, mat("dial", img="dial.png", rough=0.7), parent=g)
    k = mat("hand", "#141218", 0.4)
    for deg, L, w, z in ((60, 0.27, 0.042, 0.118), (0, 0.42, 0.030, 0.130)):     # 2:00
        h = group((0, 0, z), (0, 0, -deg), g); box((w, L + 0.07, 0.008), k, (0, L / 2 - 0.035, 0), bevel=0.003, parent=h)
    h = group((0, 0, 0.140), (0, 0, -205), g); box((0.010, 0.50, 0.005), mat("sec", "#5a1fe0", 0.4), (0, 0.16, 0), bevel=0.002, parent=h)
    lathe(rounded([(0, 0.10), (0.034, 0.10), (0.034, 0.15), (0, 0.152)], 0.008), k, parent=g)
    for sx in (-1, 1):
        b = group((sx * 0.36, 0.60, 0), (-90, 0, 0), g)
        b.rotation_euler = (rad(-90), 0, 0); t = group((0, 0, 0), (0, sx * 31, 0), b)
        lathe([(0.27 * sin(rad(a)), 0.02 + 0.21 * cos(rad(a))) for a in range(0, 91, 3)] + [(0.262, 0.012)], ch, parent=t)
        lathe([(0, -0.10), (0.024, -0.10), (0.024, 0.05), (0, 0.05)], ch, parent=t)
        lathe(rounded([(0, 0.22), (0.032, 0.225), (0.032, 0.265), (0, 0.272)], 0.01), ch, parent=t)
        f = group((sx * 0.34, -0.50, 0), (90, 0, 0), g); f2 = group((0, 0, 0), (0, sx * -24, 0), f)
        lathe(rounded([(0, -0.02), (0.036, 0.0), (0.024, 0.20), (0.040, 0.265), (0, 0.285)], 0.012), ch, parent=f2)
    hm = group((0, 0.62, 0), (-90, 0, 0), g)
    lathe([(0, -0.02), (0.016, -0.02), (0.016, 0.21), (0, 0.21)], ch, parent=hm)
    lathe(rounded([(0, 0.18), (0.065, 0.18), (0.065, 0.27), (0, 0.27)], 0.015), ch, parent=hm)
    cu = bpy.data.curves.new("handle", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 0.021; cu.bevel_resolution = 6; cu.resolution_u = 24
    sp = cu.splines.new("BEZIER"); sp.bezier_points.add(2)
    for bp, co in zip(sp.bezier_points, ((-0.36, 0.86, 0), (0, 1.10, 0), (0.36, 0.86, 0))): bp.co = co; bp.handle_left_type = bp.handle_right_type = "AUTO"
    add("handle", cu, ch, parent=g)
    return g


def night(q):
    """Two in the morning: a customer writes, the assistant answers and takes the order."""
    studio(*q, sweep="#4327b0", sun=2.3, fill=0.32, az=-56, el=34)
    bpy.data.objects["sun"].data.color = (0.80, 0.84, 1.0)
    area((-3.6, -1.6, 3.6), (-0.4, 0, 0.7), 2.4, 2.4, 95, (0.82, 0.86, 1)); area((4.2, 1.6, 2.4), (0, 0, 0.6), 1.2, 2.6, 170, (1, 0.72, 0.46))
    clock((-0.72, 0.28, 0), 10)
    ph = standing_phone("chat0.png", (0.56, -0.18, 0), -12, 12, e=1.05)
    ph.scale = (1.16,) * 3
    # the light of the screen on the table
    area((0.52, -0.52, 0.75), (0.30, -1.6, 0), 0.6, 1.3, 3.2, (0.90, 0.86, 1))
    tex = next(n for n in bpy.data.materials["scrchat0.png"].node_tree.nodes if n.type == "TEX_IMAGE")
    pics = [bpy.data.images.load(os.path.join(TEX, f"chat{i}.png"), check_existing=True) for i in range(6)]
    c = Camera((-0.08, 0.0, 0.90), 8.6, 0, 11, 85, 9, (0.2, -0.2, 0.9))
    def anim(u):
        tex.image = pics[0 if u < 0.12 else 1 if u < 0.24 else 2 if u < 0.58 else 3 if u < 0.70 else 4 if u < 0.80 else 5]
        c.turn(-10 + 20 * u)
    return anim


def dominoes(q):
    """One push, and the rest happens by itself. Every tile carries the X of the logo."""
    studio(*q, sweep="#e3e0e8", sun=3.2, fill=0.5, az=-64, el=36)
    N, h, w, d, s = 22, 0.96, 0.48, 0.15, 0.40
    ivory, pip = mat("ivory", "#f7f5f1", 0.24, vary=0.05, scale=5), mat("pip", "#17151b", 0.35)
    vio = mat("domv", "#5a1fe0", 0.24, vary=0.05, scale=5)
    # a gentle S across the table
    path, hd = [], []
    x, y = -3.1, 1.75
    for i in range(N):
        a = rad(-14 - 30 * sin(pi * i / (N - 1) * 1.55 + 0.35))
        path.append((x, y)); hd.append(a); x += s * cos(a); y += s * sin(a)
    tiles, lil = [], mat("domx", "#cdb9ff", 0.3)
    for i in range(N):
        g = group((*path[i], 0), (0, 0, math.degrees(hd[i])))
        t = group((0, 0, 0), parent=g)                       # turns about its front bottom edge
        body = vio if i == 13 else ivory
        box((d, w, h), body, (-d / 2, 0, h / 2), bevel=0.028, parent=t, seg=4)
        for side in (0, 1):
            f = group((0.0 if side == 0 else -d, 0, h / 2), parent=t)
            f.rotation_euler = (rad(90), 0, rad(90 if side == 0 else -90))
            logo_x(w * 0.62, 0.012, ivory if i == 13 else pip, lil if i == 13 else vio, f)
        tiles.append(t)
    hit = math.asin((s - d) / h)
    c = Camera((-0.15, 0.25, 0.36), 10.6, 26, 24, 85, 5.6, (0.5, 0.1, 0.5))
    def anim(u):
        wave = 4.0 + 12.5 * u
        head = int(wave)
        ang = [0.0] * N
        ang[head] = hit * (wave - head) ** 1.6
        for i in range(head - 1, -1, -1):                    # each one rests on the back of the next
            b = ang[i + 1]
            ang[i] = min(rad(86), b + math.asin(max(-1, min(1, (s * cos(b) - d) / h))))
        for t, a in zip(tiles, ang): t.rotation_euler = (0, a, 0)
        c.turn(-4 + 8 * u)
    return anim


def wire(q):
    """The screens of our own site, printed and marked up."""
    studio(*q, sweep="#cfc6ee", sun=3.0, fill=0.55, az=-48, el=40)
    face(4.6, 3.45, mat("matt", img="mat.png", rough=0.6, grain=0.12, scale=120), (0.1, 0.25, 0.022), (0, 0, 9))
    slab(4.7, 3.55, 0.08, 0.02, mat("matedge", "#1c1436", 0.6), (0.1, 0.25, 0.010), (0, 0, 9))
    sheets = []
    for i, (x, y, a, n) in enumerate(((-1.22, 0.42, 13, "sh2"), (0.06, 0.12, 1, "sh1"), (1.32, 0.40, -9, "sh3"))):
        g = group((x, y, 0.03 + i * 0.03), (0, 0, a))
        curl = lambda u, v, i=i: ((u - 0.5) * 1.12, (v - 0.5) * 2.16, 0.004 + 0.16 * max(0, u * 0.55 + v * 0.75 - 0.86) ** 2 * (1 + 0.4 * i) + 0.05 * max(0, 0.22 - v) ** 2 * 8)
        grid(curl, 24, 40, mat(n, img=n + ".png", rough=0.9, grain=0.10, scale=70), 0.004, parent=g)
        sheets.append((g, x))
    # pencil: hexagonal, sharpened, with a dark tip
    p = group((0.98, -0.95, 0.085), (0, 0, 28))
    def hexa(r0, x0, r1, x1, m):
        vs = [(x, r * cos(pi / 3 * i), r * sin(pi / 3 * i)) for x, r in ((x0, r0), (x1, r1)) for i in range(6)]
        me = bpy.data.meshes.new("hex"); me.from_pydata(vs, [], [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6) for i in range(6)] + [tuple(range(6)), tuple(range(6, 12))])
        o = add("hex", soft(me, 20), m, parent=p); b = o.modifiers.new("b", "BEVEL"); b.width = 0.006; b.segments = 3; return o
    hexa(0.045, -0.62, 0.045, 1.0, mat("lacq", "#141218", 0.25))
    lathe([(0.043, 0), (0.012, 0.19)], mat("cedar", "#d8ae7c", 0.75, grain=0.2, scale=30), (-0.62, 0, 0), (0, -90, 0), p)
    lathe([(0.0125, 0.188), (0.002, 0.245), (0, 0.246)], mat("lead", "#26242b", 0.35), (-0.62, 0, 0), (0, -90, 0), p)
    lathe(rounded([(0.0, 0), (0.046, 0), (0.046, 0.05), (0, 0.05)], 0.008), mat("dip", "#5a1fe0", 0.25), (0.99, 0, 0), (0, 90, 0), p)
    p.location.z = 0.10 + 0.045
    c = Camera((0.08, 0.02, 0.05), 11.6, 4, 52, 85, 8)
    def anim(u):
        k = 1 - ease(u, 0, 0.6)
        for g, x in sheets: g.location.x = x * (1 - 0.35 * k)
        c.turn(-7 + 14 * u)
    return anim


def cards(q):
    """Thick stock, painted edges."""
    studio(*q, sweep="#6b3ae2", sun=3.0, fill=0.5, az=-54, el=36)
    w, h, t = 1.50, 0.90, 0.034
    edge = mat("edge", "#8d5bff", 0.6); wh = paper("whc", "#f5f3f0")
    dark = mat("cardw", img="cardw.png", rough=0.62, grain=0.10, scale=110); lite = mat("cardb", img="cardb.png", rough=0.85, grain=0.10, scale=110)
    def one(img, loc, rot, em):
        g = group(loc, rot)
        box((w, h, t), em, bevel=0.002, parent=g, seg=1)
        face(w - 0.002, h - 0.002, img, (0, 0, t / 2 + 0.0006), parent=g)
        return g
    rng = random.Random(3)
    n = 15
    for i in range(n):
        one(dark, (-0.62 + rng.uniform(-0.012, 0.012), 0.45 + rng.uniform(-0.012, 0.012), t * (i + 0.5)), (0, 0, 20 + rng.uniform(-1.6, 1.6)), edge)
    # one leaning on the stack, one flat in front
    a = one(lite, (0.86, -0.34, 0), (0, 0, 0), mat("edge2", "#6b2cf5", 0.6))
    a.rotation_euler = (rad(0), rad(0), rad(-13)); a.location = (0.78, -0.62, t / 2)
    b = one(dark, (0, 0, 0), (0, 0, 0), edge)
    B = Matrix.Translation((0.93, 0.62, 0)) @ Matrix.Rotation(rad(-12), 4, "Z") @ Matrix.Rotation(rad(66), 4, "X") @ Matrix.Translation((0, h / 2, t / 2))
    b.matrix_world = B
    s = group((0.93, 0.62, 0), (0, 0, -12)); box((0.7, 0.22, 0.34), mat("prop", "#4a17c4", 0.8), (0, 0.42, 0.17), parent=s)
    # the logo itself, standing behind them
    logo_word(0.66, 0.2, mat("logow", "#f7f5fb", 0.35), mat("logol", "#17131f", 0.3), None, (0.10, 3.1, 0.0), (90, 0, -3))
    c = Camera((0.12, 0.72, 0.42), 11.6, 0, 26, 85, 9, (0.1, 0.4, 0.3))
    return lambda u: c.turn(-10 + 20 * u)


def sheet(q):
    """One page, top to bottom."""
    studio(*q, sweep="#dad6e4", sun=3.0, fill=0.55, az=-50, el=42, wall=8.0)
    W, L = 1.42, 5.2
    # hangs from a clip, sweeps onto the table and rolls up at the end
    P, x, y, a = [], 0.0, 0.0, 0.0
    n = 260
    for i in range(n + 1):
        s = i / n * L
        P.append((y, x))
        if s < 1.75: a = rad(3)
        elif s < 2.95: a = rad(3) + rad(87) * ease(s, 1.75, 2.95)
        elif s < 4.35: a = rad(90)
        else: a = rad(90) + rad(330) * ((s - 4.35) / (L - 4.35)) ** 1.15
        y -= sin(a) * L / n; x -= cos(a) * L / n
    top = -min(p[1] for p in P if p[0] > -2.6) + 0.012
    g = group((0, 1.05, top), (0, 0, 0))
    def f(u, v):
        y, z = P[min(n, round((1 - v) * n))]
        return ((u - 0.5) * W, y, z + 0.018 * sin(u * pi) * ease(1 - v, 0, 0.1) * (1 if z > -1.6 else 0))
    grid(f, 12, n, mat("page", img="page.png", rough=0.78, grain=0.05, scale=70), 0.006, parent=g)
    blk = mat("clipm", "#121015", 0.35, vary=0.06, scale=6)
    for sx in (-0.42, 0.42):
        k = group((sx, 0.0, -0.03), parent=g)
        me = bpy.data.meshes.new("clip"); me.from_pydata([(x, y, z) for x in (-0.15, 0.15) for y, z in ((-0.016, -0.14), (-0.075, 0.09), (0.075, 0.09), (0.016, -0.14))], [], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)])
        o = add("clip", me, blk, parent=k); so = o.modifiers.new("s", "SOLIDIFY"); so.thickness = 0.014; be = o.modifiers.new("b", "BEVEL"); be.width = 0.004; be.segments = 2
        for sy in (-1, 1):
            cu = bpy.data.curves.new("wire", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 0.009; cu.bevel_resolution = 6
            sp = cu.splines.new("BEZIER"); pts = [(-0.06, sy * 0.075, 0.08), (-0.055, sy * 0.06, 0.24), (0, sy * 0.05, 0.31), (0.055, sy * 0.06, 0.24), (0.06, sy * 0.075, 0.08)]
            sp.bezier_points.add(4)
            for bp, co in zip(sp.bezier_points, pts): bp.co = co; bp.handle_left_type = bp.handle_right_type = "AUTO"
            add("wire", cu, steel(), parent=k)
    # the rail it hangs from
    z = top + 0.21
    lathe([(0, -2.6), (0.026, -2.6), (0.026, 2.6), (0, 2.6)], blk, (0, 1.05, z + 0.02), (0, 90, 0))
    c = Camera((0.06, 0.0, 1.16), 12.0, 24, 14, 85, 11, (0, 0.8, 1.6))
    return lambda u: c.turn(-9 + 18 * u, 0)


def screw(q):
    """Maintenance, down to the last screw. Its cross is our X."""
    s = studio(*q, sweep="#6b3ae2", sun=2.8, fill=0.4, az=-58, el=40)
    area((-3.5, 1.5, 4.5), (0, 0, 0), 3, 3, 170); area((4.5, -1.0, 2.2), (0, 0, 0.2), 0.8, 4, 70, (0.85, 0.8, 1))
    pl = mat("anod", "#6b3ae2", 0.42, 0.0, grain=0.16, scale=70)
    # plate with countersunk holes; everything is 10x life size, like a macro shot
    plate = box((9, 7, 0.5), pl, (0.6, 0.6, 0.25), bevel=0.06)
    spots = [(-0.25, -0.1), (2.75, 1.55), (-3.1, 1.75)]
    def cut(o, tool):
        m = o.modifiers.new("c", "BOOLEAN"); m.operation = "DIFFERENCE"; m.object = tool; m.solver = "EXACT"; tool.hide_render = True; tool.hide_viewport = False; tool.display_type = "WIRE"
    for x, y in spots:
        cut(plate, lathe([(0, -0.3), (0.42, -0.3), (0.42, 0.18), (0.90, 0.47), (0.90, 0.7), (0, 0.7)], None, (x, y, 0), n=96))
    st = mat("screwm", "#cbcad0", 0.27, 1.0, vary=0.03, scale=3)
    def one(x, y, a):
        g = group((x, y, 0), (0, 0, a))
        hd = lathe(rounded([(0, 0.16), (0.38, 0.16), (0.86, 0.455), (0.86, 0.485), (0.70, 0.55), (0.35, 0.592), (0, 0.60)], 0.02), st, parent=g, n=160, angle=40)
        for k in (0, 90):                                   # tapered cross recess
            bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
            for v in bm.verts:
                up = v.co.z > 0
                v.co = Vector((v.co.x * (1.12 if up else 0.66), v.co.y * (0.235 if up else 0.15), 0.72 if up else 0.27))
            bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).z) > 0.1], offset=0.03, segments=3, affect="EDGES")
            me = bpy.data.meshes.new("cr"); bm.to_mesh(me); bm.free()
            t = add("cr", me, None, (0, 0, 0), (0, 0, k), g); cut(hd, t)
        b = hd.modifiers.new("b", "BEVEL"); b.width = 0.012; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = rad(50)
        # thread, seen when it backs out
        lathe([(0.36, z / 40 + (0.02 if z % 2 else 0)) if z % 2 else (0.29, z / 40) for z in range(-30, 7)], st, parent=g)
        return g
    main = one(*spots[0], 45); one(*spots[1], 12); one(*spots[2], 70)
    # our name, raised on the plate
    logo_word(0.36, 0.07, mat("logow", "#f7f5fb", 0.35), mat("logol", "#17131f", 0.3), None, (1.72, -0.72, 0.5), (0, 0, 0))
    # driver
    d = group((*spots[0], 0), (0, 0, 45))
    tip = group(parent=d)
    for k in (0, 90):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            up = v.co.z > 0
            v.co = Vector((v.co.x * (1.0 if up else 0.42), v.co.y * (0.20 if up else 0.12), 1.35 if up else 0.32))
        me = bpy.data.meshes.new("t"); bm.to_mesh(me); bm.free()
        o = add("t", me, brushed(), (0, 0, 0), (0, 0, k), tip); b = o.modifiers.new("b", "BEVEL"); b.width = 0.02; b.segments = 3
    lathe(rounded([(0.0, 0.98), (0.30, 1.0), (0.44, 1.42), (0.44, 6.5)], 0.05), brushed(), parent=tip)
    lathe(rounded([(0.44, 3.7), (0.62, 3.72), (0.80, 4.0), (0.80, 9.0)], 0.06), mat("grip", "#100e14", 0.5, grain=0.2, scale=60), parent=tip)
    c = Camera((0.62, 0.25, 0.8), 13.2, 0, 42, 85, 1.6, (spots[0][0], spots[0][1] - 0.3, 0.6))
    def anim(u):
        a = 90 * ease(u, 0.0, 0.34)                          # last quarter turn, then the driver lifts off
        tip.location.z = 1.5 * ease(u, 0.36, 0.62); tip.location.x = 0.5 * ease(u, 0.36, 0.62)
        d.rotation_euler = (0, 0, rad(-45 + a)); main.rotation_euler = (0, 0, rad(-45 + a))
        main.location.z = d.location.z = 0.07 * (1 - ease(u, 0, 0.34))
        c.turn(-5 + 10 * u)
    return anim


def puzzle(q):
    """Our own site as a jigsaw, and the missing piece going back in."""
    studio(*q, sweep="#1a1328", sun=3.3, fill=0.55, az=-46, el=40)
    W, H, NX, NY, T = 4.0, 2.5, 6, 4, 0.11
    pw, ph = W / NX, H / NY
    rng = random.Random(4)
    side = {}
    def edge(a, b, way):
        """A side of a piece from a to b, with its tab to the left (way 1), to the right (-1) or none (0)."""
        a, b = Vector(a), Vector(b)
        if not way: return [a]
        d, n = b - a, Vector((-(b - a).y, (b - a).x)) * way
        L = min(pw, ph) / d.length
        out = [a]
        neck, r, c0 = 0.085 * L, 0.125 * L, 0.155 * L
        out += [a + d * (0.5 - neck - 0.04 * L), a + d * (0.5 - neck) + n * 0.02 * L]
        a0 = math.asin(neck / r)
        for i in range(25):
            t = -pi / 2 - a0 - (2 * pi - 2 * a0) * i / 24
            out.append(a + d * (0.5 + r * cos(t)) + n * (c0 + r * sin(t)))
        return out + [a + d * (0.5 + neck) + n * 0.02 * L, a + d * (0.5 + neck + 0.04 * L)]
    face_m, card = mat("site", img="site-desktop.png", rough=0.42, grain=0.03, scale=150), mat("board", "#6b2cf5", 0.7, grain=0.1, scale=80)
    root = group((0, 0, 0), (0, 0, 7))
    lost = None
    for j in range(NY):
        for i in range(NX):
            x0, y0 = -W / 2 + i * pw, -H / 2 + j * ph
            P4 = [(x0, y0), (x0 + pw, y0), (x0 + pw, y0 + ph), (x0, y0 + ph)]
            pts = []
            for k, (key, edge_of) in enumerate(((("h", i, j), j == 0), (("v", i + 1, j), i == NX - 1), (("h", i, j + 1), j == NY - 1), (("v", i, j), i == 0))):
                a, b = P4[k], P4[(k + 1) % 4]
                if edge_of: pts += edge(a, b, 0); continue
                w = side.setdefault(key, rng.choice((1, -1)))
                pts += edge(a, b, w) if k in (0, 1) else [Vector(a)] + edge(b, a, w)[:0:-1]
            cx, cy = x0 + pw / 2, y0 + ph / 2
            bm = bmesh.new()
            f = bm.faces.new([bm.verts.new((p.x - cx, p.y - cy, 0)) for p in pts])
            if f.normal.z < 0: f.normal_flip()
            top = bmesh.ops.extrude_face_region(bm, geom=[f])["geom"]
            bmesh.ops.translate(bm, vec=(0, 0, T), verts=[v for v in top if isinstance(v, bmesh.types.BMVert)])
            bm.normal_update()
            rim = [e for e in bm.edges if all(v.co.z > T / 2 for v in e.verts)]
            bmesh.ops.bevel(bm, geom=rim, offset=0.009, segments=2, profile=0.6, affect="EDGES", clamp_overlap=True)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            uv = bm.loops.layers.uv.new()
            for fc in bm.faces:
                fc.material_index = 0 if fc.normal.z > 0.3 else 1
                fc.smooth = True
                for lp in fc.loops:
                    lp[uv].uv = ((lp.vert.co.x + cx + W / 2) / W, (lp.vert.co.y + cy + H / 2) / H)
            me = bpy.data.meshes.new("piece"); bm.to_mesh(me); bm.free()
            me.set_sharp_from_angle(angle=rad(30))
            me.materials.append(face_m); me.materials.append(card)
            o = add("piece", me, None, (cx, cy, 0), (0, 0, 0), root)
            if (i, j) == (4, 2): lost = o
    home = lost.location.copy()
    c = Camera((0.34, 0.06, 0.14), 11.8, -3, 46, 85, 8, (0.8, 0.3, 0.3))
    def anim(u):
        k = 1 - ease(u, 0.12, 0.9)
        lost.location = home + Vector((0.34 * k, -0.30 * k, 0.95 * k))
        lost.rotation_euler = (rad(16 * k), rad(-20 * k), rad(-24 * k))
        c.turn(-7 + 14 * u)
    return anim


def slate(q):
    """The clap that starts a take, the reel of our own films, and the button that plays them."""
    studio(*q, sweep="#cbbcf7", sun=3.1, fill=0.55, az=-50, el=42)
    W, H, D, S = 2.42, 1.578, 0.10, 0.263
    body, edge = mat("slateb", "#141118", 0.5), mat("sticke", "#1b1722", 0.45)
    g = group((-0.42, 0.42, 0), (0, 0, 13))
    t = group((0, 0, 0.02), (-9, 0, 0), g)
    box((W, D, H), body, (0, 0, H / 2), bevel=0.022, parent=t)
    face(W - 0.05, (W - 0.05) * 900 / 1380, mat("slatef", img="slate.png", rough=0.55, grain=0.05, scale=120), (0, -D / 2 - 0.002, H / 2), (90, 0, 0), t)
    box((0.5, 0.5, 0.9), edge, (0, 0.42, 0.45), parent=g)
    def stick(img, z, parent):
        box((W, D, S), edge, (W / 2, 0, z + S / 2), bevel=0.012, parent=parent)
        face(W - 0.03, S - 0.03, mat(img, img=img + ".png", rough=0.4), (W / 2, -D / 2 - 0.002, z + S / 2), (90, 0, 0), parent)
    low = group((-W / 2, 0, H + 0.012), parent=t); stick("stick", 0, low)
    top = group((-W / 2 + 0.07, 0, H + 0.012 + S + 0.012), parent=t); arm = group((-0.07, 0, 0), parent=top); stick("stickb", 0, arm)
    for x, z in ((0.10, H + 0.012 + S * 0.5), (0.10, H - 0.12)):
        lathe(rounded([(0, 0), (0.05, 0), (0.05, 0.022), (0, 0.022)], 0.008), steel(), (-W / 2 + x, -D / 2 - 0.002, z), (90, 0, 0), t)
    # a play button, solid
    r, k, pts = 0.13, 0.40, []
    for a0 in (0, 120, 240):
        c0 = Vector((cos(rad(a0)), sin(rad(a0)))) * k
        pts += [(c0.x + r * cos(rad(a0 - 60 + 10 * i)), c0.y + r * sin(rad(a0 - 60 + 10 * i)), 0, 1) for i in range(13)]
    c = bpy.data.curves.new("play", "CURVE"); c.dimensions, c.fill_mode = "2D", "BOTH"
    c.extrude, c.bevel_depth, c.bevel_resolution = 0.10, 0.05, 6
    s = c.splines.new("POLY"); s.points.add(len(pts) - 1); s.points.foreach_set("co", np.array(pts).ravel()); s.use_cyclic_u = True
    pg = group((1.42, -0.12, 0.53), (0, 0, -20)); play = add("play", c, mat("playv", "#6b2cf5", 0.26, vary=0.05, scale=5), (0, 0, 0), (90, 0, 0), pg)
    # the reel, unrolled across the table and lifting at both ends
    L, w = 5.0, 5.0 * 640 / 3000
    def strip(u, v):
        x = (u - 0.5) * L
        return (x, -1.18 + 0.10 * sin(x * 1.3) + (v - 0.5) * w, 0.012 + 0.05 * (1 + sin(x * 2.6 + 0.8)) + 0.05 * max(0, abs(x) - 1.5) ** 2)
    grid(strip, 200, 6, mat("reel", img="reel.png", rough=0.28), thick=0.006, rot=(0, 0, 5))
    cam = Camera((0.12, 0.0, 0.90), 12.5, 0, 19, 85, 11, (0, -0.3, 0.6))
    def anim(u):
        shut = ease(u, 0.08, 0.5) ** 2
        top.rotation_euler = (0, -rad(27 * (1 - shut) + 3.2 * sin(pi * ease(u, 0.5, 0.72))), 0)
        play.rotation_euler = (rad(90), rad(0), rad(0)); pg.rotation_euler = (0, 0, rad(-34 + 34 * u))
        cam.turn(-8 + 16 * u)
    return anim


def layer(img, w, h, r, d, loc, parent, edge="#dcd6ee", emit=0.85):
    """A piece of a screen as a thin solid, its picture on top."""
    g = group(loc, parent=parent)
    pts = [(sx * (w / 2 - r) + r * cos(rad(a0 + 6 * i)), sy * (h / 2 - r) + r * sin(rad(a0 + 6 * i))) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for i in range(16)]
    n = len(pts)
    side = bpy.data.meshes.new("side"); side.from_pydata([(x, y, z) for z in (0, d) for x, y in pts], [], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n))[::-1]])
    soft(side); add("side", side, mat(edge, edge, 0.4), parent=g)
    pts = [(x, y, d) for x, y in pts]
    me = bpy.data.meshes.new("layer"); me.from_pydata(pts, [], [tuple(range(len(pts)))])
    uv = me.uv_layers.new()
    for l in me.loops:
        x, y, _ = pts[l.vertex_index]; uv.data[l.index].uv = (x / w + 0.5, y / h + 0.5)
    add("layer", me, mat(img, img=img + ".png", rough=0.25, emit=emit), parent=g)
    return g


def app(q):
    """Our own app coming together: every part of its screen settles onto the phone. Behind it, the same app on a second phone."""
    studio(*q, sweep="#a386f7", sun=3.0, fill=0.55, az=-50, el=42)
    K, T = 1.62, 52
    hold = group((-0.62, -0.10, 0.77 * K * sin(rad(T)) + 0.05), (T, 0, 14)); hold.scale = (K,) * 3
    phone("app-base.png", hold, e=0.9)
    # the wedge it rests on
    box((0.5 * K, 0.4, 0.9), mat("plinth", "#1a181f", 0.6), (-0.80, 0.62, 0.45), (0, 0, 14))
    # places on the screen, measured on the running app: 360 x 805
    W, H = 0.72 - 0.056, 1.54 - 0.056
    s = W / 360
    at = lambda x, y, w, h: ((x + w / 2) * s - W / 2, H / 2 - (y + h / 2) * H / 805, w * s, h * H / 805)
    parts = []
    for i, (name, box_, r) in enumerate([(f"app-row{i}", (24, 272.5 + 78 * i, 312, 68), 20) for i in range(4)] + [("app-nav", (20, 713, 320, 72), 36), ("app-plus", (152, 721, 56, 56), 28)]):
        x, y, w, h = at(*box_)
        parts.append((layer(name, w, h, min(r * s, h / 2 - 0.0002), 0.016, (x, y, 0), hold, {4: "#0c0b0f", 5: "#4d18c4"}.get(i, "#dcd6ee")), x, y, i))
    standing_phone("app-stats.png", (1.12, 0.66, 0), -14, 12, e=1.0).scale = (1.5,) * 3
    # its icon, as it sits on the home screen
    ic = group((0.66, -0.86, 0), (0, 0, -22)); tile = group((0, 0, 0.30), (78, 0, 0), ic)
    slab(0.58, 0.58, 0.135, 0.13, mat("icon", "#6b2cf5", 0.28), (0, 0, 0), bevel=0.02, parent=tile)
    logo_x(0.25, 0.03, mat("iconx", "#ffffff", 0.35), mat("iconx2", "#cbb8ff", 0.35), tile, (0, 0, 0.064))
    c = Camera((0.18, 0.05, 1.08), 9.6, 2, 15, 85, 11, (-0.5, -0.2, 1.0))
    def anim(u):
        for g, x, y, i in parts:
            o = (5, 4, 3, 2, 0, 1)[i]                       # from the bar at the bottom to the top row
            k = 1 - ease(u, 0.08 * o, 0.52 + 0.08 * o)
            g.location = (x, y, 0.0425 + 0.44 * k + (0.017 + 0.10 * k if i == 5 else 0))
        c.turn(-9 + 18 * u)
    return anim


def pair(item, img, sweep, x=-0.62, scale=1.0, tilt=11, **k):
    """The product, and its page in the store."""
    def shot(q):
        studio(*q, sweep=sweep, **{"sun": 3.1, "fill": 0.5, "az": -54, "el": 38, **k})
        item((x, -0.05, 0), 12).scale = (scale,) * 3
        standing_phone(img, (0.58, 0.05, 0), -13, e=1.0)
        c = Camera((0.0, 0.05, 0.76), 7.7, 0, tilt, 85, 11)
        return lambda u: c.turn(-11 + 22 * u)
    return shot


def alone(item, sweep="#e8e5ec", z=0.62, dist=4.9, scale=1.0):
    """The picture used on the store page itself."""
    def shot(q):
        studio(*q, sweep=sweep, sun=3.0, fill=0.55, az=-50, el=40)
        item((0, 0, 0), 14).scale = (scale,) * 3
        c = Camera((0.05, 0, z), dist, 0, 10, 85)
        return lambda u: c.turn(0)
    return shot


PRODUCTS = {
    "website-development": web, "ecommerce-development": shop, "ai-assistant": night, "ai-automation": dominoes,
    "ui-ux-design": wire, "brand-identity": cards, "landing-pages": sheet, "website-maintenance": screw, "website-fixing": puzzle, "motion-graphics": slate, "mobile-app": app,
    "salla": pair(oud, "salla.png", "#d9d2c6", scale=1.15), "zid": pair(coffee, "zid.png", "#c7b6f5", x=-0.66), "shopify": pair(candle, "shopify.png", "#dfe0d8", x=-0.64, scale=1.12, tilt=19),
}
PARTS = {"p_oud": alone(oud), "p_coffee": alone(coffee, "#e6e0f0", 0.8, 5.6), "p_candle": alone(candle, "#e9e6df", 0.5, 4.2)}
