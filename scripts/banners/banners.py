"""NOVIX home banners: three 3D scenes on a clear background, so the page draws the stage behind them.
python banners.py OUT FRAMES WIDTH SAMPLES name...   (names: web, shop, ai)"""
import os, sys, time
BANNERS = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(BANNERS, "..", "products"))
sys.dont_write_bytecode = True
import bpy
import products as P
from studio import *


def clear_stage(tint, shadow=0.9):
    """Swaps the paper sweep for an invisible floor that only keeps the shadows."""
    for o in list(bpy.data.objects):
        if o.type == "MESH" and o.active_material and o.active_material.name == "sweep":
            bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
    f = bpy.context.object
    f.is_shadow_catcher = True
    s = bpy.context.scene
    s.render.film_transparent = True
    s.render.image_settings.color_mode = "RGBA"
    s.world.node_tree.nodes["Background"].inputs[0].default_value = (*lin(tint), 1)


def web(q):
    """A site and its dashboard: the dashboard on the laptop, the site on the phone."""
    studio(*q, sweep="#ece6ff", sun=2.7, fill=0.62, az=-52, el=40)
    clear_stage("#efeaff")
    area((-3.8, -1.4, 3.4), (0, 0.4, 0.8), 2.6, 2.6, 110, (0.86, 0.82, 1))
    area((4.2, 2.2, 2.6), (0, 0.4, 0.9), 1.0, 3.0, 220, (0.55, 0.38, 1))       # violet rim from behind
    p, open_ = P.laptop(os.path.join(BANNERS, "tex-dash.png"), (-0.55, 0.75, 0), 18)
    open_(108)
    ph = P.standing_phone(os.path.join(BANNERS, "tex-site.png"), (2.05, -0.55, 0), -18, 12, e=1.0)
    ph.scale = (1.12,) * 3
    c = Camera((0.30, 0.0, 1.0), 13.3, 0, 13, 85, 5.6, (0.4, -0.2, 1.0))
    return lambda u: c.turn(-8 + 16 * u, 2 - 4 * u)


def shop(q):
    anim = P.shop(q)
    clear_stage("#7d52f0")
    area((-3.6, 2.4, 3.0), (0, 0, 0.6), 1.0, 3.0, 160, (0.80, 0.70, 1))
    return anim


def ai(q):
    anim = P.night(q)
    clear_stage("#4a35b8")
    # keep one moment of the chat on the phone (the answer with the product), so only the camera moves
    tex = next(n for n in bpy.data.materials["scrchat0.png"].node_tree.nodes if n.type == "TEX_IMAGE")
    chat = bpy.data.images.load(os.path.join(TEX, "chat2.png"), check_existing=True)
    def a(u):
        anim(u)
        tex.image = chat
    return a


SCENES = {"web": web, "shop": shop, "ai": ai}

if __name__ == "__main__":
    out, frames, width, samples = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
    for name in sys.argv[5:] or list(SCENES):
        anim = SCENES[name](((width, width * 4 // 5), samples))
        bpy.context.scene.render.use_persistent_data = True
        t = time.time()
        for i in range(frames):
            path = f"{out}/{name}/{i:02d}.png"
            if os.path.exists(path):
                continue
            anim(i / (frames - 1) if frames > 1 else float(os.environ.get("U", 0.5)))
            bpy.context.scene.render.filepath = path
            bpy.ops.render.render(write_still=True)
        print("DONE", name, round(time.time() - t, 1), flush=True)
