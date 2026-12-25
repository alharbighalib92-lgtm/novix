import { readFileSync } from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import type { DashboardWidgets } from "@/components/widgets/dashboard";
import type { PhoneSize, PhoneTile } from "@/lib/phone-code";
import type { Locale } from "@/lib/types";
import { RIYAL } from "@/lib/format";

/*
 * The dashboard's widgets as pictures for the iPhone's Home Screen: same shapes, colours and numbers as components/widgets/tiles.tsx,
 * drawn as SVG in the same units (1/640 of a small tile, 1/1320 of a large one, 1/770 of the wide one's height).
 */
const V = "#7a3dff", INK = "#16131b", GREY = "#6f6979";
const DIR = path.join(process.cwd(), "src/server/phone-assets");
const FONT = { 300: "NVX Light", 400: "NVX Regular", 500: "NVX Medium" } as const;
type Weight = keyof typeof FONT;
const font = { fontFiles: ["light", "regular", "medium"].map((n) => path.join(DIR, `readex-${n}.ttf`)), loadSystemFonts: false, defaultFontFamily: FONT[300] };

const SIZE: Record<PhoneSize, [number, number, number]> = { small: [640, 640, 600], medium: [1648, 770, 1200], large: [1320, 1385, 1200] };
const NATIVE: Record<PhoneTile, PhoneSize> = { map: "large", wallet: "small", chat: "small", sales: "medium", bars: "small", calendar: "large" };

/* ---------------- text ---------------- */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[\u0000-\u0008\u000b-\u001f]/g, " ");
const isRtl = (s: string) => /^[^A-Za-z\u0590-\u08ff]*[\u0590-\u08ff]/.test(s);

const widths = new Map<string, number>();
function width(s: string, size: number, w: Weight) {
  if (!s.trim()) return 0;
  const k = w + s;
  let v = widths.get(k);
  if (v === undefined) {
    const box = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="9000" height="200"><text x="4000" y="120" text-anchor="middle" font-family="${FONT[w]}" font-size="100">${esc(s)}</text></svg>`, { font }).getBBox();
    v = (box?.width ?? 0) / 100;
    if (widths.size > 4000) widths.clear();
    widths.set(k, v);
  }
  return v * size;
}

/** `s` cut to `max` with an ellipsis. */
function fit(s: string, max: number, size: number, w: Weight) {
  if (width(s, size, w) <= max) return s;
  const c = [...s];
  let lo = 0, hi = c.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (width(c.slice(0, mid).join("").trimEnd() + "…", size, w) <= max) lo = mid;
    else hi = mid - 1;
  }
  return c.slice(0, lo).join("").trimEnd() + "…";
}
function wrap(s: string, max: number, size: number, w: Weight, lines: number) {
  const words = s.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  while (words.length && out.length < lines) {
    if (out.length === lines - 1) { out.push(fit(words.join(" "), max, size, w)); break; }
    let line = words.shift()!;
    while (words.length && width(`${line} ${words[0]}`, size, w) <= max) line += " " + words.shift();
    out.push(fit(line, max, size, w));
  }
  return out;
}

type Side = "start" | "end" | "middle";
interface TextOpt { size: number; w?: Weight; fill?: string; side?: Side; max?: number; opacity?: number }

/** Drawing helpers for one tile. `x` always counts from the side the language starts on. */
function pen(W: number, rtl: boolean) {
  const X = (x: number) => (rtl ? W - x : x);
  /** Baseline of a line whose box starts at `top`. */
  const base = (top: number, size: number, lh = 1.3) => top + size * ((lh - 1.25) / 2 + 1);
  const at = (s: string, x: number, y: number, anchor: string, { size, w = 300, fill = "#fff", max, opacity }: TextOpt) => {
    const t = max ? fit(s, max, size, w) : s;
    // An explicit isolate keeps numbers and punctuation on the right side of Arabic text.
    const body = isRtl(t) && (rtl || !/[A-Za-z]/.test(t)) ? `\u2067${t}\u2069` : t;
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${FONT[w]}" font-size="${size}" fill="${fill}"${opacity ? ` opacity="${opacity}"` : ""}>${esc(body)}</text>`;
  };
  const text = (s: string, x: number, y: number, o: TextOpt) => {
    const side = o.side ?? "start";
    return at(s, X(x), y, side === "middle" ? "middle" : (side === "start") === rtl ? "end" : "start", o);
  };
  /** A box whose `x` is its starting side. */
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string, more = "") => `<rect x="${rtl ? W - x - w : x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(r, h / 2, w / 2)}" fill="${fill}" ${more}/>`;
  /** An icon drawn in a 24-unit box, `size` wide. */
  const icon = (d: string, x: number, y: number, size: number) => `<g transform="translate(${rtl ? W - x - size : x} ${y}) scale(${size / 24})">${d}</g>`;
  return { X, base, at, text, box, icon, rtl, W };
}
type Pen = ReturnType<typeof pen>;

