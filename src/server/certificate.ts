import { deflateSync } from "node:zlib";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { AUTHENTICATION, FREELANCE_DOC } from "@/lib/business";
import type { CertificateTier } from "@/lib/certificate";
import { INK as PEN, inkBox, inkPath, type Signature } from "@/lib/signature";

/*
 * The certificate a customer gets when their project is delivered: an A4 page drawn as SVG in tenths of a millimetre.
 * Its border, watermark and seal are guilloche, the woven line pattern of banknotes and share certificates, in the
 * tier's metal. The page shows it as a picture, and the PDF holds the same picture at print resolution.
 */
const W = 2970, H = 2100;
const INK = "#0b0910", GREY = "#5f5a6b", VIOLET = "#6b2cf5";
const DIR = path.join(process.cwd(), "src/server/certificate-assets");
const R = "Cert Regular", B = "Cert SemiBold", D = "Cert Display";
const font = { fontFiles: ["readex-regular", "readex-semibold", "unbounded-semibold"].map((n) => path.join(DIR, `${n}.ttf`)), loadSystemFonts: false, defaultFontFamily: R };

const METAL: Record<CertificateTier, { deep: string; mid: string; soft: string; light: string; ar: string; en: string }> = {
  bronze: { deep: "#6f3c1d", mid: "#a9632f", soft: "#cf9365", light: "#f6dcc4", ar: "برونزية", en: "BRONZE" },
  silver: { deep: "#4b515e", mid: "#7f8796", soft: "#b1b8c4", light: "#f3f5f8", ar: "فضية", en: "SILVER" },
  gold: { deep: "#7a5510", mid: "#b5852a", soft: "#d9b55e", light: "#fbeebf", ar: "ذهبية", en: "GOLD" },
};

export interface CertificateData {
  tier: CertificateTier;
  customer: string;
  project: string;
  /** What was delivered, in Arabic. */
  service: string;
  orderId: string;
  at: string;
  signature?: Signature | null;
}

/* ---------------- text ---------------- */

const clean = (s: string) => s.replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim();
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** Arabic lines run right to left as a whole, also when they start or end with NOVIX or a number. */
const flow = (s: string) => (/[\u0590-\u08ff]/.test(s) ? `\u202b${s}\u202c` : s);
const text = (s: string, x: number, y: number, size: number, f = R, fill = INK, extra = "") =>
  `<text x="${x}" y="${y}" font-family="${f}" font-size="${size}" fill="${fill}" text-anchor="middle" ${extra}>${esc(flow(s))}</text>`;

