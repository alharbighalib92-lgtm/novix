// Renders the store-showcase hero art to public/products/*.jpg.
// Run from the repo root: node scripts/product-art/render.cjs  (needs Playwright + Chromium)
const path = require("node:path");
const { chromium } = require("playwright");

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const id of ["salla", "zid", "shopify", "custom"]) {
    await p.goto("file://" + path.join(__dirname, "art.html") + "?p=" + id);
    await p.waitForLoadState("networkidle");
    await p.waitForTimeout(150);
    const out = path.join(__dirname, "../../public/products", id + ".jpg");
    await p.screenshot({ path: out, type: "jpeg", quality: 84 });
    console.log("wrote", path.relative(process.cwd(), out));
  }
  await b.close();
})();
