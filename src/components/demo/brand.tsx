"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Shuffle } from "lucide-react";
import type { L } from "@/lib/types";
import { cx } from "@/lib/format";
import { input, Page, useTr } from "./kit";

/** `text` is the colour for words on white, when the main colour is too light for them. */
interface Palette { a: string; b: string; c: string; ink: string; text?: string }
/** The three NOVIX looks (black, violet, light) come first, then looks a customer can try. */
export const PALETTES: Palette[] = [
  { a: "#121017", b: "#6b2cf5", c: "#f1ecff", ink: "#fff" },
  { a: "#6b2cf5", b: "#d6c7ff", c: "#f1ecff", ink: "#fff" },
  { a: "#ebe4ff", b: "#6b2cf5", c: "#c3adff", ink: "#121017", text: "#121017" },
  { a: "#5a1a2b", b: "#f3b9a7", c: "#fff3ee", ink: "#fff" },
  { a: "#0e3b43", b: "#f2c14e", c: "#eef7f6", ink: "#fff" },
  { a: "#1f3bd6", b: "#bdf26d", c: "#eef1ff", ink: "#fff" },
  { a: "#f26a2e", b: "#1c1c1c", c: "#fff1ea", ink: "#1c1c1c" },
  { a: "#24472c", b: "#cfe08a", c: "#f2f6ea", ink: "#fff" },
];
const NOVIX_LINE: L = { ar: "نصمّم. نطوّر. نؤتمت.", en: "Design. Develop. Automate." };
const NOVIX_PHONE = "053 511 9090";
/** Our mark first, then the ones a customer can try. */
const MARKS = [4, 0, 1, 2, 3];

/** Four flat marks built from simple shapes and the NOVIX X, drawn in the two brand colours. */
export function Mark({ kind, a, b, className }: { kind: number; a: string; b: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {kind === 0 && <><path d="M10 50a40 40 0 0 1 80 0Z" fill={a} /><path d="M10 56h80a40 40 0 0 1-40 36 40 40 0 0 1-40-36Z" fill={b} /></>}
      {kind === 1 && <><path d="M50 6c22 24 32 38 32 54a32 32 0 0 1-64 0C18 44 28 30 50 6Z" fill={a} /><circle cx="50" cy="62" r="15" fill={b} /></>}
      {kind === 2 && <><rect x="10" y="38" width="18" height="24" rx="9" fill={b} /><rect x="32" y="18" width="18" height="64" rx="9" fill={a} /><rect x="54" y="30" width="18" height="40" rx="9" fill={b} /><rect x="76" y="42" width="14" height="16" rx="7" fill={a} /></>}
      {kind === 3 && <>{[0, 90, 180, 270].map((d) => <path key={d} d="M50 50C50 26 60 10 78 10c0 22-6 36-28 40Z" fill={d % 180 ? b : a} transform={`rotate(${d} 50 50)`} />)}</>}
      {kind === 4 && <><path d="M12.5 0L100 87.5L87.5 100L0 12.5Z" fill={a} /><path d="M87.5 0L100 12.5L12.5 100L0 87.5Z" fill={b} /></>}
    </svg>
  );
}

