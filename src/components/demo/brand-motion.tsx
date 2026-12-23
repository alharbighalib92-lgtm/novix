"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { cx } from "@/lib/format";
import { Mark, PALETTES } from "./brand";
import { input, Page, useTr } from "./kit";

const Motion = dynamic(() => import("@/components/three/brand-motion"), { ssr: false, loading: () => null });

/** Opens on the NOVIX identity; the visitor changes it to their own. */
const NOVIX = { a: "#121017", b: "#6b2cf5", c: "#f1ecff", ink: "#fff" };
const COLOURS = [NOVIX, ...PALETTES];
const MARKS = [4, 0, 1, 2, 3];

/** Type a name, pick a mark and colours, and watch the 3D motion clip play with them. */
export default function BrandMotionDemo() {
  const { tr } = useTr();
  const [name, setName] = useState("NOVIX");
  const [line, setLine] = useState(tr("نصمّم. نطوّر. نؤتمت.", "Design. Develop. Automate."));
  const [mark, setMark] = useState(4);
  const [pal, setPal] = useState(0);
  const look = { ...COLOURS[pal], mark, name: name.trim() || tr("اسمك", "Name"), line: line.trim() };
  return (
    <Page className="bg-white">
      <div className="flex flex-col gap-6 p-4 pb-10 @3xl:grid @3xl:grid-cols-[1fr_270px] @3xl:p-6">
        <div className="sticky top-3 z-10 @3xl:static"><Motion look={look} className="aspect-square w-full rounded-[24px] @3xl:aspect-auto @3xl:h-[690px]" /></div>
        <div className="flex flex-col gap-5">
          <h2 className="display text-[24px] font-semibold">{tr("حرّك هويتك", "Set your identity in motion")}</h2>
          <label className="flex flex-col gap-1.5 text-[14.5px] font-medium">{tr("اسم المشروع", "Business name")}<input className={input} maxLength={14} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="flex flex-col gap-1.5 text-[14.5px] font-medium">{tr("النشاط", "What you do")}<input className={input} maxLength={28} value={line} onChange={(e) => setLine(e.target.value)} /></label>
          <div><p className="text-[14.5px] font-medium">{tr("الرمز", "Mark")}</p><div className="mt-2 grid grid-cols-5 gap-2">{MARKS.map((k, i) => <button key={k} onClick={() => setMark(k)} aria-pressed={k === mark} aria-label={`${tr("رمز", "Mark")} ${i + 1}`} className={cx("rounded-2xl border-2 p-2.5", k === mark ? "border-black" : "border-black/10")}><Mark kind={k} a={look.a} b={look.b} /></button>)}</div></div>
          <div><p className="text-[14.5px] font-medium">{tr("الألوان", "Colours")}</p><div className="mt-2 flex gap-2">{COLOURS.map((x, k) => <button key={k} onClick={() => setPal(k)} aria-pressed={k === pal} aria-label={`${tr("لوحة", "Palette")} ${k + 1}`} className={cx("h-11 flex-1 overflow-hidden rounded-xl border-2", k === pal ? "border-black" : "border-transparent")} style={{ background: `linear-gradient(90deg,${x.a} 60%,${x.b} 60%)` }} />)}</div></div>
        </div>
      </div>
    </Page>
  );
}