/** The symbol is added to the readex files here, from the font in SAUDI-RIYAL-OFL.txt.
 *  An amount with the riyal symbol to its left in both languages. */
function sum(p: Pen, num: string, x: number, y: number, size: number, mark: number, gap: number, a: Partial<TextOpt>, b: Partial<TextOpt>) {
  const nx = p.rtl ? x : x + width(RIYAL, mark, 400) + gap;
  const mx = p.rtl ? x + width(num, size, 300) + gap : x;
  return p.text(num, nx, y, { ...a, size }) + p.text(RIYAL, mx, y, { ...b, size: mark, w: 400 });
}

const BOLT = (c: string) => `<path fill="${c}" d="M13.6 1.5 4.2 13.4c-.4.5 0 1.1.6 1.1h5.6l-1.7 7.600c-.2.8.8 1.300 1.300.7l9.700-12.100c.4-.5 0-1.200-.6-1.200h-5.400l1.400-7.300c.1-.9-1-1.400-1.500-.7z"/>`;
const n0 = (n: number) => Math.round(n).toLocaleString("en");
const DARK = `<linearGradient id="bg" x1=".2" y1="0" x2=".8" y2="1"><stop stop-color="#1a171f"/><stop offset=".45" stop-color="#121016"/><stop offset="1" stop-color="#0d0b10"/></linearGradient>`;
const LIGHT = `<linearGradient id="bg" x1=".2" y1="0" x2=".8" y2="1"><stop stop-color="#fdfcfe"/><stop offset=".6" stop-color="#f3f1f5"/><stop offset="1" stop-color="#eae7ed"/></linearGradient>`;
const SOFT = `<filter id="soft" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#2b2045" flood-opacity=".14"/></filter>`;

/* ---------------- the road ---------------- */

