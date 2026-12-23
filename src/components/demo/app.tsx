"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, ChartPie, Delete, House, Megaphone, Moon, PenTool, Plus, Server, Sun, X } from "lucide-react";
import type { L } from "@/lib/types";
import { cx } from "@/lib/format";
import { CountUp } from "./count";
import { useTr, Word } from "./kit";

const CATS: { id: string; icon: typeof Server; name: L; color: string }[] = [
  { id: "design", icon: PenTool, name: { ar: "تصميم", en: "Design" }, color: "#a98bff" },
  { id: "host", icon: Server, name: { ar: "استضافة", en: "Hosting" }, color: "#3bb8a5" },
  { id: "ads", icon: Megaphone, name: { ar: "إعلانات", en: "Ads" }, color: "#ff8a3d" },
  { id: "photo", icon: Camera, name: { ar: "تصوير", en: "Photos" }, color: "#ef5b8c" },
];
const START = [{ id: 4, cat: "design", sum: 186 }, { id: 3, cat: "host", sum: 24 }, { id: 2, cat: "ads", sum: 45 }, { id: 1, cat: "photo", sum: 60 }];
const BUDGET = 1000;

/** The NOVIX app, a project budget designed as a clickable prototype: three screens, a keypad and a dark theme. */
export default function AppDemo() {
  const { tr, p, m } = useTr();
  const [dark, setDark] = useState(false);
  const [tab, setTab] = useState<"home" | "stats">("home");
  const [items, setItems] = useState(START);
  const [adding, setAdding] = useState(false);
  const [sum, setSum] = useState("");
  const [cat, setCat] = useState("ads");
  const total = items.reduce((n, x) => n + x.sum, 0);
  const by = CATS.map((c) => ({ ...c, sum: items.filter((x) => x.cat === c.id).reduce((n, x) => n + x.sum, 0) })).sort((a, b) => b.sum - a.sum);
  const press = (k: string) => setSum((s) => (k === "x" ? s.slice(0, -1) : (s + k).replace(/^0+/, "").slice(0, 4)));
  const save = () => { if (!+sum) return; setItems((x) => [{ id: (x[0]?.id ?? 0) + 1, cat, sum: +sum }, ...x]); setSum(""); setAdding(false); setTab("home"); };
  const bg = dark ? "#15171c" : "#ffffff";
  const card = dark ? "#23262e" : "#f1f3f6";
  const arcs = by.map((c, i) => ({ ...c, from: by.slice(0, i).reduce((n, x) => n + x.sum, 0) / (total || 1) }));

  return (
    <div className="flex h-full items-center justify-center bg-lav-2 @3xl:gap-20">
      <div className="hidden max-w-xs @3xl:block"><Word className="text-[26px]" /><h2 className="display mt-6 text-[42px] font-semibold">{tr("ميزانية مشروعك", "Your project budget")}</h2><p className="mt-4 text-[17px] leading-relaxed">{tr("نموذج تطبيق كامل بالنقر. أضف مصروفاً، شوف التوزيع، وبدّل للوضع الليلي.", "A full clickable app prototype. Add an expense, see where it goes and switch to dark mode.")}</p></div>
      <div className="relative flex h-full w-full flex-col overflow-hidden transition-colors duration-500 @3xl:h-[690px] @3xl:w-[336px] @3xl:rounded-[44px] @3xl:shadow-2xl" style={{ background: bg, color: dark ? "#fff" : "#15171c" }}>
        <header className="flex items-center justify-between px-6 pb-2 pt-7"><div><Word ink={dark ? "#fff" : undefined} x={dark ? "#8f5cff" : undefined} className="text-[14px]" /><h3 className="mt-1.5 text-[21px] font-semibold">{tab === "home" ? tr("هذا الشهر", "This month") : tr("وين راحت؟", "Where it went")}</h3></div><button onClick={() => setDark(!dark)} aria-label={dark ? tr("وضع نهاري", "Light mode") : tr("وضع ليلي", "Dark mode")} className="flex h-11 w-11 items-center justify-center rounded-full" style={{ background: card }}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button></header>
        <div className="flex-1 overflow-y-auto px-6 pb-28">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={tab} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
              {tab === "home" ? (
                <>
                  <p className="display num mt-3 text-[48px] font-semibold leading-none"><CountUp value={total} format={m} /></p>
                  <div className="mt-5 h-3 overflow-hidden rounded-full" style={{ background: card }}><motion.span className="block h-full rounded-full" initial={false} animate={{ width: `${Math.min(100, (total / BUDGET) * 100)}%`, backgroundColor: total > BUDGET ? "#ff5a4f" : "#6b2cf5" }} /></div>
                  <p className="mt-2 text-[14px] opacity-80">{total > BUDGET ? tr(`تجاوزت الميزانية بـ ${m(total - BUDGET)}`, `${m(total - BUDGET)} over budget`) : tr(`باقي ${m(BUDGET - total)} من ميزانيتك`, `${m(BUDGET - total)} left in your budget`)}</p>
                  <ul className="mt-6 flex flex-col gap-2.5">
                    <AnimatePresence initial={false}>
                      {items.map((x) => { const c = CATS.find((y) => y.id === x.cat)!; return <motion.li layout key={x.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, x: 60 }} className="flex items-center gap-3 rounded-[20px] p-3" style={{ background: card }}><span className="flex h-11 w-11 items-center justify-center rounded-2xl text-black" style={{ background: c.color }}><c.icon size={20} /></span><span className="flex-1 text-[15px] font-medium">{p(c.name)}</span><span className="num text-[15px] font-semibold">{m(x.sum)}</span><button onClick={() => setItems((y) => y.filter((z) => z.id !== x.id))} aria-label={`${tr("احذف", "Delete")} ${p(c.name)}`} className="flex h-9 w-7 items-center justify-center opacity-70"><X size={15} /></button></motion.li>; })}
                    </AnimatePresence>
                  </ul>
                </>
              ) : (
                <>
                  <div className="relative mx-auto mt-4 h-[220px] w-[220px]"><svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">{arcs.map((c) => <motion.circle key={c.id} cx="50" cy="50" r="40" fill="none" stroke={c.color} strokeWidth="15" pathLength={1} initial={{ strokeDasharray: "0 1" }} animate={{ strokeDasharray: `${Math.max(0, c.sum / (total || 1) - 0.012)} 1` }} strokeDashoffset={-c.from} transition={{ duration: 0.7 }} />)}</svg><span className="display num absolute inset-0 flex items-center justify-center text-[24px] font-semibold">{m(total)}</span></div>
                  <ul className="mt-6 flex flex-col gap-4">{by.map((c) => <li key={c.id} className="flex items-center gap-3 text-[15px]"><span className="h-3.5 w-3.5 rounded-full" style={{ background: c.color }} /><span className="flex-1">{p(c.name)}</span><span className="num opacity-75">{total ? Math.round((c.sum / total) * 100) : 0}%</span><span className="num w-20 text-end font-semibold">{m(c.sum)}</span></li>)}</ul>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <nav className="absolute inset-x-5 bottom-5 flex items-center justify-around rounded-full p-2 shadow-lg" style={{ background: dark ? "#2d313b" : "#15171c", color: "#fff" }}>
          <button onClick={() => setTab("home")} aria-label={tr("الرئيسية", "Home")} aria-pressed={tab === "home"} className={cx("flex h-12 w-14 items-center justify-center rounded-full", tab === "home" && "bg-white/18")}><House size={20} /></button>
          <button onClick={() => setAdding(true)} aria-label={tr("أضف مصروف", "Add expense")} className="flex h-14 w-14 items-center justify-center rounded-full bg-violet text-white transition-transform active:scale-90"><Plus size={24} strokeWidth={2.4} /></button>
          <button onClick={() => setTab("stats")} aria-label={tr("الإحصائيات", "Stats")} aria-pressed={tab === "stats"} className={cx("flex h-12 w-14 items-center justify-center rounded-full", tab === "stats" && "bg-white/18")}><ChartPie size={20} /></button>
        </nav>
        <AnimatePresence>
          {adding && (
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 34 }} role="dialog" aria-label={tr("مصروف جديد", "New expense")} className="absolute inset-0 z-10 flex flex-col p-6" style={{ background: bg }}>
              <div className="flex items-center justify-between"><h3 className="text-[20px] font-semibold">{tr("مصروف جديد", "New expense")}</h3><button onClick={() => setAdding(false)} aria-label={tr("إغلاق", "Close")} className="flex h-11 w-11 items-center justify-center rounded-full" style={{ background: card }}><X size={18} /></button></div>
              <p className="display num flex flex-1 items-center justify-center text-[60px] font-semibold">{sum || "0"}</p>
              <div className="grid grid-cols-4 gap-2">{CATS.map((c) => <button key={c.id} aria-pressed={cat === c.id} onClick={() => setCat(c.id)} className="flex flex-col items-center gap-1.5 rounded-2xl py-3 text-[12.5px] font-medium" style={{ background: cat === c.id ? c.color : card, color: cat === c.id ? "#000" : undefined }}><c.icon size={19} />{p(c.name)}</button>)}</div>
              <div className="mt-4 grid grid-cols-3 gap-2" dir="ltr">{["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "x"].map((k, i) => (k ? <button key={i} onClick={() => press(k)} aria-label={k === "x" ? tr("امسح", "Erase") : k} className="num flex h-13 items-center justify-center rounded-2xl text-[21px] font-medium active:scale-95" style={{ background: card }}>{k === "x" ? <Delete size={20} /> : k}</button> : <span key={i} />))}</div>
              <button onClick={save} disabled={!+sum} className="mt-4 h-14 rounded-2xl bg-violet text-[16px] font-semibold text-white disabled:opacity-40">{tr("احفظ", "Save")}</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
