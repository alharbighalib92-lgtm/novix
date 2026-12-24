import { INK, VIOLET } from "./kit";

/* The motion studio's drawing: the Basic clip in full, and the words that run over the Professional one. */

export const LAV = "#e0d6ff";
export const LILAC = "#a98bff";

export type Size = "9:16" | "1:1" | "16:9";
export const PIXELS: Record<Size, [number, number]> = { "9:16": [720, 1280], "1:1": [900, 900], "16:9": [1280, 720] };

/** When each scene starts, in seconds, then the end. Both follow a beat of 0.4 s. */
export const BASIC_CUTS = [0, 2.4, 4.8, 7.2, 10.4];
export const PRO_CUTS = [0, 2.4, 5.6, 8.8, 12, 16];

export const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const out = (v: number) => 1 - (1 - v) ** 4;
export const io = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - (-2 * v + 2) ** 3 / 2);
export const back = (v: number) => 1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2;
export const sceneAt = (cuts: number[], t: number) => Math.max(0, cuts.findLastIndex((c, i) => i < cuts.length - 1 && t >= c));

type Ctx = CanvasRenderingContext2D;
export interface Fonts { text: string; logo: string }
export function siteFonts(): Fonts {
  const css = getComputedStyle(document.documentElement);
  const f = (v: string) => `${css.getPropertyValue(v).trim() || "sans-serif"}, sans-serif`;
  return { text: f("--font-readex"), logo: f("--font-unbounded") };
}

/** Breaks a line into at most three rows at the largest size that fits, and says where each word goes. */
function set(x: Ctx, text: string, font: string, w: number, h: number, size: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  for (let s = size; ; s *= 0.93) {
    x.font = `600 ${s}px ${font}`;
    const gap = s * 0.27;
    const rows: { words: { text: string; w: number }[]; w: number }[] = [];
    for (const word of words) {
      const ww = x.measureText(word).width;
      const row = rows.at(-1);
      if (row && row.w + gap + ww <= w) { row.words.push({ text: word, w: ww }); row.w += gap + ww; } else rows.push({ words: [{ text: word, w: ww }], w: ww });
    }
    if (s < 16 || (rows.length <= 3 && rows.length * s * 1.36 <= h && rows.every((r) => r.w <= w))) return { rows, s, gap };
  }
}

interface Say { cx: number; cy: number; w: number; h: number; size: number; color: string }
/** Words rise out of the line they stand on, one after another, and leave upwards. `t` is seconds into the scene. */
export function say(x: Ctx, text: string, f: Fonts, t: number, leave: number, { cx, cy, w, h, size, color }: Say) {
  const { rows, s, gap } = set(x, text, f.text, w, h, size);
  const rtl = /[\u0600-\u06ff]/.test(text);
  const lh = s * 1.36;
  x.textBaseline = "middle";
  x.textAlign = "center";
  x.direction = rtl ? "rtl" : "ltr";
  x.fillStyle = color;
  let n = 0;
  rows.forEach((row, r) => {
    const y = cy + (r - (rows.length - 1) / 2) * lh;
    let at = rtl ? cx + row.w / 2 : cx - row.w / 2;
    x.save();
    x.beginPath();
    x.rect(cx - w, y - lh * 0.62, w * 2, lh * 1.24);
    x.clip();
    for (const word of row.words) {
      const up = back(seg(t, n * 0.09, 0.5 + n * 0.09));
      const go = io(seg(t, leave + n * 0.03, leave + 0.3 + n * 0.03));
      const mid = rtl ? at - word.w / 2 : at + word.w / 2;
      x.save();
      x.translate(mid, y + (1 - up) * lh * 1.3 - go * lh * 1.4);
      x.rotate((1 - up) * (rtl ? -0.16 : 0.16));
      x.fillText(word.text, 0, 0);
      x.restore();
      at += (word.w + gap) * (rtl ? -1 : 1);
      n++;
    }
    x.restore();
  });
}

const stroke = (x: Ctx, x0: number, y0: number, x1: number, y1: number, k: number) => {
  if (k <= 0) return;
  x.beginPath();
  x.moveTo(x0, y0);
  x.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k);
  x.stroke();
};
/** The X of the logo, `s` wide, each stroke drawn as far as k says. */
export function drawX(x: Ctx, s: number, ink: string, violet: string, k0 = 1, k1 = 1) {
  const h = s / 2 - s * 0.09;
  x.lineCap = "square";
  x.lineWidth = s * 0.18;
  x.strokeStyle = ink;
  stroke(x, -h, -h, h, h, k0);
  x.strokeStyle = violet;
  stroke(x, h, -h, -h, h, k1);
}

