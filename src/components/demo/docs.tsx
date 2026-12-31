"use client";

import { useRef, useState } from "react";
import { FileText, Search } from "lucide-react";
import { legal, type LegalSlug } from "@/lib/legal";
import type { L } from "@/lib/types";
import { cx } from "@/lib/format";
import { FilePick } from "./file-pick";
import { input, Page, useTr, Word } from "./kit";

/** Paragraphs of the real NOVIX policies, so the demo answers with what the site says today. */
const policy = (doc: LegalSlug, titles: string[]): L[] =>
  titles.flatMap((h) => {
    const i = legal[doc].en.sections.findIndex((x) => x.h === h);
    return legal[doc].ar.sections[i].p.map((ar, j) => ({ ar, en: legal[doc].en.sections[i].p[j] ?? ar }));
  });
const DOCS: { name: L; lines: L[] }[] = [
  { name: { ar: "سياسة الاسترجاع", en: "Refund policy" }, lines: policy("refund", ["Before work starts", "During discovery and design", "After development starts", "If we are late", "How to request a refund", "How and when you are refunded"]) },
  { name: { ar: "التنفيذ والتعديلات", en: "Delivery and revisions" }, lines: policy("terms", ["Delivery", "Revisions"]) },
  { name: { ar: "الضمان والملكية", en: "Warranty and ownership" }, lines: policy("terms", ["Warranty and support", "Intellectual property"]) },
];
const clean = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
const SAME: string[][] = [["استرد", "استرداد", "استرجاع", "ارجاع", "يرجع", "فلوس", "فلوسي", "refund", "refunded", "money"], ["الغاء", "الغي", "الغيت", "cancel", "cancellation"], ["ضمان", "خلل", "نصلح", "عطل", "warranty", "bug", "fix"], ["تعديل", "تعديلات", "جولات", "جوله", "revision", "revisions", "round", "rounds"], ["تاخرتوا", "تاخير", "تاخرت", "تجاوزنا", "late", "delay", "exceed"], ["ملكيه", "ملفات", "ملك", "ownership", "own", "files"], ["مرحله", "مراحل", "متابعه", "اتابع", "stage", "follow", "track"], ["بنك", "بنكي", "بطاقه", "bank", "card"]];
const SKIP = new Set(["كم", "هل", "في", "من", "الي", "متي", "كيف", "وش", "على", "the", "a", "is", "how", "do", "i", "to", "many", "much", "of", "for", "can", "my", "when", "يوم", "days", "what", "ايش", "عن", "مده", "long", "get", "did", "if", "you", "are", "وانا", "لو"]);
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
        <Word className="mb-4 text-[20px]" />
        <h2 className="display text-[30px] font-semibold @3xl:text-[44px]">{tr("اسأل مستنداتك", "Ask your documents")}</h2>
        <p className="mt-2 max-w-lg text-[15.5px] leading-relaxed text-graphite">{tr("ثلاث ملفات من سياسات نوفكس، وتقدر تضيف ملفك. اسأل بطريقتك، ويطلع لك الجواب ومن أي ملف جاء.", "Three files from NOVIX policies, plus any you add. Ask in your own words and get the answer with its source.")}</p>
        <form onSubmit={(e) => { e.preventDefault(); run(q); }} className="relative mt-6"><Search size={19} className="absolute start-4 top-1/2 -translate-y-1/2" /><input className={cx(input, "h-14 rounded-2xl ps-12 pe-24 text-[16px]")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={tr("سؤالك", "Your question")} placeholder={tr("متى أسترد المبلغ؟", "When do I get a refund?")} /><button className="absolute end-2 top-2 h-10 rounded-xl bg-ink px-5 text-[14.5px] font-medium text-white">{tr("ابحث", "Search")}</button></form>
        <div className="mt-3 flex flex-wrap gap-2">{[tr("كم مدة الضمان؟", "How long is the warranty?"), tr("كيف أطلب الإلغاء؟", "How do I cancel?"), tr("جولات التعديل", "Revision rounds")].map((x) => <button key={x} onClick={() => run(x)} className="h-10 rounded-full bg-lav px-4 text-[14px]">{x}</button>)}</div>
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
