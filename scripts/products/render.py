"""python render.py OUT FRAMES WIDTH SAMPLES name... : renders each product's sweep. U=0.5 renders one chosen moment."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import products as P

out, frames, width, samples = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
for name in sys.argv[5:] or list(P.PRODUCTS):
    size = (width, width) if name in P.PARTS else (width, width * 9 // 20) if name in P.WIDE else (width, width * 4 // 5)
    anim = {**P.PRODUCTS, **P.PARTS, **P.WIDE}[name]((size, samples))
    bpy.context.scene.render.use_persistent_data = True
    t = time.time()
    for i in range(frames):
        path = f"{out}/{name}/{i:02d}.png" if frames > 1 else f"{out}/{name}.png"
        if frames > 1 and os.path.exists(path):
            continue
        anim(i / (frames - 1) if frames > 1 else float(os.environ.get("U", 0.5)))
        bpy.context.scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
    print("DONE", name, round(time.time() - t, 1), flush=True)
