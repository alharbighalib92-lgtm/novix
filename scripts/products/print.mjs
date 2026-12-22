// node scripts/products/print.mjs [id...] : draws everything that is printed or shown on a screen in the product shots.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright"); // installed globally, so not through import
const dir = fileURLToPath(new URL(".", import.meta.url)).replace(/\/$/, "");
const b = await chromium.launch(), p = await b.newPage({ deviceScaleFactor: 2 });
await p.goto("file://" + dir + "/print.html");
await p.evaluate(() => document.fonts.ready);
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : await p.$$eval(".s", (e) => e.map((x) => x.id))) await p.locator("#" + id).screenshot({ path: `${dir}/tex/${id}.png` });
await b.close();