const ROADS = ["M-20 330H1340", "M-20 760C240 760 360 640 620 640S1000 560 1340 560", "M330-20V640C330 800 420 860 420 1100", "M860-20C860 200 760 300 760 480S900 760 900 1100", "M1130-20V1100", "M-20 520 330 460", "M620 640 548 1100", "M-20 930 420 900 900 930 1340 880", "M560-20 600 330 540 645"];
type P = [number, number];
const ROUTE: P[][] = [
  [[1130, 960], [1130, 640]],
  [[1130, 640], [1130, 590], [1100, 566], [1040, 572]],
  [[1040, 572], [900, 582], [760, 640], [620, 640]],
  [[620, 640], [500, 640], [430, 668], [330, 716]],
  [[330, 716], [330, 460]],
  [[330, 460], [330, 373.300], [290, 330], [210, 330]],
  [[210, 330], [170, 330]],
];
/** The route as short straight steps, so a share of it can be drawn and its end found. */
const LINE: P[] = ROUTE.flatMap((s, i) => {
  const steps = s.length === 2 ? 1 : 40;
  return Array.from({ length: steps + 1 }, (_, k): P => {
    const t = k / steps, q = 1 - t;
    if (s.length === 2) return [s[0][0] * q + s[1][0] * t, s[0][1] * q + s[1][1] * t];
    const f = (j: 0 | 1) => q ** 3 * s[0][j] + 3 * q * q * t * s[1][j] + 3 * q * t * t * s[2][j] + t ** 3 * s[3][j];
    return [f(0), f(1)];
  }).slice(i ? 1 : 0);
});
function along(share: number) {
  const len = LINE.slice(1).map((p, i) => Math.hypot(p[0] - LINE[i][0], p[1] - LINE[i][1]));
  let left = len.reduce((a, b) => a + b, 0) * share;
  const pts: P[] = [LINE[0]];
  for (let i = 0; i < len.length && left > 0; i++) {
    const k = Math.min(1, left / len[i]), a = LINE[i], b = LINE[i + 1];
    pts.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    left -= len[i];
  }
  const e = pts[pts.length - 1], b = pts[pts.length - 2] ?? e;
  return { d: "M" + pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L"), end: e, turn: (Math.atan2(e[1] - b[1], e[0] - b[0]) * 180) / Math.PI + 90 };
}
const STOPS = [
  { ar: "التصميم", en: "Design", d: "M7 17.5 17.4 7.100a2 2 0 0 1 2.800 2.800L9.800 20.300 6 21z" },
  { ar: "التطوير", en: "Build", d: "M9 8l-5 5 5 5M16 8l5 5-5 5" },
  { ar: "الإطلاق", en: "Launch", d: "M12.5 21V6M6.500 12l6-6 6 6" },
];

function map(p: Pen, lang: Locale, { next }: DashboardWidgets) {
  const r = along(0.07 + 0.93 * next.at);
  const cw = (1320 - 88 - 44) / 3, y = 1105;
  return `<defs>${LIGHT}${SOFT}<clipPath id="m"><rect x="44" y="44" width="1232" height="1025" rx="110"/></clipPath></defs><rect width="1320" height="1385" fill="url(#bg)"/>
<g clip-path="url(#m)" fill="none" stroke-linejoin="round"><rect width="1320" height="1385" fill="#d9d6de"/>${ROADS.map((d) => `<path d="${d}" stroke="#fff" stroke-width="34"/>`).join("")}<path d="${r.d}" stroke="${V}" stroke-width="30" stroke-linecap="round"/></g>
<g transform="translate(${r.end[0]} ${r.end[1]}) rotate(${r.turn})"><circle r="60" fill="${V}" opacity=".22"/><circle r="38" fill="${V}" stroke="#fff" stroke-width="9"/><path d="M0-17 13 14 0 7-13 14Z" fill="#fff"/></g>
${p.box(92, 92, 700, 188, 44, "#fff", 'filter="url(#soft)"')}
${p.text(next.title, 130, p.base(116, 54), { size: 54, w: 500, fill: INK, max: 624 })}
${p.text(next.sub, 130, p.base(188, 48), { size: 48, w: 400, fill: GREY, max: 624 })}
${STOPS.map((s, k) => {
    const now = k === next.stop, x = 44 + k * (cw + 22);
    const word = lang === "ar" ? (now ? "الآن" : k < next.stop ? "تم" : "بعدها") : now ? "Now" : k < next.stop ? "Done" : "Next";
    return `${p.box(x, y, cw, 236, 52, now ? "#121016" : "#e4e0ea")}${p.icon(`<path d="${s.d}" fill="none" stroke="${now ? "#fff" : INK}" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/>`, x + 32, y + 76, 80)}${p.text(s[lang], x + 134, p.base(y + 56, 50), { size: 50, w: 400, fill: now ? "#fff" : INK })}${p.text(word, x + 134, p.base(y + 120, 45), { size: 45, w: 400, fill: now ? "#b9b2c6" : GREY })}`;
  }).join("")}`;
}

/* ---------------- wallets ---------------- */

function wallet(p: Pen, lang: Locale, { wallet: w }: DashboardWidgets) {
  const size = w.amount >= 100000 ? 104 : w.amount >= 10000 ? 122 : 140;
  const y = p.base(222, size, 1.1), num = n0(w.amount);
  const pill = `${w.count} ${w.label}`, pw = width(pill, 48, 500) + 68;
  return `<defs>${DARK}</defs><rect width="640" height="640" fill="url(#bg)"/>
${p.text(w.title, 62, p.base(62, 56), { size: 56, w: 400, fill: "#f4f2f7", max: 400 })}
${p.icon(`<g fill="none" stroke="#a27bff" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round"><path d="M4 7.500V17a3 3 0 0 0 3 3h11a2 2 0 0 0 2-2V9.500a2 2 0 0 0-2-2H5.500A1.700 1.700 0 0 1 5.500 4H17"/><circle cx="16.200" cy="13.700" r=".9" fill="#a27bff"/></g>`, 640 - 62 - 78, 60, 78)}
${sum(p, num, 62, y, size, size * 0.62, 22, { fill: "#f4f2f7" }, { fill: "#a39dae" })}
${p.box(62, 470, pw, 104, 34, "#6b2cf5")}${p.text(pill, 62 + pw / 2, p.base(470 + (104 - 62) / 2, 48), { size: 48, w: 500, side: "middle" })}`;
}

/* ---------------- chat ---------------- */

function chat(p: Pen, _lang: Locale, { chat: c }: DashboardWidgets) {
  const size = 46, lh = 64, max = 548 * 0.92 - 64;
  const all = c.bubbles.slice(-2).map((b) => ({ ...b, lines: wrap(b.text, max, size, 400, c.bubbles.length > 1 ? 2 : 4) }));
  const hs = all.map((b) => b.lines.length * lh + 34);
  let y = 186 + (408 - hs.reduce((a, b) => a + b, 0) - 18 * (all.length - 1)) / 2;
  const rows = all.map((b, k) => {
    const w = Math.max(...b.lines.map((l) => width(l, size, 400))) + 66, h = hs[k];
    const x = b.mine ? 640 - 46 - w : 46, left = p.rtl ? 640 - x - w : x;
    const r = 42, tuckLeft = b.mine === p.rtl;
    const bl = tuckLeft ? 12 : r, br = tuckLeft ? r : 12;
    const d = `M${left + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - r - br}a${br} ${br} 0 0 1-${br} ${br}h${-(w - br - bl)}a${bl} ${bl} 0 0 1-${bl}-${bl}v${-(h - r - bl)}a${r} ${r} 0 0 1 ${r}-${r}z`;
    const rtl = isRtl(b.text);
    const out = `<path d="${d}" fill="${b.mine ? "#6b2cf5" : "#fff"}" ${b.mine ? "" : 'filter="url(#soft)"'}/>${b.lines.map((l, i) => p.at(l, rtl ? left + w - 33 : left + 33, p.base(y + 13 + i * lh, size, lh / size), rtl ? "end" : "start", { size, w: 400, fill: b.mine ? "#fff" : INK })).join("")}`;
    y += h + 18;
    return out;
  });
  const bx = p.X(138);
  return `<defs>${LIGHT}${SOFT}</defs><rect width="640" height="640" fill="url(#bg)"/>
${p.box(54, 54, 92, 92, 30, "#121016")}${p.icon('<path d="M4 4 20 20" stroke="#fff" stroke-width="4.200" stroke-linecap="square"/><path d="M20 4 4 20" stroke="#6b2cf5" stroke-width="4.200" stroke-linecap="square"/>', 54 + 24, 54 + 24, 44)}
${c.unread > 0 ? `<circle cx="${bx}" cy="62" r="31" fill="#fbfafc"/><circle cx="${bx}" cy="62" r="26" fill="#6b2cf5"/>${p.at(String(Math.min(c.unread, 9)), bx, 74, "middle", { size: 36, w: 500 })}` : ""}
${p.text(c.name, 178, p.base(44, 50), { size: 50, w: 500, fill: INK, max: 400 })}
${p.text(c.sub, 178, p.base(102, 44), { size: 44, w: 400, fill: GREY, max: 400 })}
${rows.join("")}`;
}

