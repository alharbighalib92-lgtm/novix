/** The owner's signature as they drew it: pen strokes of [x, y, pen width] on a pad of `PAD` units. */
export type Stroke = [number, number, number][];
export type Signature = Stroke[];

export const PAD = { w: 1000, h: 560 } as const;
export const INK = "#1c1a5e";
const MAX_STROKES = 60, MAX_POINTS = 4000;

const n1 = (n: number) => Math.round(n * 10) / 10;

/** Points along a stroke close enough to draw a smooth line, on a curve through the ones the finger gave. */
function smooth(s: Stroke): Stroke {
  if (s.length < 3) return s;
  const out: Stroke = [s[0]];
  for (let i = 0; i < s.length - 1; i++) {
    const a = s[i - 1] ?? s[i], b = s[i], c = s[i + 1], d = s[i + 2] ?? c;
    const steps = Math.max(1, Math.min(12, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 7)));
    for (let k = 1; k <= steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const at = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
      out.push([at(0), at(1), b[2] + (c[2] - b[2]) * t]);
    }
  }
  return out;
}

/** The ink as one filled path: a disc at each point, joined to the next one. All turn the same way, so overlaps stay filled. */
export function inkPath(signature: Signature) {
  let d = "";
  for (const stroke of signature) {
    const pts = smooth(stroke);
    pts.forEach(([x, y, w], i) => {
      const r = w / 2;
      d += `M${n1(x - r)} ${n1(y)}a${n1(r)} ${n1(r)} 0 1 1 ${n1(w)} 0a${n1(r)} ${n1(r)} 0 1 1 ${n1(-w)} 0Z`;
      const next = pts[i + 1];
      if (!next) return;
      const [x2, y2, w2] = next, len = Math.hypot(x2 - x, y2 - y);
      if (len < 0.1) return;
      const nx = -(y2 - y) / len, ny = (x2 - x) / len, q = w2 / 2;
      d += `M${n1(x - nx * r)} ${n1(y - ny * r)}L${n1(x2 - nx * q)} ${n1(y2 - ny * q)}L${n1(x2 + nx * q)} ${n1(y2 + ny * q)}L${n1(x + nx * r)} ${n1(y + ny * r)}Z`;
    });
  }
  return d;
}

/** The box around the ink, or null when nothing is drawn. */
export function inkBox(signature: Signature) {
  const pts = signature.flat();
  if (!pts.length) return null;
  const x = Math.min(...pts.map((p) => p[0] - p[2])), y = Math.min(...pts.map((p) => p[1] - p[2]));
  return { x, y, w: Math.max(...pts.map((p) => p[0] + p[2])) - x, h: Math.max(...pts.map((p) => p[1] + p[2])) - y };
}

/** What a browser sent, if it is a signature: only numbers inside the pad, and more than a dot. */
export function readSignature(v: unknown): Signature | null {
  if (!Array.isArray(v) || !v.length || v.length > MAX_STROKES) return null;
  let count = 0;
  const out: Signature = [];
  for (const s of v) {
    if (!Array.isArray(s) || !s.length || (count += s.length) > MAX_POINTS) return null;
    const stroke: Stroke = [];
    for (const p of s) {
      if (!Array.isArray(p) || p.length !== 3 || !p.every((n) => typeof n === "number" && Number.isFinite(n))) return null;
      const [x, y, w] = p as number[];
      stroke.push([n1(Math.min(PAD.w, Math.max(0, x))), n1(Math.min(PAD.h, Math.max(0, y))), n1(Math.min(24, Math.max(2, w)))]);
    }
    out.push(stroke);
  }
  const box = inkBox(out)!;
  return Math.max(box.w, box.h) >= 120 ? out : null;
}