function width(s: string, size: number, f: string) {
  const box = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="20000" height="200"><text x="10000" y="120" text-anchor="middle" font-family="${f}" font-size="100">${esc(s)}</text></svg>`, { font }).getBBox();
  return ((box?.width ?? 0) * size) / 100;
}

/** A line as large as fits, down to `min`; then it's cut with an ellipsis. */
function fit(s: string, max: number, size: number, min: number, f: string, wrap = (x: string) => x) {
  const w = width(wrap(s), size, f);
  if (w <= max) return { s: wrap(s), size };
  if ((size * max) / w >= min) return { s: wrap(s), size: Math.floor((size * max) / w) };
  let n = s.length;
  while (n > 1 && width(wrap(s.slice(0, n) + "…"), min, f) > max) n = Math.min(n - 1, Math.floor(n * 0.95));
  return { s: wrap(s.slice(0, n).trimEnd() + "…"), size: min };
}

/* ---------------- guilloche ---------------- */

const n1 = (n: number) => Math.round(n * 10) / 10;
const line = (pts: [number, number][], close = false) => `M${pts.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}${close ? "Z" : ""}`;

/** Closed waves around a centre, turned against each other so they weave. */
function rosette(cx: number, cy: number, r: number, amp: number, petals: number, lines: number, twist = 1) {
  let d = "";
  for (let k = 0; k < lines; k++) {
    const phase = (k / lines) * Math.PI * 2 * twist;
    const pts: [number, number][] = [];
    for (let i = 0; i < 360; i++) {
      const a = (i / 360) * Math.PI * 2;
      const q = r + amp * Math.sin(petals * a + phase) + amp * 0.35 * Math.sin(petals * 2 * a - phase);
      pts.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]);
    }
    d += line(pts, true);
  }
  return d;
}

/** A woven band between two points, `half` to each side, with whole waves so it ends where it began. */
function band(x1: number, y1: number, x2: number, y2: number, half: number, wave: number, lines: number) {
  const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const turns = Math.round(len / wave), steps = turns * 16;
  let d = "";
  for (let k = 0; k < lines; k++) {
    const phase = (k / lines) * Math.PI * 2;
    const pts: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, a = t * turns * Math.PI * 2;
      const off = half * (0.62 * Math.sin(a + phase) + 0.38 * Math.sin(2 * a - phase));
      pts.push([x1 + ux * len * t - uy * off, y1 + uy * len * t + ux * off]);
    }
    d += line(pts);
  }
  return d;
}

/* ---------------- parts ---------------- */

/** The wordmark, as in components/site/logo.tsx, centred on `x`. */
function logo(x: number, y: number, size: number) {
  const w = width("NOVI", size, D), s = size * 0.78, gap = size * 0.1, left = x - (w + gap + s) / 2;
  const at = `translate(${n1(left + w + gap)} ${n1(y - s * 0.96)}) scale(${s / 24})`;
  return `<text x="${n1(left)}" y="${y}" font-family="${D}" font-size="${size}" fill="${INK}">NOVI</text>
<g transform="${at}" stroke-width="4.2" stroke-linecap="square"><path d="M3 3 21 21" stroke="${INK}"/><path d="M21 3 3 21" stroke="${VIOLET}"/></g>`;
}

function seal(cx: number, cy: number, tier: CertificateTier) {
  const m = METAL[tier], r = 196, teeth = 48;
  const edge: [number, number][] = Array.from({ length: teeth * 2 }, (_, i) => {
    const a = (i / (teeth * 2)) * Math.PI * 2, q = i % 2 ? r : r - 11;
    return [cx + q * Math.cos(a), cy + q * Math.sin(a)];
  });
  const ring = 146;
  const words = `NOVIX DIGITAL SOLUTIONS  •  ${m.en} CERTIFICATE  •  `.replaceAll(" ", "\u00a0");
  // Spaced so the words close the circle.
  const spread = (2 * Math.PI * ring - width(words.trimEnd() + "\u00a0\u00a0", 21, D)) / words.length;
  return `<path d="${line(edge, true)}" fill="url(#metal)" stroke="${m.deep}" stroke-width="2" stroke-linejoin="round"/>
<circle cx="${cx}" cy="${cy}" r="${r - 20}" fill="none" stroke="${m.deep}" stroke-width="2"/>
<circle cx="${cx}" cy="${cy}" r="${r - 26}" fill="none" stroke="${m.light}" stroke-width="2.5"/>
<circle cx="${cx}" cy="${cy}" r="${r - 30}" fill="${m.light}" fill-opacity=".62"/>
<path id="ring" d="M${cx} ${cy - ring}A${ring} ${ring} 0 1 1 ${cx - 0.1} ${cy - ring}" fill="none"/>
<text font-family="${D}" font-size="21" letter-spacing="${n1(spread)}" fill="${m.deep}"><textPath href="#ring">${words}</textPath></text>
<circle cx="${cx}" cy="${cy}" r="126" fill="#ffffff" stroke="${m.deep}" stroke-width="2.5"/>
<path d="${rosette(cx, cy, 97, 20, 14, 10)}" fill="none" stroke="${m.soft}" stroke-width="1.3"/>
<circle cx="${cx}" cy="${cy}" r="84" fill="#ffffff"/>
<g transform="translate(${cx - 38} ${cy - 66}) scale(${76 / 24})" stroke-width="4.2" stroke-linecap="square"><path d="M3 3 21 21" stroke="${INK}"/><path d="M21 3 3 21" stroke="${VIOLET}"/></g>
${text(m.ar, cx, cy + 58, 40, B, m.deep)}`;
}

/** The owner's name over the line, or under it once they have signed. */
function owner(x: number, signature?: Signature | null) {
  const rule = `<path d="M${x - 270} 1500H${x + 270}" stroke="${INK}" stroke-width="2.5"/>`;
  const name = "غالب مشعل الحربي", role = "مالك NOVIX", en = "Owner, NOVIX Digital Solutions";
  const box = signature && inkBox(signature);
  if (!box) return text(name, x, 1466, 52, B) + rule + text(role, x, 1552, 34, R, GREY) + text(en, x, 1610, 30, R, GREY);
  const k = Math.min(500 / box.w, 200 / box.h, 0.62);
  const at = `translate(${n1(x - (box.x + box.w / 2) * k)} ${n1(1494 - (box.y + box.h) * k)}) scale(${k.toFixed(4)})`;
  return `${rule}<path d="${inkPath(signature!)}" fill="${PEN}" transform="${at}"/>${text(name, x, 1558, 44, B)}${text(role, x, 1612, 34, R, GREY)}${text(en, x, 1660, 28, R, GREY)}`;
}

const day = (iso: string, locale: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Riyadh" }).format(new Date(iso));

export function certificateSvg(c: CertificateData) {
  const m = METAL[c.tier], X = W / 2;
  const o = 118, i = 214, mid = (o + i) / 2, half = (i - o) / 2 - 6;
  const corners = [[mid, mid], [W - mid, mid], [mid, H - mid], [W - mid, H - mid]];
  const customer = fit(clean(c.customer) || "NOVIX", 2250, 132, 60, B);
  const project = fit(clean(c.project), 2250, 84, 46, B, (x) => `«${x}»`);
  const service = fit(clean(c.service), 1500, 42, 34, R);
  const facts: [string, string][] = [
    ["وثيقة العمل الحر", FREELANCE_DOC],
    ["توثيق التجارة الإلكترونية", AUTHENTICATION.number],
    ["الجوال", "053 511 9090"],
    ["البريد الإلكتروني", "novix.ksa@gmail.com"],
    ["الموقع", "novix-sa.vercel.app"],
  ];
  const right = 2350, left = 620;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>
<linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${m.soft}"/><stop offset=".22" stop-color="${m.light}"/><stop offset=".42" stop-color="${m.soft}"/><stop offset=".6" stop-color="${m.mid}"/><stop offset=".78" stop-color="${m.light}"/><stop offset="1" stop-color="${m.mid}"/></linearGradient>
<linearGradient id="weave" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="${H}"><stop stop-color="${m.mid}"/><stop offset=".25" stop-color="${m.soft}"/><stop offset=".5" stop-color="${m.deep}"/><stop offset=".75" stop-color="${m.soft}"/><stop offset="1" stop-color="${m.mid}"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="#ffffff"/>
<path d="${rosette(X, 960, 560, 150, 12, 16)}${rosette(X, 960, 300, 90, 12, 10)}" fill="none" stroke="${VIOLET}" stroke-opacity=".085" stroke-width="1.6"/>
<g fill="none" stroke="url(#weave)" stroke-width="1.7">
<path d="${band(i, mid, W - i, mid, half, 86, 7)}${band(i, H - mid, W - i, H - mid, half, 86, 7)}${band(mid, i, mid, H - i, half, 86, 7)}${band(W - mid, i, W - mid, H - i, half, 86, 7)}"/>
</g>
<rect x="${o - 14}" y="${o - 14}" width="${W - 2 * (o - 14)}" height="${H - 2 * (o - 14)}" fill="none" stroke="${INK}" stroke-width="7"/>
<rect x="${o}" y="${o}" width="${W - 2 * o}" height="${H - 2 * o}" fill="none" stroke="${m.mid}" stroke-width="2.5"/>
<rect x="${i}" y="${i}" width="${W - 2 * i}" height="${H - 2 * i}" fill="none" stroke="${m.mid}" stroke-width="2.5"/>
<rect x="${i + 14}" y="${i + 14}" width="${W - 2 * (i + 14)}" height="${H - 2 * (i + 14)}" fill="none" stroke="${INK}" stroke-width="2"/>
${corners.map(([x, y]) => `<rect x="${x - 62}" y="${y - 62}" width="124" height="124" fill="#ffffff" stroke="${INK}" stroke-width="4"/><path d="${rosette(x, y, 33, 17, 8, 8)}" fill="none" stroke="${m.mid}" stroke-width="1.6"/><g transform="translate(${x - 17} ${y - 17}) scale(${34 / 24})" stroke-width="4.6" stroke-linecap="square"><path d="M3 3 21 21" stroke="${INK}"/><path d="M21 3 3 21" stroke="${VIOLET}"/></g>`).join("")}
${logo(X, 378, 82)}
${text("شهادة إتمام مشروع", X, 560, 124, B)}
${text("Certificate of Project Completion", X, 668, 32, D, GREY)}
${text("تُمنح هذه الشهادة إلى", X, 776, 42, R, GREY)}
${text(customer.s, X, 920, customer.size, B)}
<path d="M${X - 420} 1003H${X + 420}" stroke="url(#weave)" stroke-width="5"/>
${text("تقديراً لثقتكم في NOVIX، وبمناسبة إتمام مشروعكم وتسليمه كاملاً", X, 1084, 42, R, GREY)}
${text(project.s, X, 1200, project.size, B, "#4c14d0")}
${text(service.s, X, 1270, service.size, R, INK)}
${seal(X, 1500, c.tier)}
<g>
${text(day(c.at, "ar-SA-u-ca-gregory-nu-latn"), right, 1466, 44, B)}
<path d="M${right - 270} 1500H${right + 270}" stroke="${INK}" stroke-width="2.5"/>
${text("تاريخ التسليم", right, 1552, 34, R, GREY)}
${text(`رقم الشهادة ${"\u2066"}${clean(c.orderId)}${"\u2069"}`, right, 1610, 34, R, GREY)}
${owner(left, c.signature)}
</g>
<path d="M330 1738H${W - 330}" stroke="${m.soft}" stroke-width="2"/>
${facts.map(([k, v], j) => { const x = 2440 - j * 477; return text(k, x, 1788, 27, R, GREY) + text(v, x, 1830, 30, B, INK); }).join("")}
</svg>`;
}

