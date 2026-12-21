"""NOVIX 3D kit: materials, light and shape helpers for the site's rendered objects.
Every shape is built facing the camera (-Y), Z up, and fits in a sphere of about 1.25."""
import math, os
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(HERE, "..", "..", "public")
TAU = math.tau


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)


# ---------------------------------------------------------------- materials
def mat(name, color, rough=0.25, metal=0.0, coat=0.0, trans=0.0, ior=1.45, emit=0.0, sss=0.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    i = b.inputs
    i["Base Color"].default_value = lin(color)
    i["Roughness"].default_value = rough
    i["Metallic"].default_value = metal
    i["Coat Weight"].default_value = coat
    i["Coat Roughness"].default_value = 0.04
    i["Transmission Weight"].default_value = trans
    i["IOR"].default_value = ior
    if sss:
        i["Subsurface Weight"].default_value = sss
        i["Subsurface Radius"].default_value = (0.2, 0.12, 0.3)
        i["Subsurface Scale"].default_value = 0.3
    if emit:
        i["Emission Color"].default_value = lin(color)
        i["Emission Strength"].default_value = emit
    if trans:
        # light passes through glass, so what is inside stays lit
        nt = m.node_tree
        lp, tr, mx = (nt.nodes.new(k) for k in ("ShaderNodeLightPath", "ShaderNodeBsdfTransparent", "ShaderNodeMixShader"))
        tr.inputs[0].default_value = tuple(0.5 + 0.5 * c for c in lin(color)[:3]) + (1,)
        nt.links.new(lp.outputs["Is Shadow Ray"], mx.inputs[0])
        nt.links.new(b.outputs[0], mx.inputs[1])
        nt.links.new(tr.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    return m


def white(): return mat("white", "#f3f0fa", 0.28, coat=0.6, sss=0.08)
def violet(): return mat("violet", "#5a1cf0", 0.22, coat=1.0)
def lav(): return mat("lav", "#b89cff", 0.3, coat=0.7)
def ink(): return mat("ink", "#0d0b16", 0.16, coat=1.0)
def chrome(): return mat("chrome", "#efecfa", 0.16, metal=1.0)
def glass(): return mat("glass", "#f3edff", 0.0, coat=0.5, trans=1.0, ior=1.12)
def vglass(): return mat("vglass", "#9a6bff", 0.05, trans=1.0, ior=1.45)
def frost(): return mat("frost", "#d9caff", 0.28, trans=0.9, ior=1.3)
def glow(): return mat("glow", "#8a55ff", 0.4, emit=5.0)
def warm(): return mat("warm", "#efe6ff", 0.4, emit=2.4)


def picture(name, path):
    """A material that shows a square picture across the front of a tile (see `tile`)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(path)
    nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.3
    b.inputs["Coat Weight"].default_value = 0.6
    return m


# ---------------------------------------------------------------- objects
def link(o, m=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    if o.name not in bpy.context.scene.collection.all_objects:
        bpy.context.scene.collection.objects.link(o)
    if m:
        o.data.materials.clear()
        o.data.materials.append(m)
    if parent:
        o.parent = parent
    o.location = loc
    o.rotation_euler = rot
    return o


def group(parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    return link(bpy.data.objects.new("g", None), None, parent, loc, rot)


def finish(me, angle=38):
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(angle))
    return me


def _mesh_of(curve_obj):
    bpy.context.scene.collection.objects.link(curve_obj)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(curve_obj.evaluated_get(dg))
    bpy.data.objects.remove(curve_obj)
    return finish(me)


def shape(loops, depth, m, bevel=0.03, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Extrude 2D outlines (x, z). Extra loops become holes. Centred on y."""
    c = bpy.data.curves.new("s", "CURVE")
    c.dimensions = "2D"
    c.fill_mode = "BOTH"
    c.extrude = max(depth / 2 - bevel, 0)
    c.bevel_depth = bevel
    c.offset = -bevel
    c.bevel_resolution = 5
    for lp in loops:
        s = c.splines.new("POLY")
        s.points.add(len(lp) - 1)
        for p, (x, z) in zip(s.points, lp):
            p.co = (x, z, 0, 1)
        s.use_cyclic_u = True
    me = _mesh_of(bpy.data.objects.new("s", c))
    from mathutils import Matrix
    me.transform(Matrix.Rotation(math.pi / 2, 4, "X"))
    return link(bpy.data.objects.new("s", me), m, parent, loc, rot)


def text(ch, size, depth, m, font, bevel=0.02, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    c = bpy.data.curves.new("t", "FONT")
    c.body = ch
    c.font = bpy.data.fonts.load(os.path.join(HERE, font), check_existing=True)
    c.size = size
    c.align_x = "CENTER"
    c.align_y = "CENTER"
    c.extrude = depth / 2
    c.bevel_depth = bevel
    c.bevel_resolution = 4
    c.resolution_u = 24
    me = _mesh_of(bpy.data.objects.new("t", c))
    xs = [v.co.x for v in me.vertices]
    ys = [v.co.y for v in me.vertices]
    from mathutils import Matrix
    me.transform(Matrix.Translation((-(min(xs) + max(xs)) / 2, -(min(ys) + max(ys)) / 2, 0)))
    me.transform(Matrix.Rotation(math.pi / 2, 4, "X"))
    o = link(bpy.data.objects.new("t", me), m, parent, loc, rot)
    o["w"] = max(xs) - min(xs)
    return o


def rr(w, h, r, cx=0, cz=0, n=14):
    """Rounded rectangle outline."""
    pts = []
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + sx * (w / 2 - r) + r * math.cos(a), cz + sz * (h / 2 - r) + r * math.sin(a)))
    return pts


def circ(r, cx=0, cz=0, n=72):
    return [(cx + r * math.cos(TAU * i / n), cz + r * math.sin(TAU * i / n)) for i in range(n)]


def panel(w, h, d, r, m, bevel=0.03, **k):
    return shape([rr(w, h, r)], d, m, bevel, **k)


def tile(w, d, r, m, **k):
    """A square panel whose picture runs edge to edge."""
    o = panel(w, w, d, r, m, **k)
    while o.data.uv_layers:
        o.data.uv_layers.remove(o.data.uv_layers[0])
    uv = o.data.uv_layers.new(name="uv")
    for lp in o.data.loops:
        c = o.data.vertices[lp.vertex_index].co
        uv.data[lp.index].uv = (c.x / w + 0.5, c.z / w + 0.5)
    return o


def box(size, m, bevel=0.06, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new("b", "BEVEL")
    b.width = bevel
    b.segments = 6
    b.harden_normals = True
    for p in o.data.polygons:
        p.use_smooth = True
    return link(o, m, parent, loc, rot)


def ball(r, m, parent=None, loc=(0, 0, 0), scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=r)
    o = bpy.context.object
    for p in o.data.polygons:
        p.use_smooth = True
    o = link(o, m, parent, loc)
    o.scale = scale
    return o


def ring(R, r, m, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Torus facing the camera."""
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=128, minor_segments=32)
    o = bpy.context.object
    from mathutils import Matrix
    o.data.transform(Matrix.Rotation(math.pi / 2, 4, "X"))
    for p in o.data.polygons:
        p.use_smooth = True
    return link(o, m, parent, loc, rot)


def lathe(profile, m, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), n=96, smooth=False):
    """Spin a (radius, z) profile around Z. smooth=True rounds the profile through its points."""
    if smooth:
        P = [profile[0]] + list(profile) + [profile[-1]]
        out = []
        for k in range(1, len(P) - 2):
            for j in range(10):
                t = j / 10
                out.append(tuple(0.5 * (2 * P[k][d] + (P[k + 1][d] - P[k - 1][d]) * t + (2 * P[k - 1][d] - 5 * P[k][d] + 4 * P[k + 1][d] - P[k + 2][d]) * t * t + (3 * P[k][d] - P[k - 1][d] - 3 * P[k + 1][d] + P[k + 2][d]) * t**3) for d in (0, 1)))
        profile = out + [profile[-1]]
    vs, fs = [], []
    for r, z in profile:
        for i in range(n):
            a = TAU * i / n
            vs.append((r * math.cos(a), r * math.sin(a), z))
    for j in range(len(profile) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            fs.append((a, b, b + n, a + n))
    fs.append(tuple(range(n))[::-1])
    fs.append(tuple(range((len(profile) - 1) * n, len(profile) * n)))
    me = bpy.data.meshes.new("l")
    me.from_pydata(vs, [], fs)
    return link(bpy.data.objects.new("l", finish(me, 45)), m, parent, loc, rot)


def tube(pts, r, m, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), bez=True):
    c = bpy.data.curves.new("tu", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = r
    c.bevel_resolution = 10
    c.use_fill_caps = True
    if bez:
        s = c.splines.new("BEZIER")
        s.bezier_points.add(len(pts) - 1)
        for p, co in zip(s.bezier_points, pts):
            p.co = co
            p.handle_left_type = p.handle_right_type = "AUTO"
        s.resolution_u = 32
    else:
        s = c.splines.new("POLY")
        s.points.add(len(pts) - 1)
        for p, co in zip(s.points, pts):
            p.co = (*co, 1)
    o = bpy.data.objects.new("tu", c)
    for s in c.splines:
        s.use_smooth = True
    return link(o, m, parent, loc, rot)


def xmark(size, d, a, b, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), bevel=None):
    """The NOVIX X. The violet bar crosses over the other."""
    g = group(parent, loc, rot)
    w = size * 0.235
    L = size * 1.27
    bv = bevel or w * 0.14
    p = shape([rr(L, w, w * 0.12)], d, a, bv, g, (0, 0, 0), (0, math.radians(45), 0))
    q = shape([rr(L, w, w * 0.12)], d * 1.0, b, bv, g, (0, -d * 0.12, 0), (0, math.radians(-45), 0))
    g["bars"] = 1
    return g, p, q


# ---------------------------------------------------------------- scene
def area(loc, size, power, color="#ffffff", target=(0, 0, 0), sy=None):
    l = bpy.data.lights.new("a", "AREA")
    l.energy = power
    l.color = lin(color)[:3]
    l.shape = "RECTANGLE"
    l.size = size
    l.size_y = sy or size
    o = bpy.data.objects.new("a", l)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


def reset(res=(880, 880), samples=72, cam=(0, -8.0, 2.35), look=(0, 0, 0), lens=88):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.06
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 7
    s.cycles.transmission_bounces = 10
    s.cycles.sample_clamp_indirect = 4
    s.cycles.caustics_refractive = False
    s.cycles.caustics_reflective = False
    s.render.use_persistent_data = True
    s.render.film_transparent = True
    s.cycles.film_transparent_glass = True
    s.render.resolution_x, s.render.resolution_y = res
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Khronos PBR Neutral"
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    nt = w.node_tree
    dim = nt.nodes["Background"]
    dim.inputs[0].default_value = lin("#a797dd")
    dim.inputs[1].default_value = 0.5
    # reflections see a bright studio with a dark floor, which is what makes metal look like metal
    sky, lp, mx, tc, sep, ramp = (nt.nodes.new(k) for k in ("ShaderNodeBackground", "ShaderNodeLightPath", "ShaderNodeMixShader", "ShaderNodeTexCoord", "ShaderNodeSeparateXYZ", "ShaderNodeValToRGB"))
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.36, lin("#1a1033")
    e[1].position, e[1].color = 0.62, lin("#f4efff")
    x = e.new(0.5); x.color = lin("#8d6be0")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -1
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    nt.links.new(mr.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], sky.inputs[0])
    nt.links.new(lp.outputs["Is Glossy Ray"], mx.inputs[0])
    nt.links.new(dim.outputs[0], mx.inputs[1])
    nt.links.new(sky.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], nt.nodes["World Output"].inputs["Surface"])
    s.view_settings.exposure = 0.35
    c = bpy.data.cameras.new("c")
    c.lens = lens
    o = bpy.data.objects.new("c", c)
    s.collection.objects.link(o)
    o.location = cam
    o.rotation_euler = (Vector(look) - Vector(cam)).to_track_quat("-Z", "Y").to_euler()
    s.camera = o
    # softbox above, broad key from the front-left, two violet rims from behind
    area((-1.5, -2.5, 5), 4, 260)
    area((-5, -5, 2), 3.5, 190, sy=5)
    area((5, -3, 0.5), 1.4, 90, "#e9dfff", sy=5)
    area((4.2, 4, 2.4), 2, 420, "#7a3cff", sy=5)
    area((-4.5, 3.8, -0.5), 2, 300, "#8f5bff", sy=5)
    return s