/* ---------------- sales ---------------- */

const laptop = (f: number) => `data:image/png;base64,${readFileSync(path.join(DIR, `laptop-${f}.png`)).toString("base64")}`;

function sales(p: Pen, _lang: Locale, { sales: s }: DashboardWidgets) {
  const W = 1648, f = Math.round((0.42 + 0.58 * s.share) * 23);
  const size = s.amount >= 100000 ? 128 : 150, num = n0(s.amount), y = p.base(318, size, 1.1);
  const inner = W - 168, lw = 780, lh = 585;
  const pw = s.pill ? width(s.pill, 48, 400) + 128 : 0;
  return `<defs><radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${p.rtl ? W : 0} 308) scale(${W * 0.9} 1155)"><stop stop-color="#6a2df2"/><stop offset=".34" stop-color="#3d1599"/><stop offset=".62" stop-color="#1c0b45"/><stop offset="1" stop-color="#100c18"/></radialGradient>
<linearGradient id="bar" x1="${p.rtl ? 0 : 1}" x2="${p.rtl ? 1 : 0}"><stop stop-color="#b79bff"/><stop offset=".3" stop-color="${V}"/><stop offset="1" stop-color="#6b2cf5"/></linearGradient></defs>
<rect width="${W}" height="770" fill="url(#glow)"/>
<image href="${laptop(f)}" x="${p.rtl ? 50 : W - 50 - lw}" y="-6" width="${lw}" height="${lh}"/>
${wrap(s.title, 760, 80, 300, 2).map((l, i) => p.text(l, 84, p.base(66 + i * 104, 80), { size: 80 })).join("")}
${sum(p, num, 84, y, size, size * 0.62, 24, {}, { opacity: 0.7 })}
<rect x="84" y="548" width="${inner}" height="44" rx="22" fill="#fff"/>${s.share > 0 ? p.box(84, 548, Math.max(44, inner * s.share), 44, 22, "url(#bar)") : ""}
${p.text(s.status, 84, p.base(626, 50), { size: 50, w: 400, fill: "#d6cdec", max: inner - pw - 30 })}
${s.pill ? `${p.box(W - 84 - pw, 616, pw, 92, 32, "#fff", 'fill-opacity=".13"')}${p.icon(BOLT("#fff"), W - 84 - pw + 32, 640, 44)}${p.text(s.pill, W - 84 - pw + 92, p.base(631, 48), { size: 48, w: 400 })}` : ""}`;
}

