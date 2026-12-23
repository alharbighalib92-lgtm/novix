"use client";

import { useState } from "react";
import { Bell, Check, Heart } from "lucide-react";
import { cx } from "@/lib/format";
import { GoodArt, Page, useGoods, useToast, useTr, Word } from "./kit";

const COLORS = ["#6b2cf5", "#121017", "#0f62fe", "#0c7a5b", "#c2322d", "#8a4b00"];

/** The NOVIX design system in small: move a control and every component follows. */
export default function SystemDemo() {
  const { tr, p, m } = useTr();
  const goods = useGoods();
  const item = goods.find((x) => x.slug === "brand-identity") ?? goods[0];
  const [color, setColor] = useState(COLORS[0]);
  const [r, setR] = useState(16);
  const [size, setSize] = useState(16);
  const [gap, setGap] = useState(16);
  const [dark, setDark] = useState(false);
  const [on, setOn] = useState(true);
  const [like, setLike] = useState(false);
  const [toast, node] = useToast();
  const css = `--color-main: ${color};\n--radius: ${r}px;\n--text: ${size}px;\n--space: ${gap}px;`;
  const surface = dark ? "#1b1d22" : "#fff";
  const copy = async () => { try { await navigator.clipboard.writeText(css); toast(tr("انتسخت المتغيرات", "Copied")); } catch { toast(tr("المتصفح منع النسخ", "Your browser blocked copying")); } };
  const slide = (name: string, v: number, set: (n: number) => void, min: number, max: number) => (
    <label className="flex flex-col gap-1.5 text-[14.5px] font-medium"><span className="flex justify-between">{name}<span className="num font-normal text-black/65">{v}</span></span><input type="range" min={min} max={max} value={v} onChange={(e) => set(+e.target.value)} className="h-8 w-full" style={{ accentColor: color }} /></label>
  );
  return (
    <Page className="bg-white" overlay={node}>
      <div className="sticky top-0 z-10 flex h-[92px] items-center justify-center @3xl:hidden" style={{ gap, fontSize: size, background: dark ? "#0e0f12" : `color-mix(in srgb, ${color} 13%, white)`, color: dark ? "#fff" : "#16171b" }} aria-hidden="true"><span className="flex h-[2.9em] items-center px-[1.4em] font-semibold text-white" style={{ background: color, borderRadius: r }}>{tr("أضف للسلة", "Add to cart")}</span><span className="flex h-[2.9em] items-center px-[1em]" style={{ background: surface, borderRadius: r }}>{tr("جديد", "New")}</span></div>
      <div className="grid min-h-full @3xl:grid-cols-[320px_1fr]">
        <aside className="flex flex-col gap-5 p-6">
          <Word className="text-[20px]" />
          <h2 className="display text-[26px] font-semibold">{tr("نظام التصميم", "Design system")}</h2>
          <div><p className="text-[14.5px] font-medium">{tr("اللون الأساسي", "Main colour")}</p><div className="mt-2 flex gap-2">{COLORS.map((c) => <button key={c} onClick={() => setColor(c)} aria-pressed={c === color} aria-label={c} className="flex h-10 w-10 items-center justify-center rounded-full text-white" style={{ background: c }}>{c === color && <Check size={17} strokeWidth={3} />}</button>)}</div></div>
          {slide(tr("استدارة الحواف", "Corner radius"), r, setR, 0, 32)}
          {slide(tr("حجم الخط", "Text size"), size, setSize, 14, 20)}
          {slide(tr("المسافات", "Spacing"), gap, setGap, 8, 28)}
          <label className="flex h-11 items-center justify-between text-[14.5px] font-medium">{tr("الوضع الليلي", "Dark mode")}<input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} className="h-5 w-5" style={{ accentColor: color }} /></label>
          <div><pre dir="ltr" className="overflow-x-auto rounded-2xl bg-black/5 p-4 text-[13px] leading-relaxed">{css}</pre><button onClick={copy} className="mt-2 h-11 text-[14.5px] font-medium underline underline-offset-4">{tr("انسخ المتغيرات", "Copy variables")}</button></div>
        </aside>
        <div className="flex items-center justify-center p-6 transition-colors @3xl:p-12" style={{ background: dark ? "#0e0f12" : `color-mix(in srgb, ${color} 13%, white)`, color: dark ? "#fff" : "#16171b", fontSize: size }}>
          <div className="grid w-full max-w-2xl @3xl:grid-cols-2" style={{ gap }}>
            <article className="overflow-hidden" style={{ background: surface, borderRadius: r }}><div className="relative aspect-[5/4] w-full overflow-hidden"><GoodArt good={item} sizes="500px" /></div><div className="flex flex-col" style={{ padding: gap, gap: gap / 2 }}><h3 className="font-semibold" style={{ fontSize: size * 1.25 }}>{p(item.name)}</h3><p className="num">{tr("من", "From")} {m(item.price)}</p><div className="flex" style={{ gap: gap / 2 }}><button onClick={() => toast(tr("الزر شغّال", "The button works"))} className="h-[2.9em] flex-1 font-semibold text-white" style={{ background: color, borderRadius: r }}>{tr("أضف للسلة", "Add to cart")}</button><button onClick={() => setLike(!like)} aria-pressed={like} aria-label={tr("مفضلة", "Favourite")} className="flex h-[2.9em] w-[2.9em] items-center justify-center border border-current/25" style={{ borderRadius: r }}><Heart size={19} fill={like ? "currentColor" : "none"} /></button></div></div></article>
            <div className="flex flex-col" style={{ gap }}>
              <div className="flex items-center" style={{ background: surface, borderRadius: r, padding: gap, gap: gap / 1.5 }}><Bell size={22} className="shrink-0" /><p className="leading-snug">{tr("مشروعك وصل مرحلة التصميم", "Your project is in design")}</p></div>
              <div className="flex flex-col" style={{ background: surface, borderRadius: r, padding: gap, gap: gap / 1.5 }}><label className="flex flex-col gap-1.5 font-medium">{tr("بريدك", "Email")}<input dir="ltr" placeholder="name@mail.com" className="h-[2.9em] w-full border border-current/30 bg-transparent px-[.9em] font-normal placeholder:text-current placeholder:opacity-60" style={{ borderRadius: r }} /></label><button role="switch" aria-checked={on} onClick={() => setOn(!on)} className="flex items-center justify-between py-1 text-start">{tr("استقبال العروض", "Send me offers")}<span className={cx("flex h-7 w-12 items-center rounded-full p-1", on ? "justify-end" : "justify-start")} style={{ background: on ? color : "#8b8d94" }}><span className="h-5 w-5 rounded-full bg-white" /></span></button></div>
              <div className="flex flex-wrap" style={{ gap: gap / 2 }}>{[tr("الكل", "All"), tr("جديد", "New"), tr("عروض", "Offers")].map((x, i) => <span key={x} className="px-[1em] py-[.45em]" style={{ borderRadius: r, background: i ? surface : color, color: i ? undefined : "#fff" }}>{x}</span>)}</div>
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}