/** NOVIX, `size` high, centred, each letter arriving after the last. */
export function wordmark(x: Ctx, f: Fonts, cx: number, cy: number, size: number, ink: string, violet: string, t: number) {
  x.font = `600 ${size}px ${f.logo}`;
  x.direction = "ltr";
  x.textAlign = "left";
  x.textBaseline = "alphabetic";
  const sp = -size * 0.04;
  const letters = [..."NOVI"].map((c) => ({ c, w: x.measureText(c).width + sp }));
  const xs = size * 0.72;
  const total = letters.reduce((a, l) => a + l.w, 0) + size * 0.12 + xs;
  let at = cx - total / 2;
  const base = cy + size * 0.36;
  x.save();
  x.beginPath();
  x.rect(cx - total, base - size * 0.95, total * 2, size * 1.1);
  x.clip();
  letters.forEach(({ c, w }, i) => {
    const up = back(seg(t, i * 0.07, 0.45 + i * 0.07));
    x.fillStyle = ink;
    x.fillText(c, at, base + (1 - up) * size * 1.2);
    at += w;
  });
  x.translate(at + size * 0.12 + xs / 2, base - xs / 2);
  drawX(x, xs, ink, violet, out(seg(t, 0.3, 0.7)), out(seg(t, 0.45, 0.85)));
  x.restore();
}

/** A pill with a line in it that gets pressed. */
export function button(x: Ctx, text: string, f: Fonts, t: number, o: { cx: number; cy: number; w: number; size: number; bg: string; fg: string; pressAt: number }) {
  const up = back(seg(t, 0, 0.5));
  if (up <= 0) return;
  let s = o.size;
  x.font = `600 ${s}px ${f.text}`;
  const wide = x.measureText(text).width;
  if (wide > o.w - s * 2.4) s *= (o.w - s * 2.4) / wide;
  x.font = `600 ${s}px ${f.text}`;
  const w = x.measureText(text).width + s * 2.4, h = s * 2.3;
  const press = Math.sin(seg(t, o.pressAt, o.pressAt + 0.3) * Math.PI);
  x.save();
  x.translate(o.cx, o.cy);
  x.scale(up * (1 - press * 0.07), up * (1 - press * 0.07));
  const ring = seg(t, o.pressAt + 0.12, o.pressAt + 0.8);
  if (ring > 0 && ring < 1) {
    const g = out(ring) * s * 1.5;
    x.globalAlpha = 1 - ring;
    x.strokeStyle = o.bg;
    x.lineWidth = s * 0.16;
    x.beginPath();
    x.roundRect(-w / 2 - g, -h / 2 - g, w + g * 2, h + g * 2, h);
    x.stroke();
    x.globalAlpha = 1;
  }
  x.fillStyle = o.bg;
  x.beginPath();
  x.roundRect(-w / 2, -h / 2, w, h, h / 2);
  x.fill();
  x.fillStyle = o.fg;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.direction = /[\u0600-\u06ff]/.test(text) ? "rtl" : "ltr";
  x.fillText(text, 0, s * 0.04);
  // the pointer
  const come = out(seg(t, o.pressAt - 0.7, o.pressAt - 0.05));
  if (come > 0) {
    const c = s * 1.15;
    x.translate(w * 0.24 + (1 - come) * s * 6, h * 0.22 + (1 - come) * s * 5);
    x.scale(c / 24, c / 24);
    x.fillStyle = INK;
    x.strokeStyle = "#fff";
    x.lineWidth = 2.4;
    x.lineJoin = "round";
    const arrow = new Path2D("M2 2L9 22L12.6 13.4L21 9.6Z");
    x.stroke(arrow);
    x.fill(arrow);
  }
  x.restore();
}

/* ---------- the Basic clip: flat shapes, one idea to a scene ---------- */

const LOOK = [
  { bg: VIOLET, fg: "#ffffff" },
  { bg: LAV, fg: INK },
  { bg: INK, fg: "#ffffff" },
  { bg: "#ffffff", fg: INK },
];

