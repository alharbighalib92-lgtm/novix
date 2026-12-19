import type { Stage } from "@/lib/types";

export const SCREEN_W = 1024;
export const SCREEN_H = 614;

const C = {
  bg: "#0e0c16",
  panel: "#17141f",
  line: "#2a2535",
  text: "#e9e6f2",
  dim: "#7d7790",
  violet: "#7c45ff",
  lav: "#cdbaff",
  ok: "#2bd197",
  amber: "#ffb35c",
  pink: "#ff7ab8",
  cyan: "#6fd6ff",
};

const MONO = "600 22px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const SANS = (w: number, s: number) => `${w} ${s}px system-ui, -apple-system, 'Segoe UI', sans-serif`;

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function chrome(ctx: CanvasRenderingContext2D, title: string) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.fillStyle = C.panel;
  ctx.fillRect(0, 0, SCREEN_W, 52);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(30 + i * 26, 26, 8, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = C.dim;
  ctx.font = SANS(500, 20);
  ctx.textAlign = "center";
  ctx.fillText(title, SCREEN_W / 2, 33);
  ctx.textAlign = "left";
}

function mark(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.lineCap = "square";
  ctx.lineWidth = s * 0.17;
  ctx.strokeStyle = C.text;
  ctx.beginPath();
  ctx.moveTo(cx - s / 2, cy - s / 2);
  ctx.lineTo(cx + s / 2, cy + s / 2);
  ctx.stroke();
  ctx.strokeStyle = C.violet;
  ctx.beginPath();
  ctx.moveTo(cx + s / 2, cy - s / 2);
  ctx.lineTo(cx - s / 2, cy + s / 2);
  ctx.stroke();
}

