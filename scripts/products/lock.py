"""The code lock of the password email. python lock.py OUT WIDTH SAMPLES [digit...] : one picture per digit, for pack-lock.mjs."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
from products import logo_word

VIOLET = "#7230f5"


def ring(img, r, w, x, parent=None, n=10):
    """A ring of n characters on the X axis. Returns turn(k): the k-th character faces the front."""
    g = group((x, 0, 0), parent=parent)
    white = mat("ringside", "#f4f1fb", 0.32)
    b = 0.035
    grid(lambda u, v: ((u - 0.5) * (w - 2 * b), -r * cos(2 * pi * v), r * sin(2 * pi * v)), 1, 160, mat("ring" + img, img=img, rough=0.3), parent=g)
    for s in (-1, 1):
        lathe([(0, w / 2)] + [(r - b + b * cos(rad(a)), w / 2 - b + b * sin(rad(a))) for a in range(90, -1, -15)], white, rot=(0, 90 * s, 0), parent=g, n=160)
    def turn(k, g=g): g.rotation_euler = (2 * pi * (1 - (k + 0.5) / n), 0, 0)
    return turn


def slots(body, xs, w, h, y, depth, z):
    """Cuts one opening per ring."""
    for x in xs:
        c = box((w, depth, h), body.data.materials[0], (x, y, z), bevel=0.03, parent=body.parent); c.hide_render = True; c.display_type = "WIRE"
        m = body.modifiers.new("cut", "BOOLEAN"); m.object = c; m.operation = "DIFFERENCE"; m.solver = "EXACT"
    wn = body.modifiers.get("wn")
    if wn: body.modifiers.remove(wn)
    body.modifiers.new("wn", "WEIGHTED_NORMAL").keep_sharp = True


def lock(q):
    """The open padlock with six rings, all showing the digit d. The server joins one window from each picture into the customer's code."""
    studio(*q, sweep="#cbbcf7", sun=3.2, fill=0.55, az=-48, el=44)
    N, P, w, r, win = 6, 0.60, 0.53, 0.5, 0.68
    xs = [(i - (N - 1) / 2) * P for i in range(N)]
    W, H, D, zc = 4.02, 1.80, 1.16, 1.04
    g = group((0, 0.1, 0), (0, 0, 9))
    body = box((W, D, H), mat("lockb", VIOLET, 0.24, vary=0.04, scale=5), (0, 0, H / 2), bevel=0.16, seg=8, parent=g)
    slots(body, xs, w + 0.03, win, -0.55, 1.5, zc)
    axle = group((0, -D / 2 - 0.04 + r, zc), parent=g)
    rings = [[ring(f"ringd{k}.png", r, w, x, axle, 5) for x in xs] for k in (0, 1)]
    parts = [[o for t in s for o in t.__defaults__[0].children] for s in rings]
    logo_word(0.2, 0.05, mat("wordw", "#ffffff", 0.3), mat("wordx", "#a98bff", 0.3), g, (0, -D / 2 + 0.01, 0.30), (90, 0, 0))
    # the shackle: two legs and a half circle, turned open on its left leg
    R, tube, leg = 1.08, 0.18, 0.34
    arm = group((-R, 0.06, H + 0.34), (0, 0, 42), g)
    path = [(0, -0.9)] + [(0, leg * i / 6) for i in range(7)] + [(R - R * cos(rad(a)), leg + R * sin(rad(a))) for a in range(4, 180, 4)] + [(2 * R, leg - leg * i / 6) for i in range(7)] + [(2 * R, -0.22)]
    c = bpy.data.curves.new("arm", "CURVE"); c.dimensions = "3D"; c.bevel_depth, c.bevel_resolution, c.use_fill_caps = tube, 12, True
    s = c.splines.new("POLY"); s.points.add(len(path) - 1); s.points.foreach_set("co", np.array([(x, 0, z, 1) for x, z in path]).ravel()); s.use_smooth = True
    add("arm", c, steel(), parent=arm)
    dark = mat("collar", "#3a10b0", 0.3)
    lathe(rounded([(0.18, 0), (0.27, 0), (0.27, 0.035), (0.18, 0.035)], 0.012), dark, (-R, 0.06, H - 0.004), parent=g)
    lathe(rounded([(0.0, 0.004), (0.18, 0.004), (0.18, 0.035), (0.27, 0.035), (0.27, 0)], 0.012), dark, (R, 0.06, H - 0.004), parent=g)
    lathe([(0, 0.006), (0.18, 0.006)], mat("hole", "#0b0320", 0.8), (R, 0.06, H - 0.004), parent=g)
    area((-3.5, -3, 4.5), (0, 0, 1.2), 1.2, 4, 90)
    # a dark card for the steel to reflect
    for x, w2 in ((3.4, 1.6), (-1.0, 0.5)):
        k = box((w2, 0.02, 7), mat("card", "#07060a", 0.9), (x, -7, 3)); k.visible_camera = k.visible_shadow = k.visible_diffuse = False
    cam = Camera((0.06, 0, 1.70), 13.6, 0, 12, 85, 14, (0, -0.6, 0.9))
    def show(d):
        for k in (0, 1):
            for t in rings[k]: t(d % 5)
            for o in parts[k]: o.hide_render = k != d // 5
    return show


out, width, samples = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
show = lock(((width, width * 76 // 100), samples))
bpy.context.scene.render.use_persistent_data = True
for d in map(int, sys.argv[4:] or range(10)):
    show(d); bpy.context.scene.render.filepath = f"{out}/{d}.png"; bpy.ops.render.render(write_still=True)
print("DONE")
