"use client";

import { useRef, useState } from "react";
import { FileText, Search } from "lucide-react";
import type { L } from "@/lib/types";
import { cx } from "@/lib/format";
import { FilePick } from "./file-pick";
import { input, Page, useTr } from "./kit";

const DOCS: { name: L; lines: L[] }[] = [
  { name: { ar: "سياسة الإجازات", en: "Leave policy" }, lines: [
    { ar: "للموظف 30 يوم إجازة سنوية مدفوعة بعد السنة الأولى.", en: "Employees get 30 days of paid annual leave after their first year." },
    { ar: "يُقدَّم طلب الإجازة قبل أسبوعين على الأقل من تاريخها.", en: "Leave requests are sent at least two weeks before the start date." },
    { ar: "الإجازة المرضية تحتاج تقريراً طبياً إذا زادت عن يومين.", en: "Sick leave longer than two days needs a medical report." },
    { ar: "يُرحّل 10 أيام فقط من الإجازة غير المستخدمة للسنة التالية.", en: "Only 10 days of unused leave carry over to the next year." } ] },
  { name: { ar: "دليل المصروفات", en: "Expenses guide" }, lines: [
    { ar: "تُرفع الفواتير خلال 30 يوماً من تاريخ الشراء.", en: "Receipts are submitted within 30 days of the purchase." },
    { ar: "أي مصروف فوق 500 ريال يحتاج موافقة المدير قبل الشراء.", en: "Any expense above SAR 500 needs the manager's approval before buying." },
    { ar: "بدل الوجبات في رحلات العمل 120 ريال لليوم.", en: "The meal allowance on work trips is SAR 120 a day." },
    { ar: "يُصرف المبلغ مع راتب الشهر التالي.", en: "The money is paid with the following month's salary." } ] },
  { name: { ar: "العمل عن بعد", en: "Remote work" }, lines: [
    { ar: "العمل من البيت متاح يومين في الأسبوع بعد انتهاء فترة التجربة.", en: "Working from home is allowed two days a week after the trial period." },
    { ar: "ساعات التواجد المشتركة من 10 صباحاً إلى 3 عصراً.", en: "Everyone is online from 10 am to 3 pm." },
    { ar: "توفر الشركة لابتوب وشاشة لكل موظف.", en: "The company provides a laptop and a screen for every employee." } ] },
];
const clean = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
const SAME: string[][] = [["اجازه", "اجازات", "عطله", "leave", "vacation", "holiday"], ["مصروف", "مصروفات", "فاتوره", "فواتير", "expense", "expenses", "receipt", "receipts"], ["مدير", "موافقه", "approval", "manager"], ["بيت", "منزل", "remote", "home"], ["اشتغل", "عمل", "work", "working"], ["مرضيه", "مريض", "sick"], ["وجبات", "وجبه", "اكل", "meal", "food"], ["لابتوب", "شاشه", "laptop", "screen"], ["ساعات", "دوام", "online", "hours"], ["ترحيل", "يرحل", "carry", "unused"], ["راتب", "يصرف", "salary", "paid"]];
const SKIP = new Set(["كم", "هل", "في", "من", "الي", "متي", "كيف", "وش", "على", "the", "a", "is", "how", "do", "i", "to", "many", "much", "of", "for", "can", "my", "when", "يوم", "days", "what", "ايش", "عن"]);
const stem = (w: string) => w.replace(/^(وال|بال|لل|ال)/, "");
function terms(q: string) {
  const base = clean(q).split(/[^\p{L}\p{N}]+/u).map(stem).filter((w) => w.length > 1 && !SKIP.has(w));
  return base.map((w) => [w, ...(SAME.find((g) => g.includes(w)) ?? [])]);
}