/** Where the drawing and the words go for each shape of screen. Words sit on the reading side when it's wide. */
export function places(w: number, h: number, rtl: boolean) {
  if (w > h * 1.2) return { art: { x: rtl ? w * 0.28 : w * 0.72, y: h / 2, s: h * 0.52 }, text: { cx: rtl ? w * 0.72 : w * 0.28, cy: h / 2, w: w * 0.42, h: h * 0.62, size: h * 0.135 } };
  const tall = h > w * 1.2;
  return { art: { x: w / 2, y: h * (tall ? 0.36 : 0.35), s: Math.min(w * 0.68, h * 0.44) }, text: { cx: w / 2, cy: h * (tall ? 0.73 : 0.8), w: w * 0.86, h: h * (tall ? 0.3 : 0.32), size: w * (tall ? 0.135 : 0.105) } };
}

function basicScene(x: Ctx, i: number, t: number, len: number, w: number, h: number, line: string, f: Fonts, rtl: boolean) {
  const { bg, fg } = LOOK[i];
  const { art, text } = places(w, h, rtl);
  const s = art.s;
  const end = len - 0.45;
  x.fillStyle = bg;
  x.fillRect(0, 0, w, h);
  x.save();
  x.translate(art.x, art.y);
  if (i === 0) {
    // three rings open, then the X draws itself
    [LILAC, "#8351ff", "#ffffff"].forEach((c, k) => {
      const r = back(seg(t, k * 0.1, 0.6 + k * 0.1)) * s * (0.52 - k * 0.09);
      if (r <= 0) return;
      x.fillStyle = c;
      x.beginPath();
      x.arc(0, 0, r, 0, 7);
      x.fill();
    });
    x.rotate((1 - out(seg(t, 0.4, 1.2))) * -1.2 + Math.sin(t * 2) * 0.04);
    drawX(x, s * 0.36, INK, VIOLET, out(seg(t, 0.45, 0.85)), out(seg(t, 0.6, 1)));
    x.rotate(t * 0.9);
    for (let k = 0; k < 10; k++) {
      x.rotate(Math.PI / 5);
      const b = out(seg(t, 0.7 + k * 0.03, 1.1 + k * 0.03));
      x.fillStyle = "#ffffff";
      x.fillRect(s * 0.57, -s * 0.012, s * 0.075 * b, s * 0.024);
    }
  } else if (i === 1) {
    // a page builds itself, block by block
    const pop = (k: number) => back(seg(t, 0.15 + k * 0.1, 0.6 + k * 0.1));
    const u = s / 100;
    const block = (k: number, bx: number, by: number, bw: number, bh: number, c: string, r = 3) => {
      const p = pop(k);
      if (p <= 0) return;
      x.fillStyle = c;
      x.beginPath();
      x.roundRect((bx + (bw * (1 - p)) / 2) * u, (by + (bh * (1 - p)) / 2) * u, bw * p * u, bh * p * u, r * u * Math.min(1, p));
      x.fill();
    };
    x.rotate((1 - out(seg(t, 0, 0.9))) * 0.35);
    block(0, -50, -42, 100, 84, "#ffffff", 7);
    block(1, -50, -42, 100, 11, INK, 5);
    block(2, -43, -24, 40, 26, VIOLET);
    block(3, 3, -24, 40, 6, INK, 2);
    block(4, 3, -14, 30, 6, "#c9bdf0", 2);
    block(5, 3, -4, 20, 8, VIOLET, 4);
    [0, 1, 2].forEach((k) => block(6 + k, -43 + k * 30, 10, 26, 25, k === 1 ? LILAC : LAV, 4));
    // and a finger scrolls over it
    const go = seg(t, 1.5, 2.2);
    x.globalAlpha = Math.sin(go * Math.PI);
    x.fillStyle = INK;
    x.beginPath();
    x.arc(22 * u, (30 - io(go) * 30) * u, 5 * u, 0, 7);
    x.fill();
  } else if (i === 2) {
    // the pattern: tiles turn over in a wave
    const n = 4, c = s / n;
    for (let k = 0; k < n * n; k++) {
      const a = k % n, b = Math.floor(k / n);
      const p = out(seg(t, 0.08 + (a + b) * 0.07, 0.6 + (a + b) * 0.07));
      const flip = Math.cos(io(seg(t, 1.2 + (a + b) * 0.05, 1.6 + (a + b) * 0.05)) * Math.PI);
      if (p <= 0.01) continue;
      x.save();
      x.translate((a - (n - 1) / 2) * c, (b - (n - 1) / 2) * c);
      x.scale(p * Math.max(0.02, Math.abs(flip)), p);
      const kind = (a + 2 * b + (flip < 0 ? 1 : 0)) % 3;
      x.fillStyle = [VIOLET, LAV, "#ffffff"][kind];
      x.beginPath();
      x.roundRect(-c * 0.46, -c * 0.46, c * 0.92, c * 0.92, c * 0.13);
      x.fill();
      drawX(x, c * 0.44, kind ? INK : "#ffffff", kind ? VIOLET : LAV);
      x.restore();
    }
  }
  x.restore();
  if (i === 3) {
    x.save();
    x.translate(art.x, art.y);
    x.fillStyle = LAV;
    x.beginPath();
    x.arc(0, 0, out(seg(t, 0, 0.8)) * s * 0.62, 0, 7);
    x.fill();
    x.restore();
    wordmark(x, f, art.x, art.y, s * 0.2, INK, VIOLET, t - 0.25);
    button(x, line, f, t - 0.7, { cx: text.cx, cy: text.cy, w: text.w, size: text.size * 0.62, bg: VIOLET, fg: "#ffffff", pressAt: 1.1 });
  } else say(x, line, f, t - 0.3, end - 0.3, { ...text, color: fg });
}