/* ---------------- progress ---------------- */

function bars(p: Pen, _lang: Locale, { bars: b }: DashboardWidgets) {
  const num = `${b.value}%`, nw = width(num, 128, 300), x0 = (640 - nw - 100) / 2, bw = (640 - 132 - 48) / 5;
  return `<defs>${LIGHT}<clipPath id="b">${[0, 1, 2, 3, 4].map((k) => `<rect x="${66 + k * (bw + 12)}" y="260" width="${bw}" height="186" rx="28"/>`).join("")}</clipPath></defs><rect width="640" height="640" fill="url(#bg)"/>
<g transform="translate(${x0} 98) scale(${84 / 24})">${BOLT(V)}</g>${p.at(num, x0 + 100, p.base(68, 128, 1.15), "start", { size: 128, fill: "#4c4756" })}
<g clip-path="url(#b)"><rect y="250" width="640" height="210" fill="#d6d1de"/>${[0, 1, 2, 3, 4].map((k) => {
    const h = 186 * Math.min(1, Math.max(0, b.share * 5 - k));
    return h > 0 ? p.box(66 + k * (bw + 12), 446 - h, bw, h, 28, V) : "";
  }).join("")}</g>
${p.at(fit(b.label, 560, 50, 400), 320, p.base(500, 50), "middle", { size: 50, w: 400, fill: GREY })}`;
}