/** Search that reads a small library and answers with the sentence and where it came from. */
export default function DocsDemo() {
  const { tr, p } = useTr();
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const [doc, setDoc] = useState(0);
  const [docs, setDocs] = useState(DOCS);
  const [at, setAt] = useState<number | null>(null);
  const sheet = useRef<HTMLOListElement>(null);
  const go = (i: number, line: number | null) => {
    setDoc(i);
    setAt(line);
    // After the chosen file is on screen.
    setTimeout(() => { const el = line === null ? null : (sheet.current?.children[line] as HTMLElement | undefined); sheet.current?.scrollTo({ top: el ? el.offsetTop - 90 : 0, behavior: "smooth" }); }, 60);
  };
  const read = (name: string, lines: string[]) => { setDocs((d) => [...d, { name: { ar: name, en: name }, lines: lines.map((x) => ({ ar: x, en: x })) }]); go(docs.length, null); setAsked(""); setQ(""); };
  const want = terms(asked);
  const hits = want.length
    ? docs.flatMap((d, i) => d.lines.map((l, j) => { const words = clean(p(l)).split(/[^\p{L}\p{N}]+/u).map(stem); const title = clean(p(d.name)); return { i, j, l, n: want.reduce((n, g) => n + (g.some((w) => words.some((x) => x === w || (w.length > 3 && x.startsWith(w)))) ? 2 : g.some((w) => title.includes(w)) ? 0.5 : 0), 0) }; })).filter((h) => h.n >= 0.5).sort((a, b) => b.n - a.n).slice(0, 3)
    : [];
  const run = (s: string) => { setQ(s); setAsked(s); const w = terms(s); if (!w.length) return; };
  const mark = (s: string) => s.split(/(\s+)/).map((w, k) => { const c = stem(clean(w).replace(/[^\p{L}\p{N}]/gu, "")); return c && want.some((g) => g.some((x) => x === c || (x.length > 3 && c.startsWith(x)))) ? <mark key={k} className="rounded bg-[#ffe27a] px-0.5 text-black">{w}</mark> : w; });

  return (
    <Page className="bg-white">
      <div className="mx-auto max-w-5xl p-5 pb-14 @3xl:p-10">
        <h2 className="display text-[30px] font-semibold @3xl:text-[44px]">{tr("اسأل مستنداتك", "Ask your documents")}</h2>
        <p className="mt-2 max-w-lg text-[15.5px] leading-relaxed text-graphite">{tr("ثلاث ملفات لشركة خيالية، وتقدر تضيف ملفك. اسأل بطريقتك، ويطلع لك الجواب ومن أي ملف جاء.", "Three files from a made-up company, plus any you add. Ask in your own words and get the answer with its source.")}</p>
        <form onSubmit={(e) => { e.preventDefault(); run(q); }} className="relative mt-6"><Search size={19} className="absolute start-4 top-1/2 -translate-y-1/2" /><input className={cx(input, "h-14 rounded-2xl ps-12 pe-24 text-[16px]")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={tr("سؤالك", "Your question")} placeholder={tr("كم مدة الإجازة السنوية؟", "How long is annual leave?")} /><button className="absolute end-2 top-2 h-10 rounded-xl bg-ink px-5 text-[14.5px] font-medium text-white">{tr("ابحث", "Search")}</button></form>
        <div className="mt-3 flex flex-wrap gap-2">{[tr("متى أحتاج موافقة المدير؟", "When do I need manager approval?"), tr("بدل الوجبات", "Meal allowance"), tr("العمل من البيت", "Work from home")].map((x) => <button key={x} onClick={() => run(x)} className="h-10 rounded-full bg-lav px-4 text-[14px]">{x}</button>)}</div>
        <div className="mt-8 grid gap-6 @3xl:grid-cols-[1fr_1fr]">
          <div aria-live="polite" className="flex flex-col gap-3">
            {asked && !hits.length && <p className="rounded-2xl bg-mist p-5 text-[15px]">{tr("ما لقينا جواباً في هذه الملفات. جرّب كلمة ثانية.", "Nothing in these files answers that. Try another word.")}</p>}
            {hits.map((h, k) => <button key={`${h.i}-${h.j}`} onClick={() => go(h.i, h.j)} className={cx("rounded-[22px] p-5 text-start", k ? "bg-mist" : "bg-lav")}><span className="block text-[16px] font-medium leading-relaxed">{mark(p(h.l))}</span><span className="mt-2 flex items-center gap-1.5 text-[13.5px] text-violet"><FileText size={15} /> {p(docs[h.i].name)}{tr("، السطر", ", line")} {h.j + 1}</span></button>)}
            {!asked && <p className="text-[15px] text-graphite">{tr("الجواب يطلع هنا.", "Your answer appears here.")}</p>}
          </div>
          <div className="flex min-w-0 flex-col gap-3">
          <FilePick onRead={read} />
          <div className="h-fit rounded-[24px] border border-black/12 p-5">
            <div className="flex flex-wrap gap-1.5">{docs.map((d, i) => <button key={i} onClick={() => go(i, null)} aria-pressed={i === doc} className={cx("h-10 max-w-full truncate rounded-xl px-3 text-[13.5px]", i === doc ? "bg-ink text-white" : "bg-black/5")}>{p(d.name)}</button>)}</div>
            <ol ref={sheet} className="relative mt-4 max-h-[330px] list-decimal space-y-2 overflow-y-auto ps-8 text-[14.5px] leading-relaxed">{docs[doc].lines.map((l, j) => <li key={j} className={cx("break-words rounded-md px-1 py-0.5", at === j && "bg-lav")}>{asked ? mark(p(l)) : p(l)}</li>)}</ol>
          </div>
          </div>
        </div>
      </div>
    </Page>
  );
}
