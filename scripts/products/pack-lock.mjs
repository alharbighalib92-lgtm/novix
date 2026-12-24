// node scripts/products/pack-lock.mjs RENDERS : turns the ten pictures from lock.py into src/server/code-lock-art.ts.
// One full picture, plus every digit's window at each of the six places, all sharing one palette, so the server can join any code.
import { writeFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import sharp from "sharp";

const dir = process.argv[2];
const raws = await Promise.all([...Array(10).keys()].map((d) => sharp(`${dir}/${d}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true })));
const { width: W, height: H } = raws[0].info;

// The picture's lowest line, so that the email can go on in the same color. The picture melts into it.
const last = raws[0].data.subarray((H - 1) * W * 3), sum = [0, 0, 0];
for (let x = 0; x < W * 3; x++) sum[x % 3] += last[x];
const low = sum.map((v) => Math.round(v / W)), floor = "#" + low.map((v) => v.toString(16).padStart(2, "0")).join("");
const FADE = 70;
for (const { data } of raws) for (let y = H - FADE; y < H; y++) {
  const k = (y - (H - FADE) + 1) / FADE;
  for (let x = 0; x < W * 3; x++) data[y * W * 3 + x] = Math.round(data[y * W * 3 + x] * (1 - k) + low[x % 3] * k);
}

// Where the pictures differ is where the digits are: six runs of columns.
const diff = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) {
  let lo = 255, hi = 0;
  for (const r of raws) { const v = r.data[i * 3 + 1]; if (v < lo) lo = v; if (v > hi) hi = v; }
  diff[i] = hi - lo > 60 ? 1 : 0;
}
const cols = [...Array(W).keys()].map((x) => { let n = 0; for (let y = 0; y < H; y++) n += diff[y * W + x]; return n > 2; });
let runs = [];
cols.forEach((on, x) => { if (!on) return; const l = runs.at(-1); if (l && x - l[1] < 12) l[1] = x; else runs.push([x, x]); });
runs = runs.filter(([a, b]) => b - a > 25);
if (runs.length !== 6) throw new Error("expected six rings, found " + JSON.stringify(runs));
const pad = 7;
const cells = runs.map(([a, b]) => {
  let top = H, bottom = 0;
  for (let y = 0; y < H; y++) for (let x = a; x <= b; x++) if (diff[y * W + x]) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
  return [a - pad, top - pad, b - a + 1 + 2 * pad, bottom - top + 1 + 2 * pad];
});

// Everything in one tall strip, so that it is all reduced to the same 256 colors.
const parts = [raws[0].data];
let total = W * H;
for (const [x, y, w, h] of cells) for (const r of raws) {
  const out = Buffer.alloc(w * h * 3);
  for (let j = 0; j < h; j++) r.data.copy(out, j * w * 3, ((y + j) * W + x) * 3, ((y + j) * W + x + w) * 3);
  parts.push(out); total += w * h;
}
const rows = Math.ceil(total / W);
const all = Buffer.concat([...parts, Buffer.alloc((rows * W - total) * 3)]);
const flat = await sharp(await sharp(all, { raw: { width: W, height: rows, channels: 3 } }).png({ palette: true, colours: 256, dither: 0.35, effort: 10 }).toBuffer()).removeAlpha().raw().toBuffer();
const seen = new Map(), index = Buffer.alloc(total);
for (let i = 0; i < total; i++) {
  const k = (flat[i * 3] << 16) | (flat[i * 3 + 1] << 8) | flat[i * 3 + 2];
  if (!seen.has(k)) seen.set(k, seen.size);
  index[i] = seen.get(k);
}
if (seen.size > 256) throw new Error("too many colors: " + seen.size);
const palette = Buffer.from([...seen.keys()].flatMap((k) => [k >> 16, (k >> 8) & 255, k & 255]));
const data = deflateRawSync(index, { level: 9 }).toString("base64");
writeFileSync("src/server/code-lock-art.ts", `// Made by scripts/products/pack-lock.mjs from the pictures of scripts/products/lock.py. Do not edit.
export const LOCK = {
  width: ${W},
  height: ${H},
  floor: "${floor}",
  /** x, y, width and height of each ring's window. */
  cells: ${JSON.stringify(cells)},
  palette: "${palette.toString("base64")}",
  /** Deflated color numbers: the full picture, then the windows, ten digits for each ring. */
  data: "${data}",
};
`);
console.log({ W, H, floor, cells, colors: seen.size, kb: Math.round(data.length / 1024) });