/* ---------------- calendar ---------------- */

function calendar(p: Pen, lang: Locale, { calendar: c }: DashboardWidgets) {
  const lead = new Date(c.year, c.month, 1).getDay(), total = new Date(c.year, c.month + 1, 0).getDate();
  const rows = Math.ceil((lead + total) / 7), step = rows > 5 ? 158 : 188, col = (1320 - 160) / 7;
  const month = `${c.monthName} ${c.year}`, mw = width(month, 46, 400) + 64;
  const title = lang === "ar" ? ["مواعيد", "التسليم"] : ["Delivery", "dates"];
  let marks = "";
  const cells = Array.from({ length: lead + total }, (_, k) => {
    const d = new Date(c.year, c.month, k - lead + 1).getDate(), x = p.X(80 + col * ((k % 7) + 0.5)), y = 436 + Math.floor(k / 7) * step;
    const mine = k >= lead, today = mine && d === c.today, due = mine && c.due.includes(d);
    if (today) {
      const t = lang === "ar" ? "اليوم" : "Today", tw = width(t, 38, 500) + 36;
      marks = `<rect x="${x - tw / 2}" y="${y - 100}" width="${tw}" height="54" rx="18" fill="${due ? V : "#fff"}"/>${p.at(t, x, y - 60, "middle", { size: 38, w: 500, fill: due ? "#fff" : INK })}`;
    }
    return `${mine ? `<circle cx="${x}" cy="${y}" r="65" fill="${today ? "#fff" : due ? V : "#1f1c25"}"/>` : ""}${p.at(String(d), x, y + 18, "middle", { size: 52, w: today || due ? 500 : 300, fill: !mine ? "#6b6474" : today ? INK : due ? "#fff" : "#f4f2f7" })}`;
  });
  return `<defs>${DARK}</defs><rect width="1320" height="1385" fill="url(#bg)"/>
${title.map((t, i) => p.text(t, 88, p.base(74 + i * 104, 80), { size: 80, fill: "#f4f2f7" })).join("")}
${p.box(1320 - 88 - mw, 98, mw, 96, 28, "#27232e")}${p.text(month, 1320 - 88 - mw / 2, p.base(98 + 18, 46), { size: 46, w: 400, side: "middle" })}
${cells.join("")}${marks}`;
}

const DRAW: Record<PhoneTile, (p: Pen, lang: Locale, d: DashboardWidgets) => string> = { map, wallet, chat, sales, bars, calendar };
const GROUND: Record<PhoneTile, string> = { map: "#f3f1f5", wallet: "#121016", chat: "#f3f1f5", sales: "#100c18", bars: "#f3f1f5", calendar: "#121016" };

/** A widget as a PNG. A tile put in a size it was not made for keeps its shape and sits in the middle. */
export function drawTile(tile: PhoneTile, size: PhoneSize, lang: Locale, data: DashboardWidgets): Uint8Array<ArrayBuffer> {
  const [w, h] = SIZE[NATIVE[tile]];
  const [W, H, px] = SIZE[size];
  const k = Math.min(W / w, H / h);
  const art = DRAW[tile](pen(w, lang === "ar"), lang, data);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${GROUND[tile]}"/><svg x="${(W - w * k) / 2}" y="${(H - h * k) / 2}" width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}">${art}</svg></svg>`;
  return new Uint8Array(new Resvg(svg, { font, fitTo: { mode: "width", value: px } }).render().asPng());
}