export function drawBasic(x: Ctx, w: number, h: number, t: number, lines: string[], f: Fonts, rtl: boolean) {
  const cuts = BASIC_CUTS;
  const i = sceneAt(cuts, t);
  const len = (k: number) => cuts[k + 1] - cuts[k];
  const into = t - cuts[i];
  const k = io(seg(into, 0, 0.55));
  const prev = (i + 3) % 4;
  // the new scene opens over the last frame of the one before it, each time in another shape
  if (k < 1) basicScene(x, prev, len(prev) + (prev === 3 ? 0 : into), len(prev), w, h, lines[prev], f, rtl);
  x.save();
  if (k < 1) {
    x.beginPath();
    if (i === 0) for (let n = 0; n < 5; n++) x.rect(0, (h / 5) * n, w * io(seg(into, n * 0.05, 0.35 + n * 0.05)), h / 5 + 1);
    else if (i === 1) x.arc(w / 2, h / 2, Math.hypot(w, h) * 0.52 * k, 0, 7);
    else if (i === 2) { const d = (w + h) * 1.05 * k; x.moveTo(0, 0); x.lineTo(d, 0); x.lineTo(0, d); if (k > 0.5) x.rect(0, 0, 0, 0); x.closePath(); }
    else x.rect(0, h * (1 - k), w, h * k);
    x.clip();
  }
  basicScene(x, i, into, len(i), w, h, lines[i], f, rtl);
  x.restore();
}

/* ---------- the words over the Professional clip ---------- */

export function drawProWords(x: Ctx, w: number, h: number, t: number, lines: string[], f: Fonts, rtl: boolean) {
  const i = sceneAt(PRO_CUTS, t);
  const into = t - PRO_CUTS[i], len = PRO_CUTS[i + 1] - PRO_CUTS[i];
  const wide = w > h * 1.2;
  const text = wide
    ? { cx: rtl ? w * 0.74 : w * 0.26, cy: h / 2, w: w * 0.4, h: h * 0.6, size: h * 0.125 }
    : { cx: w / 2, cy: h * 0.2, w: w * 0.86, h: h * 0.24, size: w * 0.125 };
  x.clearRect(0, 0, w, h);
  if (i === 0) {
    x.save();
    x.globalAlpha = 1 - seg(into, len - 0.35, len - 0.05);
    wordmark(x, f, w / 2, wide ? h * 0.82 : h * 0.68, wide ? h * 0.12 : w * 0.13, "#ffffff", "#8f5cff", into - 0.95);
    x.restore();
  } else if (i < 4) say(x, lines[i - 1], f, into - 0.35, len - 0.7, { ...text, color: i === 2 ? INK : "#ffffff" });
  else {
    x.save();
    x.globalAlpha = 1 - seg(into, len - 0.4, len - 0.05);
    wordmark(x, f, w / 2, wide ? h * 0.63 : h * 0.6, wide ? h * 0.13 : w * 0.14, "#ffffff", LAV, into - 0.7);
    button(x, lines[3], f, into - 1.3, { cx: w / 2, cy: wide ? h * 0.83 : h * 0.73, w: wide ? w * 0.6 : w * 0.86, size: wide ? h * 0.06 : w * 0.062, bg: "#ffffff", fg: INK, pressAt: 1.2 });
    x.restore();
  }
}