/* A tiny site mock used by design, review and delivered. `k` (0-1) builds it up. */
function site(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, k: number, wire: boolean) {
  const seg = (i: number) => Math.max(0, Math.min(1, k * 6 - i));
  ctx.save();
  rr(ctx, x, y, w, h, 14);
  ctx.clip();
  ctx.fillStyle = wire ? C.bg : "#f6f4fb";
  ctx.fillRect(x, y, w, h);
  const stroke = (a: number) => {
    ctx.globalAlpha = a;
  };
  const box = (bx: number, by: number, bw: number, bh: number, fill: string, i: number, r = 8) => {
    const a = seg(i);
    if (a <= 0) return;
    stroke(a);
    rr(ctx, bx, by, bw * (wire ? a : 1), bh, r);
    if (wire) {
      ctx.strokeStyle = fill;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    stroke(1);
  };
  const pad = w * 0.06;
  box(x + pad, y + 22, w * 0.18, 22, wire ? C.lav : "#0b0a10", 0, 6);
  box(x + w - pad - w * 0.14, y + 18, w * 0.14, 30, wire ? C.violet : "#6b2cf5", 0, 15);
  box(x + pad, y + 78, w * 0.5, 34, wire ? C.lav : "#0b0a10", 1, 6);
  box(x + pad, y + 122, w * 0.36, 34, wire ? C.lav : "#0b0a10", 1, 6);
  box(x + pad, y + 176, w * 0.2, 38, wire ? C.violet : "#6b2cf5", 2, 19);
  const g = ctx.createLinearGradient(x + w * 0.6, y + 70, x + w - pad, y + 230);
  g.addColorStop(0, "#6b2cf5");
  g.addColorStop(1, "#cdbaff");
  box(x + w * 0.6, y + 70, w * 0.34, 160, wire ? C.lav : (g as unknown as string), 3, 18);
  const cw = (w - pad * 2 - 40) / 3;
  for (let i = 0; i < 3; i++) box(x + pad + i * (cw + 20), y + 256, cw, h - 280, wire ? C.dim : "#e7e2f4", 4 + i * 0.5, 12);
  ctx.restore();
}

const CODE: [string, string][][] = [
  [["import", C.pink], [" { Checkout } ", C.text], ["from", C.pink], [' "@/store"', C.ok]],
  [["", C.text]],
  [["export function", C.pink], [" Store", C.cyan], ["() {", C.text]],
  [["  const", C.pink], [" cart ", C.text], ["=", C.pink], [" useCart", C.cyan], ["();", C.text]],
  [["  return", C.pink], [" (", C.text]],
  [["    <", C.dim], ["Layout", C.cyan], [" lang", C.amber], ["=", C.text], ['"ar"', C.ok], [">", C.dim]],
  [["      <", C.dim], ["Hero", C.cyan], [" title", C.amber], ["=", C.text], ["{brand.name}", C.lav], [" />", C.dim]],
  [["      <", C.dim], ["Products", C.cyan], [" items", C.amber], ["=", C.text], ["{catalog}", C.lav], [" />", C.dim]],
  [["      <", C.dim], ["Checkout", C.cyan], [" pay", C.amber], ["=", C.text], ['"mada"', C.ok], [" />", C.dim]],
  [["    </", C.dim], ["Layout", C.cyan], [">", C.dim]],
  [["  );", C.text]],
  [["}", C.text]],
  [["", C.text]],
  [["await", C.pink], [" deploy", C.cyan], ["({ ", C.text], ["region", C.amber], [": ", C.text], ['"riyadh"', C.ok], [" });", C.text]],
];

function code(ctx: CanvasRenderingContext2D, t: number) {
  chrome(ctx, "store.tsx — novix");
  // file tree
  ctx.fillStyle = C.panel;
  ctx.fillRect(0, 52, 210, SCREEN_H - 52);
  ctx.font = SANS(500, 18);
  ["app", "  page.tsx", "  store.tsx", "components", "  Hero.tsx", "  Cart.tsx", "lib", "  pay.ts"].forEach((f, i) => {
    ctx.fillStyle = i === 2 ? C.lav : C.dim;
    if (i === 2) {
      ctx.fillStyle = "rgba(124,69,255,.22)";
      ctx.fillRect(0, 74 + i * 34, 210, 32);
      ctx.fillStyle = C.lav;
    }
    ctx.fillText(f, 22, 96 + i * 34);
  });
  // typed code
  const total = CODE.reduce((n, l) => n + l.reduce((m, s) => m + s[0].length, 0) + 1, 0);
  const typed = Math.floor((t * 34) % (total + 60));
  let left = typed;
  ctx.font = MONO;
  let cursor: [number, number] | null = null;
  for (let i = 0; i < CODE.length; i++) {
    const y = 96 + i * 34;
    ctx.fillStyle = C.line;
    ctx.fillText(String(i + 1).padStart(2, " "), 232, y);
    let x = 282;
    for (const [s, col] of CODE[i]) {
      if (left <= 0) break;
      const part = s.slice(0, left);
      ctx.fillStyle = col;
      ctx.fillText(part, x, y);
      x += ctx.measureText(part).width;
      left -= part.length;
    }
    if (left > 0) left -= 1;
    else if (!cursor) cursor = [x, y];
  }
  if (cursor && Math.floor(t * 2.5) % 2 === 0) {
    ctx.fillStyle = C.violet;
    ctx.fillRect(cursor[0] + 2, cursor[1] - 20, 12, 26);
  }
  // terminal
  ctx.fillStyle = "#0a0910";
  ctx.fillRect(210, SCREEN_H - 92, SCREEN_W - 210, 92);
  ctx.font = MONO;
  ctx.fillStyle = typed > total ? C.ok : C.dim;
  ctx.fillText(typed > total ? "✓ build passed · 0 errors · 1.2s" : "▸ compiling…", 232, SCREEN_H - 40);
}

function received(ctx: CanvasRenderingContext2D, t: number, orderId: string) {
  chrome(ctx, "NOVIX");
  const pulse = 1 + Math.sin(t * 3) * 0.04;
  mark(ctx, SCREEN_W / 2, 230, 130 * pulse);
  ctx.textAlign = "center";
  ctx.fillStyle = C.dim;
  ctx.font = SANS(500, 24);
  ctx.fillText("NEW ORDER", SCREEN_W / 2, 360);
  ctx.fillStyle = C.text;
  ctx.font = SANS(700, 46);
  ctx.fillText(orderId, SCREEN_W / 2, 416);
  ctx.textAlign = "left";
  rr(ctx, SCREEN_W / 2 - 200, 462, 400, 10, 5);
  ctx.fillStyle = C.line;
  ctx.fill();
  const p = (t * 0.45) % 1;
  rr(ctx, SCREEN_W / 2 - 200 + p * 300, 462, 100, 10, 5);
  ctx.fillStyle = C.violet;
  ctx.fill();
}

function discovery(ctx: CanvasRenderingContext2D, t: number) {
  chrome(ctx, "brief.md");
  const items = ["Goals & audience", "Pages and features", "Brand & content", "Payments & shipping", "Timeline"];
  const done = Math.floor((t * 0.8) % (items.length + 2));
  ctx.font = SANS(600, 26);
  items.forEach((s, i) => {
    const y = 120 + i * 74;
    const ok = i < done;
    rr(ctx, 60, y - 26, 34, 34, 9);
    ctx.fillStyle = ok ? C.violet : "transparent";
    ctx.fill();
    ctx.strokeStyle = ok ? C.violet : C.dim;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (ok) {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(68, y - 9);
      ctx.lineTo(75, y - 2);
      ctx.lineTo(87, y - 17);
      ctx.stroke();
    }
    ctx.fillStyle = ok ? C.text : C.dim;
    ctx.fillText(s, 116, y);
  });
  // sticky notes
  const notes: [number, number, string, number][] = [
    [600, 90, "#cdbaff", -0.05],
    [800, 120, "#ffd98a", 0.06],
    [640, 320, "#9ff0cf", 0.04],
    [820, 340, "#ffb3d6", -0.07],
  ];
  notes.forEach(([x, y, c, r], i) => {
    ctx.save();
    ctx.translate(x + 80, y + 80);
    ctx.rotate(r + Math.sin(t * 1.4 + i) * 0.015);
    ctx.fillStyle = c;
    ctx.fillRect(-80, -80, 160, 160);
    ctx.fillStyle = "rgba(0,0,0,.35)";
    for (let k = 0; k < 4; k++) ctx.fillRect(-60, -48 + k * 28, 120 - (k % 2) * 40, 8);
    ctx.restore();
  });
}

function design(ctx: CanvasRenderingContext2D, t: number) {
  chrome(ctx, "Homepage — Design");
  // tool rail
  ctx.fillStyle = C.panel;
  ctx.fillRect(0, 52, 64, SCREEN_H - 52);
  for (let i = 0; i < 6; i++) {
    rr(ctx, 16, 76 + i * 56, 32, 32, 8);
    ctx.fillStyle = i === 1 ? C.violet : C.line;
    ctx.fill();
  }
  const k = (t * 0.22) % 1.25;
  site(ctx, 92, 74, 700, 510, Math.min(k, 1), true);
  // swatches
  ["#0b0a10", "#6b2cf5", "#cdbaff", "#ffffff"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(880, 120 + i * 70, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  ctx.fillStyle = C.dim;
  ctx.font = SANS(600, 18);
  ctx.fillText("Aa", 866, 430);
  // cursor
  const cx = 300 + Math.sin(t * 1.3) * 220;
  const cy = 300 + Math.cos(t * 1.7) * 150;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy + 30);
  ctx.lineTo(cx + 9, cy + 22);
  ctx.lineTo(cx + 22, cy + 22);
  ctx.closePath();
  ctx.fill();
}

function review(ctx: CanvasRenderingContext2D, t: number) {
  chrome(ctx, "preview.novix.sa");
  site(ctx, 40, 72, SCREEN_W - 80, 520, 1, false);
  const pins: [number, number][] = [
    [300, 140],
    [760, 220],
    [420, 470],
  ];
  const shown = Math.floor((t * 0.9) % 5);
  ctx.font = SANS(700, 20);
  ctx.textAlign = "center";
  pins.forEach(([x, y], i) => {
    if (i >= shown) return;
    const s = 1 + Math.sin(t * 4 + i) * 0.06;
    ctx.fillStyle = C.violet;
    ctx.beginPath();
    ctx.arc(x, y, 22 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.fillText(String(i + 1), x, y + 7);
  });
  ctx.textAlign = "left";
}

function delivered(ctx: CanvasRenderingContext2D, t: number) {
  chrome(ctx, "yourstore.sa");
  site(ctx, 40, 72, SCREEN_W - 80, 520, 1, false);
  ctx.fillStyle = "rgba(14,12,22,.72)";
  ctx.fillRect(0, 52, SCREEN_W, SCREEN_H - 52);
  const s = Math.min(1, (t % 6) * 1.6);
  ctx.fillStyle = C.ok;
  ctx.beginPath();
  ctx.arc(SCREEN_W / 2, 270, 92 * (0.85 + s * 0.15), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(SCREEN_W / 2 - 40, 272);
  ctx.lineTo(SCREEN_W / 2 - 8, 304);
  ctx.lineTo(SCREEN_W / 2 + 46, 238);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = SANS(800, 54);
  ctx.fillText("LIVE  ·  100%", SCREEN_W / 2, 440);
  ctx.textAlign = "left";
}

export function drawScreen(ctx: CanvasRenderingContext2D, stage: Stage, t: number, orderId: string) {
  ctx.lineCap = "butt";
  ctx.globalAlpha = 1;
  switch (stage) {
    case "received":
      return received(ctx, t, orderId);
    case "discovery":
      return discovery(ctx, t);
    case "design":
      return design(ctx, t);
    case "development":
      return code(ctx, t);
    case "review":
      return review(ctx, t);
    case "delivered":
      return delivered(ctx, t);
  }
}
