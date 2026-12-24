// node scripts/products/app-layers.mjs SITE : cuts the running NOVIX app demo into the layers of the "mobile-app" picture.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright"); // installed globally, so not through import
const tex = fileURLToPath(new URL("tex/", import.meta.url));
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 3 });
await p.goto(`${process.argv[2]}/demo/ui-ux-design?m=app`, { waitUntil: "load" });
const app = p.locator("div:has(> header h3):has(> nav)");
await app.waitFor();
// the screen of the phone in the picture: 360 x 805, with room for the camera
await app.evaluate((e) => {
  document.body.append(e); // out of the page, so nothing of the site lies over it
  e.style.cssText += ";width:360px;height:805px;border-radius:0;box-shadow:none;position:fixed;z-index:99999;top:40px;left:300px";
  e.querySelector("header").style.paddingTop = "58px";
});
await p.waitForTimeout(2000);
const shot = (l, name) => l.screenshot({ path: `${tex}app-${name}.png` });
const rows = app.locator("li"), nav = app.locator("nav"), plus = nav.locator("button").nth(1);
for (let i = 0; i < 4; i++) await shot(rows.nth(i), `row${i}`);
await shot(plus, "plus");
await plus.evaluate((e) => { e.style.visibility = "hidden"; });
await shot(nav, "nav");
const at = await app.evaluate((e) => {
  const o = e.getBoundingClientRect(), f = (x) => { const r = x.getBoundingClientRect(); return [r.x - o.x, r.y - o.y, r.width, r.height].map((v) => +v.toFixed(1)); };
  return { rows: [...e.querySelectorAll("li")].map(f), nav: f(e.querySelector("nav")), plus: f(e.querySelectorAll("nav button")[1]) };
});
console.log(JSON.stringify(at));
await nav.evaluate((e) => { e.style.visibility = "hidden"; });
await rows.evaluateAll((l) => l.forEach((e) => { e.style.visibility = "hidden"; }));
await shot(app, "base");
await nav.evaluate((e) => { e.style.visibility = ""; });
await plus.evaluate((e) => { e.style.visibility = ""; });
await nav.locator("button").nth(2).click();
await app.locator("header button").click();
await p.waitForTimeout(1800);
await shot(app, "stats");
await b.close();
