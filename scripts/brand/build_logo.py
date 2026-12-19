"""Builds the NOVIX logo as outlined SVGs (no font needed to display them).

Geometry matches the site's <Logo/>: Unbounded SemiBold "NOVI", letter-spacing -0.04em,
a 0.12em gap, then the X mark (0.78em square, two 4.2/24 strokes: ink, then violet on top).
Usage: python3 scripts/brand/build_logo.py path/to/Unbounded-SemiBold.ttf brand/
"""
import math, sys, pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

VIOLET = "#6B2CF5"
font_path, out = sys.argv[1], pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
f = TTFont(font_path)
gs, cmap, hmtx = f.getGlyphSet(), f.getBestCmap(), f["hmtx"]
EM = f["head"].unitsPerEm
asc, desc = f["hhea"].ascent, -f["hhea"].descent
baseline = (EM - (asc + desc)) / 2 + asc  # line-height: 1

# --- wordmark glyphs -------------------------------------------------------
x, word, boxes = 0.0, [], []
for ch in "NOVI":
    g = cmap[ord(ch)]
    pen = SVGPathPen(gs)
    gs[g].draw(TransformPen(pen, (1, 0, 0, -1, x, baseline)))
    word.append(pen.getCommands())
    bp = BoundsPen(gs)
    gs[g].draw(TransformPen(bp, (1, 0, 0, -1, x, baseline)))
    boxes.append(bp.bounds)
    x += hmtx[g][0] - 0.04 * EM
mark_x, mark_y, mark = x + 0.12 * EM, (EM - 0.78 * EM) / 2, 0.78 * EM

def stroke(p0, p1, s, ox, oy, w=4.2):
    """Square-capped line from the 24-unit mark grid, as a polygon."""
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0)
    dx, dy = (x1 - x0) / L, (y1 - y0) / L
    nx, ny, h = -dy, dx, w / 2
    pts = [(x0 - dx * h + nx * h, y0 - dy * h + ny * h), (x1 + dx * h + nx * h, y1 + dy * h + ny * h),
           (x1 + dx * h - nx * h, y1 + dy * h - ny * h), (x0 - dx * h - nx * h, y0 - dy * h - ny * h)]
    return "M" + " L".join(f"{ox + px * s:.2f} {oy + py * s:.2f}" for px, py in pts) + " Z"

def mark_paths(ox, oy, size, ink):
    s = size / 24
    return (f'<path fill="{ink}" d="{stroke((3, 3), (21, 21), s, ox, oy)}"/>'
            f'<path fill="{VIOLET}" d="{stroke((21, 3), (3, 21), s, ox, oy)}"/>')

# tight bounds
xmin = min(b[0] for b in boxes)
ymax = max(b[3] for b in boxes)
s24 = mark / 24
mx0, mx1 = mark_x + (3 - 2.1 * math.sqrt(2)) * s24, mark_x + (21 + 2.1 * math.sqrt(2)) * s24
my0, my1 = mark_y + (3 - 2.1 * math.sqrt(2)) * s24, mark_y + (21 + 2.1 * math.sqrt(2)) * s24
X0, Y0, X1, Y1 = min(xmin, mx0), min(min(b[1] for b in boxes), my0), mx1, max(ymax, my1)
W, H = X1 - X0, Y1 - Y0

def logo(ink):
    letters = "".join(f'<path fill="{ink}" d="{d}"/>' for d in word)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{X0:.2f} {Y0:.2f} {W:.2f} {H:.2f}" '
            f'width="{W / 10:.1f}" height="{H / 10:.1f}" role="img" aria-label="NOVIX">'
            f"<title>NOVIX</title>{letters}{mark_paths(mark_x, mark_y, mark, ink)}</svg>\n")

def mark_only(ink):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="240" height="240" role="img" aria-label="NOVIX">'
            f"<title>NOVIX</title>{mark_paths(0, 0, 24, ink)}</svg>\n")

def icon(bg, ink):
    # app icon / avatar: mark centred on a rounded square
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" role="img" aria-label="NOVIX">'
            f'<title>NOVIX</title><rect width="512" height="512" rx="112" fill="{bg}"/>{mark_paths(136, 136, 240, ink)}</svg>\n')

files = {
    "novix-logo.svg": logo("#000000"),
    "novix-logo-white.svg": logo("#FFFFFF"),
    "novix-mark.svg": mark_only("#000000"),
    "novix-mark-white.svg": mark_only("#FFFFFF"),
    "novix-icon-black.svg": icon("#000000", "#FFFFFF"),
    "novix-icon-white.svg": icon("#FFFFFF", "#000000"),
}
for name, svg in files.items():
    (out / name).write_text(svg)
    print("wrote", out / name)