/** Opens on the NOVIX identity. Type a name, pick a mark and colours, and see your own on real things. */
export default function BrandDemo({ look = 0 }: { look?: number }) {
  const { tr, p } = useTr();
  const [name, setName] = useState("NOVIX");
  const [line, setLine] = useState(p(NOVIX_LINE));
  const [mark, setMark] = useState(MARKS[0]);
  const [pal, setPal] = useState(look);
  const { a, b, c, ink, text = a } = PALETTES[pal];
  const n = name.trim() || tr("اسمك", "Name");
  const ours = n.toUpperCase() === "NOVIX";
  const mix = () => { setMark((mark + 1 + Math.floor(Math.random() * (MARKS.length - 1))) % MARKS.length); setPal((pal + 1 + Math.floor(Math.random() * (PALETTES.length - 1))) % PALETTES.length); };
  const tile = "relative flex items-center justify-center overflow-hidden rounded-[26px] transition-colors duration-500";
  const word = (cls: string, col: string) => <span className={cx("display block max-w-full truncate py-[.3em] font-semibold !leading-[1.2]", ours && "font-[family-name:var(--font-unbounded)]", cls)} style={{ color: col }}>{n}</span>;
  return (
    <Page className="bg-white">
      <div className="sticky top-0 z-10 flex h-[104px] items-center justify-center gap-4 px-6 transition-colors duration-500 @3xl:hidden" style={{ background: a }}><Mark kind={mark} a={ink} b={b} className="h-14 w-14 shrink-0" />{word("text-[30px]", ink)}</div>
      <div className="grid gap-6 p-5 pb-12 @3xl:grid-cols-[290px_1fr] @3xl:p-8">
        <div className="flex flex-col gap-5">
          <h2 className="display text-[26px] font-semibold">{tr("جرّب هويتك", "Try your identity")}</h2>
          <label className="flex flex-col gap-1.5 text-[14.5px] font-medium">{tr("اسم المشروع", "Business name")}<input className={input} maxLength={14} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="flex flex-col gap-1.5 text-[14.5px] font-medium">{tr("النشاط", "What you do")}<input className={input} maxLength={28} value={line} onChange={(e) => setLine(e.target.value)} /></label>
          <div><p className="text-[14.5px] font-medium">{tr("الرمز", "Mark")}</p><div className="mt-2 grid grid-cols-5 gap-2">{MARKS.map((k, i) => <button key={k} onClick={() => setMark(k)} aria-pressed={k === mark} aria-label={`${tr("رمز", "Mark")} ${i + 1}`} className={cx("rounded-2xl border-2 p-2.5", k === mark ? "border-black" : "border-black/10")}><Mark kind={k} a={text} b={b} /></button>)}</div></div>
          <div><p className="text-[14.5px] font-medium">{tr("الألوان", "Colours")}</p><div className="mt-2 grid grid-cols-4 gap-2">{PALETTES.map((x, k) => <button key={k} onClick={() => setPal(k)} aria-pressed={k === pal} aria-label={`${tr("لوحة", "Palette")} ${k + 1}`} className={cx("h-11 overflow-hidden rounded-xl border-2", k === pal ? "border-black" : "border-transparent")} style={{ background: `linear-gradient(90deg,${x.a} 60%,${x.b} 60%)` }} />)}</div></div>
          <button onClick={mix} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-black text-[15px] font-semibold text-white"><Shuffle size={17} /> {tr("اقترح لي شكلاً", "Suggest a look")}</button>
        </div>
        <motion.div key={`${mark}-${pal}`} initial={{ opacity: 0.4, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} className="grid grid-cols-2 gap-3 @3xl:grid-cols-4 @3xl:grid-rows-[325px_325px]">
          <div className={cx(tile, "col-span-2 h-[230px] flex-col gap-4 px-6 @3xl:h-auto")} style={{ background: a }}><Mark kind={mark} a={ink === "#fff" ? "#fff" : ink} b={b} className="h-24 w-24" />{word("text-[40px]", ink)}</div>
          {/* shopping bag */}
          <div className={cx(tile, "h-[230px] @3xl:h-auto")} style={{ background: b }}><svg viewBox="0 0 160 200" className="h-[84%]" aria-hidden="true"><path d="M52 52V34a28 28 0 0 1 56 0v18" fill="none" stroke={c} strokeWidth="5" /><path d="M18 50h110l14 14v124H26L18 180Z" fill={a} /><path d="M128 50l14 14v124l-14-8Z" fill="#000" opacity=".22" /><path d="M18 50h110v130H18Z" fill={a} /></svg><span className="absolute flex w-[44%] flex-col items-center gap-1 pt-6"><Mark kind={mark} a={ink} b={mark === MARKS[0] ? b : c} className="h-11 w-11" />{word("text-[17px]", ink)}</span></div>
          {/* app icon */}
          <div className={cx(tile, "h-[230px] flex-col gap-2.5 @3xl:h-auto")} style={{ background: c }}><span className="flex h-24 w-24 items-center justify-center rounded-[26px] shadow-xl" style={{ background: a }}><Mark kind={mark} a={ink} b={b} className="h-14 w-14" /></span>{word("px-3 text-[14.5px]", "#111")}</div>
          {/* shop sign */}
          <div className={cx(tile, "col-span-2 h-[230px] items-end @3xl:h-auto")} style={{ background: c }}><div className="w-[84%]"><div className="flex h-[74px] items-center justify-center gap-3 rounded-t-xl px-5" style={{ background: a }}><Mark kind={mark} a={ink} b={b} className="h-9 w-9 shrink-0" />{word("text-[27px]", ink)}</div><div className="flex h-7">{Array.from({ length: 12 }, (_, i) => <span key={i} className="flex-1 rounded-b-full" style={{ background: i % 2 ? "#fff" : b }} />)}</div><div className="flex h-[96px] gap-2 bg-white/60 px-3 pt-3"><span className="flex-[2]" style={{ background: `color-mix(in srgb,${a} 25%,white)` }} /><span className="flex-1" style={{ background: a }} /><span className="flex-[2]" style={{ background: `color-mix(in srgb,${a} 25%,white)` }} /></div></div></div>
          {/* business cards */}
          <div className={cx(tile, "col-span-2 h-[230px] @3xl:h-auto")} style={{ background: `color-mix(in srgb,${b} 45%,white)` }}><span className="absolute flex aspect-[1.7] w-[52%] translate-x-[24%] -translate-y-[22%] rotate-6 rounded-xl shadow-lg" style={{ background: a }}><Mark kind={mark} a={ink} b={b} className="absolute right-3 top-3 h-9 w-9" /></span><span className="absolute flex aspect-[1.7] w-[52%] -translate-x-[20%] translate-y-[20%] -rotate-3 flex-col justify-between rounded-xl bg-white p-4 shadow-xl">{word("text-[21px]", text)}<span className="text-[13px] leading-snug text-black/75">{line.trim() || tr("نشاطك", "What you do")}<br /><span dir="ltr">{ours ? NOVIX_PHONE : "05X XXX XXXX"}</span></span></span></div>
        </motion.div>
      </div>
    </Page>
  );
}
