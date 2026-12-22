// node scripts/products/pack.mjs RENDERS [name...] : turns rendered frames into the pictures the site loads.
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import sharp from "sharp";

const [src, ...only] = process.argv.slice(2);
const out = new URL("../../public/3d/v2/", import.meta.url).pathname;
const [W, H, N] = [640, 512, 4];

for (const name of only.length ? only : readdirSync(src).filter((n) => !n.includes("."))) {
  mkdirSync(out + name, { recursive: true });
  const files = readdirSync(`${src}/${name}`).sort();
  await Promise.all(files.map((f) => sharp(`${src}/${name}/${f}`).removeAlpha().webp({ quality: 84, effort: 6 }).toFile(`${out}${name}/${f.replace(".png", ".webp")}`)));
  const cells = await Promise.all(files.map((f) => sharp(`${src}/${name}/${f}`).removeAlpha().resize(W, H).png().toBuffer()));
  await sharp({ create: { width: W * N, height: H * N, channels: 3, background: "#000" } })
    .composite(cells.map((input, i) => ({ input, left: (i % N) * W, top: Math.floor(i / N) * H })))
    .webp({ quality: 78, effort: 6 })
    .toFile(`${out}${name}/sheet.webp`);
  console.log(name, files.length);
}
for (const k of ["salla", "zid", "shopify", "custom"]) if (existsSync(`${src}/wide-${k}.png`)) await sharp(`${src}/wide-${k}.png`).removeAlpha().jpeg({ quality: 86, mozjpeg: true }).toFile(`${out}${k === "custom" ? "custom" : k}-wide.jpg`);
