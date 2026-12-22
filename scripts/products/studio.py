"""NOVIX product studio: a paper sweep, one hard light, one soft light, real materials.
Units: 1 = 10 cm. The camera looks along +Y, Z is up, the table is z = 0."""
import math, os, random
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, "tex")
PUBLIC = os.path.join(HERE, "..", "..", "public")
rad, sin, cos, pi = math.radians, math.sin, math.cos, math.pi


def lin(h):
    if not isinstance(h, str):
        return tuple(h)
    c = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def ease(t, a=0.0, b=1.0):
    x = min(1, max(0, (t - a) / (b - a)))
    return x * x * (3 - 2 * x)


# ---------------------------------------------------------------- materials
def mat(name, color="#ffffff", rough=0.5, metal=0.0, img=None, grain=0.0, scale=60.0, stretch=(1, 1, 1), vary=0.0, emit=0.0, **k):
    """A physical surface. grain: relief of its texture, vary: how unevenly it takes the light."""
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    new = nt.nodes.new
    b.inputs["Base Color"].default_value = (*lin(color), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    for key, v in k.items():
        b.inputs[key.replace("_", " ")].default_value = v
    if img:
        t = new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(img if os.path.isabs(img) else os.path.join(TEX, img), check_existing=True)
        t.extension = "EXTEND"
        if emit:
            b.inputs["Base Color"].default_value = (0.01, 0.01, 0.012, 1)
            nt.links.new(t.outputs[0], b.inputs["Emission Color"])
            b.inputs["Emission Strength"].default_value = emit
        else:
            nt.links.new(t.outputs[0], b.inputs["Base Color"])
    if grain or vary:
        tc, mp, n = new("ShaderNodeTexCoord"), new("ShaderNodeMapping"), new("ShaderNodeTexNoise")
        mp.inputs["Scale"].default_value = stretch
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = 6
        nt.links.new(tc.outputs["Object"], mp.inputs[0])
        nt.links.new(mp.outputs[0], n.inputs["Vector"])
        if grain:
            bp = new("ShaderNodeBump")
            bp.inputs["Strength"].default_value = grain
            bp.inputs["Distance"].default_value = 0.01
            nt.links.new(n.outputs[0], bp.inputs["Height"])
            nt.links.new(bp.outputs[0], b.inputs["Normal"])
        if vary:
            r = new("ShaderNodeMapRange")
            r.inputs["From Min"].default_value, r.inputs["From Max"].default_value = 0.3, 0.7
            r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = max(0.02, rough - vary), min(1, rough + vary)
            nt.links.new(n.outputs[0], r.inputs[0])
            nt.links.new(r.outputs[0], b.inputs["Roughness"])
    m.cycles.emission_sampling = "NONE"
    return m


def glass(name, color, ior=1.45, rough=0.0):
    m = mat(name, color, rough, Transmission_Weight=1.0, IOR=ior)
    nt = m.node_tree
    if "lp" in nt.nodes:
        return m
    b = nt.nodes["Principled BSDF"]
    lp, tr, mx = nt.nodes.new("ShaderNodeLightPath"), nt.nodes.new("ShaderNodeBsdfTransparent"), nt.nodes.new("ShaderNodeMixShader")
    lp.name = "lp"
    tr.inputs[0].default_value = (*lin(color), 1)
    nt.links.new(lp.outputs["Is Shadow Ray"], mx.inputs[0])
    nt.links.new(b.outputs[0], mx.inputs[1])
    nt.links.new(tr.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    return m


def paper(name, color, **k): return mat(name, color, 0.85, grain=0.12, scale=90, **k)
def steel(): return mat("steel", "#c9c8cd", 0.16, 1.0, vary=0.05, scale=9)
def brushed(): return mat("brushed", "#bdbcc2", 0.3, 1.0, grain=0.10, vary=0.08, scale=14, stretch=(1, 1, 60))
def alu(): return mat("alu", "#c4c4ca", 0.34, 1.0, grain=0.03, scale=300)
def black(): return mat("black", "#0d0c10", 0.42, vary=0.06, scale=8)
def gloss(): return mat("gloss", "#060608", 0.06)


# ---------------------------------------------------------------- shapes
def add(name, data, m=None, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = [rad(a) for a in rot]
    if m:
        data.materials.append(m)
    if parent:
        o.parent = parent
    return o


def group(loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    return add("g", None, None, loc, rot, parent)


def soft(me, angle=35):
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.set_sharp_from_angle(angle=rad(angle))
    return me


def box(size, m, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.01, parent=None, seg=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, profile=0.5, affect="EDGES")
    me = bpy.data.meshes.new("box"); bm.to_mesh(me); bm.free()
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    o = add("box", me, m, loc, rot, parent)
    if bevel:
        o.modifiers.new("wn", "WEIGHTED_NORMAL")
    return o


def face(w, h, m, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    """A flat picture in XY."""
    me = bpy.data.meshes.new("face")
    me.from_pydata([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [], [(0, 1, 2, 3)])
    me.uv_layers.new().data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
    return add("face", me, m, loc, rot, parent)


def slab(w, h, r, d, m, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, parent=None):
    """Rounded rectangle in XY, d thick."""
    c = bpy.data.curves.new("slab", "CURVE")
    c.dimensions, c.fill_mode = "2D", "BOTH"
    c.extrude, c.bevel_depth, c.bevel_resolution = d / 2 - bevel, bevel, 4
    b, pts = bevel, []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(13):
            a = rad(a0 + 7.5 * i)
            pts.append((sx * (w / 2 - b - r) + r * cos(a), sy * (h / 2 - b - r) + r * sin(a), 0, 1))
    s = c.splines.new("POLY"); s.points.add(len(pts) - 1); s.points.foreach_set("co", np.array(pts).ravel()); s.use_cyclic_u = True
    return add("slab", c, m, loc, rot, parent)


def lathe(profile, m, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, n=128, angle=30):
    """Spin (radius, z) around Z."""
    vs = [(r * cos(2 * pi * i / n), r * sin(2 * pi * i / n), z) for i in range(n) for r, z in profile]
    k = len(profile)
    fs = [(i * k + j, (i + 1) % n * k + j, (i + 1) % n * k + j + 1, i * k + j + 1) for i in range(n) for j in range(k - 1)]
    me = bpy.data.meshes.new("lathe"); me.from_pydata(vs, [], fs)
    return add("lathe", soft(me, angle), m, loc, rot, parent)


def rounded(profile, r=0.02, n=5):
    """Rounds the corners of a lathe profile."""
    out = [profile[0]]
    for p, q, s in zip(profile, profile[1:], profile[2:]):
        a, b, c = Vector(p), Vector(q), Vector(s)
        la, lc = (a - b).length, (c - b).length
        k = min(r, la * 0.45, lc * 0.45)
        p0, p1 = b + (a - b) / la * k, b + (c - b) / lc * k
        out += [tuple((1 - t) ** 2 * p0 + 2 * t * (1 - t) * b + t * t * p1) for t in (i / n for i in range(n + 1))]
    return out + [profile[-1]]


def grid(f, nu, nv, m, thick=0.0, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, close=False):
    """A surface from f(u, v) -> xyz, with matching picture coordinates."""
    vs = [tuple(f(i / nu, j / nv)) for j in range(nv + 1) for i in range(nu + 1)]
    fs = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    me = bpy.data.meshes.new("grid"); me.from_pydata(vs, [], fs)
    uv = me.uv_layers.new()
    ix = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", ix)
    uv.data.foreach_set("uv", np.stack([ix % (nu + 1) / nu, ix // (nu + 1) / nv], 1).ravel())
    me.polygons.foreach_set("use_smooth", [True] * len(fs))
    o = add("grid", me, m, loc, rot, parent)
    if thick:
        s = o.modifiers.new("t", "SOLIDIFY"); s.thickness = thick; s.offset = 0
    return o


# ---------------------------------------------------------------- the set
def studio(size=(1000, 800), samples=40, sweep="#e4e1ea", sun=3.0, fill=0.55, az=-52, el=42, wall=9.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    c = s.cycles
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold, c.adaptive_min_samples = samples, True, 0.04, 12
    c.use_denoising, c.denoiser = True, "OPENIMAGEDENOISE"
    c.use_light_tree = False
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 8, 3, 4, 8, 12
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 6
    s.render.resolution_x, s.render.resolution_y = size
    s.render.image_settings.file_format = "PNG"
    s.view_settings.view_transform = "Khronos PBR Neutral"   # keeps the brand violet violet
    s.view_settings.exposure = 0.12
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.86, 0.88, 1.0, 1); bg.inputs[1].default_value = fill
    # the paper: table, a wide bend, then straight up
    m = paper("sweep", sweep)
    R, Y = 5.0, wall
    def f(u, v):
        x = (u - 0.5) * 80
        L = v * 60 - 30
        if L < Y - R: return (x, L, 0)
        a = (L - (Y - R)) / R
        if a < pi / 2: return (x, Y - R + R * sin(a), R - R * cos(a))
        return (x, Y, R + (a - pi / 2) * R)
    grid(f, 2, 240, m)
    # hard key: a small, distant lamp. Its edge is what makes the picture read as a photograph.
    l = bpy.data.lights.new("sun", "SUN"); l.energy = sun; l.angle = rad(2.2); l.color = (1, 0.965, 0.92)
    o = add("sun", l)
    d = Vector((cos(rad(el)) * sin(rad(az)), -cos(rad(el)) * cos(rad(az)), sin(rad(el))))
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return s


def area(loc, to, w, h, power, color=(1, 1, 1), shadow=True, camera=False):
    l = bpy.data.lights.new("a", "AREA"); l.shape, l.size, l.size_y, l.energy, l.color = "RECTANGLE", w, h, power, color
    l.use_shadow = shadow
    o = add("a", l, None, loc)
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = camera
    return o


class Camera:
    """Orbits `look`: az 0 is straight on, el is height above the table, both in degrees."""

    def __init__(self, look, dist, az=0, el=18, lens=85, f=None, focus=None):
        c = bpy.data.cameras.new("c"); c.lens = lens; c.sensor_width = 36
        self.o = add("c", c); self.look, self.d, self.az, self.el, self.focus = Vector(look), dist, az, el, focus
        bpy.context.scene.camera = self.o
        if f:
            c.dof.use_dof = True; c.dof.aperture_fstop = f / 16
        self.turn(0)

    def turn(self, da, de=0):
        a, e = rad(self.az + da), rad(self.el + de)
        p = self.look + self.d * Vector((sin(a) * cos(e), -cos(a) * cos(e), sin(e)))
        self.o.location = p
        q = (self.look - p).to_track_quat("-Z", "Y")
        self.o.rotation_euler = q.to_euler()
        if self.o.data.dof.use_dof:
            self.o.data.dof.focus_distance = (Vector(self.focus or self.look) - p).dot((self.look - p).normalized())
