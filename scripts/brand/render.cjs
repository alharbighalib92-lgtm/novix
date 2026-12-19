// Renders the brand PNGs: node scripts/brand/render.cjs  (run build_logo.py first)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "../../brand");
(async () => {
  const b = await chromium.launch();
  const exports = [
    ["novix-logo.svg", 2400, "#fff0"], ["novix-logo-white.svg", 2400, "#fff0"],
    ["novix-mark.svg", 1024, "#fff0"], ["novix-mark-white.svg", 1024, "#fff0"],
    ["novix-icon-black.svg", 1024, "#fff0"], ["novix-icon-white.svg", 1024, "#fff0"],
  ];
  for (const [file, w] of exports) {
    const svg = fs.readFileSync(path.join(dir, file), "utf8");
    const vb = svg.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
    const h = Math.round((w * vb[3]) / vb[2]);
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${w}px;height:${h}px}</style>${svg}`);
    await p.screenshot({ path: path.join(dir, file.replace(".svg", ".png")), omitBackground: true });
    await p.close();
  }
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
  await p.goto("file://" + path.join(__dirname, "sheet.html"));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(dir, "novix-brand-sheet.png"), fullPage: true });
  await b.close();
})();
