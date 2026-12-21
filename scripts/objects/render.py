"""python render.py OUT FRAMES SIZE SAMPLES name... : renders each object's sweep as transparent PNGs."""
import math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import kit, models

out, frames, size, samples = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
for name in sys.argv[5:] or list(models.OBJECTS):
    wide = name == "word"
    s = kit.reset((size, size * 21 // 80) if wide else (size, size), samples, *(((0, -9.5, 0.5), (0, 0, 0), 66) if wide else ()))
    root = kit.group()
    anim = models.OBJECTS[name](root)
    root.scale = (root["fit"] if wide else models.FIT[name],) * 3
    sweep = 13 if wide else 26
    t = time.time()
    os.makedirs(f"{out}/{name}", exist_ok=True)
    for i in range(frames):
        u = i / (frames - 1) if frames > 1 else float(os.environ.get("U", 0.5))
        anim(u)
        root.rotation_euler = (0, 0, math.radians(-sweep + 2 * sweep * u + (0 if wide else -8)))
        s.render.filepath = f"{out}/{name}/{i:02d}.png"
        bpy.ops.render.render(write_still=True)
    print("DONE", name, round(time.time() - t, 1), flush=True)
