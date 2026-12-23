// node scripts/banners/pack.mjs RENDERS [name...] : turns the rendered frames into the pictures the home banners load.
import { mkdirSync, readdirSync } from "node:fs";
import sharp from "sharp";

const [src, ...only] = process.argv.slice(2);
const out = new URL("../../public/3d/banners2/", import.meta.url).pathname;

for (const name of only.length ? only : readdirSync(src).filter((n) => !n.includes("."))) {
  mkdirSync(out + name, { recursive: true });
  const files = readdirSync(`${src}/${name}`).filter((f) => f.endsWith(".png")).sort();
  // the scenes keep their alpha: the page paints the stage colour behind them
  await Promise.all(files.map((f) => sharp(`${src}/${name}/${f}`).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(`${out}${name}/${f.replace(".png", ".webp")}`)));
  console.log(name, files.length);
}
