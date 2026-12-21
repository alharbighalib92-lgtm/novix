// node scripts/objects/pack.mjs RENDERS : turns rendered PNG frames into the pictures the site loads.
import { mkdirSync, readdirSync } from "node:fs";
import sharp from "sharp";

const src = process.argv[2];
const out = new URL("../../public/3d/v1/", import.meta.url).pathname;
const CARD_ONLY = ["clear", "craft", "aim", "twin", "lock", "parcel"];
const FRAMES_ONLY = ["build", "word", "lost"];
const only = process.argv.slice(3);

for (const name of only.length ? only : readdirSync(src)) {
  const files = readdirSync(`${src}/${name}`).sort();
  mkdirSync(out + name, { recursive: true });
  if (!CARD_ONLY.includes(name))
    await Promise.all(files.map((f) => sharp(`${src}/${name}/${f}`).webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(`${out}${name}/${f.replace(".png", ".webp")}`)));
  if (!FRAMES_ONLY.includes(name)) {
    const cells = await Promise.all(files.map((f) => sharp(`${src}/${name}/${f}`).resize(440, 440).png().toBuffer()));
    await sharp({ create: { width: 2200, height: 1760, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite(cells.map((input, i) => ({ input, left: (i % 5) * 440, top: Math.floor(i / 5) * 440 })))
      .webp({ quality: 80, alphaQuality: 90, effort: 6 })
      .toFile(`${out}${name}/sheet.webp`);
  }
  console.log(name, files.length);
}