/* ---------------- files ---------------- */

export const certificatePng = (c: CertificateData, px = 1600) => new Uint8Array(new Resvg(certificateSvg(c), { font, fitTo: { mode: "width", value: px } }).render().asPng());

/** An A4 page, landscape, filled with the certificate at 300 dots an inch. With `print`, opening it on a computer asks to print it. */
export function certificatePdf(c: CertificateData, print = false) {
  const img = new Resvg(certificateSvg(c), { font, fitTo: { mode: "width", value: 3508 } }).render();
  const { width: w, height: h, pixels } = img;
  // The picture without its opacity, each row as the difference from the one above: flat paper packs into almost nothing.
  const row = w * 3 + 1, raw = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) {
    raw[y * row] = 2;
    for (let x = 0; x < w; x++)
      for (let k = 0; k < 3; k++) {
        const at = (y * w + x) * 4 + k;
        raw[y * row + 1 + x * 3 + k] = pixels[at] - (y ? pixels[at - w * 4] : 0);
      }
  }
  const data = deflateSync(raw, { level: 6 });
  const pw = 841.89, ph = 595.28;
  const draw = Buffer.from(`q ${pw} 0 0 ${ph} 0 0 cm /I Do Q`);
  const title = Buffer.from("\ufeff" + `NOVIX ${clean(c.orderId)}`, "utf16le").swap16().toString("hex");
  const parts: Buffer[] = [Buffer.from("%PDF-1.7\n%\u00e2\u00e3\u00cf\u00d3\n", "latin1")];
  const at: number[] = [];
  let size = parts[0].length;
  const add = (head: string, stream?: Buffer) => {
    at.push(size);
    const b = Buffer.concat([Buffer.from(`${at.length} 0 obj\n${head}\n`), ...(stream ? [Buffer.from("stream\n"), stream, Buffer.from("\nendstream\n")] : []), Buffer.from("endobj\n")]);
    parts.push(b);
    size += b.length;
  };
  add(`<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None/DisplayDocTitle true>>${print ? "/OpenAction<</Type/Action/S/Named/N/Print>>" : ""}>>`);
  add("<</Type/Pages/Kids[3 0 R]/Count 1>>");
  add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pw} ${ph}]/Contents 4 0 R/Resources<</XObject<</I 5 0 R>>>>>>`);
  add(`<</Length ${draw.length}>>`, draw);
  add(`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/FlateDecode/DecodeParms<</Predictor 15/Colors 3/BitsPerComponent 8/Columns ${w}>>/Length ${data.length}>>`, data);
  add(`<</Title<${title}>/Author(NOVIX)>>`);
  const xref = `xref\n0 ${at.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<</Size ${at.length + 1}/Root 1 0 R/Info 6 0 R>>\nstartxref\n${size}\n%%EOF\n`;
  return new Uint8Array(Buffer.concat([...parts, Buffer.from(xref)]));
}
