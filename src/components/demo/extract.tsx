"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Copy, Download, FileText } from "lucide-react";
import type { L } from "@/lib/types";
import { cx } from "@/lib/format";
import { FilePick } from "./file-pick";
import { Page, useToast, useTr } from "./kit";
import { docType, KIND, pull } from "./pull";

const SAMPLES: { name: L; lines: Record<"ar" | "en", string[]> }[] = [
  { name: { ar: "فاتورة", en: "Invoice" }, lines: {
    ar: ["فاتورة ضريبية", "رقم الفاتورة: INV-3108", "تاريخ الإصدار: 12/11/2026", "تاريخ الاستحقاق: 27/11/2026", "المورد: مؤسسة ورق وحبر", "الرقم الضريبي: 300123456700003", "العميل: متجر رفّ", "علب كرتون مطبوعة، 400 حبة: 1,200 ر.س", "أكياس ورقية، 250 حبة: 450 ر.س", "المجموع قبل الضريبة: 1,650 ر.س", "ضريبة القيمة المضافة 15%: 247.50 ر.س", "الإجمالي المستحق: 1,897.50 ر.س", "للاستفسار: 0500000000 أو accounts@example.com"],
    en: ["Tax invoice", "Invoice number: INV-3108", "Issue date: 12/11/2026", "Due date: 27/11/2026", "Supplier: Paper and Ink Co", "VAT number: 300123456700003", "Customer: Raff store", "Printed boxes, 400 pieces: SAR 1,200", "Paper bags, 250 pieces: SAR 450", "Subtotal: SAR 1,650", "VAT 15%: SAR 247.50", "Total due: SAR 1,897.50", "Questions: 0500000000 or accounts@example.com"] } },
  { name: { ar: "عقد", en: "Contract" }, lines: {
    ar: ["عقد تقديم خدمات تصوير", "رقم العقد: C-2026-41", "الطرف الأول: استوديو ضوء", "الطرف الثاني: مقهى مزاج", "يبدأ العقد في 1 ديسمبر 2026 وينتهي في 30 نوفمبر 2027.", "مدة الإشعار: 30 يوماً قبل الإنهاء", "قيمة الجلسة الواحدة 850 ريال، وتُدفع خلال 10 أيام من التسليم.", "الدفعة المقدمة: 2,000 ريال", "عدد الجلسات: 12 جلسة في السنة", "إجمالي قيمة العقد: 10,200 ريال", "للتواصل: hello@example.com"],
    en: ["Photography services contract", "Contract number: C-2026-41", "First party: Daw Studio", "Second party: Mazaj Cafe", "The contract starts on 1 December 2026 and ends on 30 November 2027.", "Notice period: 30 days before ending", "Each session costs SAR 850, paid within 10 days of delivery.", "Advance payment: SAR 2,000", "Number of sessions: 12 a year", "Total contract value: SAR 10,200", "Contact: hello@example.com"] } },
];

/** Upload a document and get its details in a table, each one tied to its line. */
export default function ExtractDemo() {
  const { tr, p, locale } = useTr();
  const [mine, setMine] = useState<{ name: string; lines: string[] } | null>(null);
  const [pick, setPick] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  const [toast, toastNode] = useToast();
  const sheet = useRef<HTMLOListElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const lines = mine?.lines ?? SAMPLES[pick].lines[locale];
  const name = mine?.name ?? p(SAMPLES[pick].name);
  const found = pull(lines);
  const marked = new Set(found.map((f) => f.line));
  useEffect(() => {
    if (at === null || !sheet.current) return;
    const el = sheet.current.children[at] as HTMLElement | undefined;
    if (el) sheet.current.scrollTo({ top: el.offsetTop - sheet.current.clientHeight / 2, behavior: "smooth" });
  }, [at]);
  const open = (n: string, l: string[]) => {
    setMine({ name: n, lines: l });
    setAt(null);
    setTimeout(() => table.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 80);
  };
  const label = (f: (typeof found)[number]) => f.label || p(KIND[f.kind]);
  const csv = () => {
    const cell = (s: string) => `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
    const body = [[tr("المعلومة", "Detail"), tr("القيمة", "Value"), tr("السطر", "Line")], ...found.map((f) => [label(f), f.value, String(f.line + 1)])].map((r) => r.map(cell).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + body], { type: "text/csv;charset=utf-8" }));
    a.download = "details.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(tr("نزل الجدول، وتفتحه في Excel", "Table saved. Open it in Excel"));
  };
  const copy = () => navigator.clipboard?.writeText(found.map((f) => `${label(f)}: ${f.value}`).join("\n")).then(() => toast(tr("انسخت المعلومات", "Details copied")), () => toast(tr("ما قدر المتصفح ينسخ", "Your browser blocked copying")));

  return (
    <Page className="bg-white" overlay={toastNode}>
      <div className="mx-auto max-w-6xl p-5 pb-14 @3xl:p-9">
        <h2 className="display text-[29px] font-semibold @3xl:text-[42px]">{tr("من مستند إلى جدول", "From document to table")}</h2>
        <div className="mt-5 grid gap-3 @3xl:grid-cols-[1.4fr_1fr] @3xl:items-center">
          <FilePick onRead={open} />
          <div><p className="text-[14px] text-black/65">{tr("ما عندك ملف؟ جرّب واحداً من عندنا", "No file at hand? Try one of ours")}</p><div className="mt-2 flex gap-2">{SAMPLES.map((s, i) => <button key={i} onClick={() => { setMine(null); setPick(i); setAt(null); }} aria-pressed={!mine && pick === i} className={cx("h-11 rounded-full px-5 text-[14.5px] font-medium", !mine && pick === i ? "bg-ink text-white" : "bg-black/6")}>{p(s.name)}</button>)}</div></div>
        </div>
        <div ref={table} className="mt-7 grid gap-5 @3xl:grid-cols-2">
          <section aria-label={tr("المعلومات", "Details")}>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="flex-1 text-[18px] font-semibold">{p(docType(lines))}{tr("، ", ", ")}<span className="num">{found.length}</span> {tr("معلومة", "details")}</h3>
              <button onClick={copy} disabled={!found.length} className="flex h-10 items-center gap-1.5 rounded-full bg-black/6 px-4 text-[13.5px] font-medium disabled:opacity-40"><Copy size={15} /> {tr("نسخ", "Copy")}</button>
              <button onClick={csv} disabled={!found.length} className="flex h-10 items-center gap-1.5 rounded-full bg-violet px-4 text-[13.5px] font-medium text-white disabled:opacity-40"><Download size={15} /> Excel</button>
            </div>
            {found.length ? (
              <ul className="mt-3 divide-y divide-black/10 border-y border-black/10" aria-live="polite">
                {found.map((f, i) => (
                  <motion.li key={`${name}-${i}`} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 12) * 0.045 }}>
                    <button onClick={() => setAt(f.line)} aria-pressed={at === f.line} className={cx("grid w-full grid-cols-[38%_1fr] items-baseline gap-3 px-2 py-3 text-start", at === f.line ? "bg-[#ffe27a]" : "hover:bg-black/4")}>
                      <span className="break-words text-[13.5px] text-black/65">{label(f)}</span>
                      <span className={cx("num break-words font-medium", f.kind === "total" ? "text-[21px]" : "text-[15.5px]")}><bdi>{f.value}</bdi></span>
                    </button>
                  </motion.li>
                ))}
              </ul>
            ) : <p className="mt-3 rounded-2xl bg-mist p-5 text-[15px] leading-relaxed">{tr("قرأت الملف، بس ما فيه مبالغ أو تواريخ أو أرقام تواصل. جرّب فاتورة أو عقداً.", "The file was read, but it has no amounts, dates or contact details. Try an invoice or a contract.")}</p>}
          </section>
          <section aria-label={tr("المستند", "Document")} className="flex min-w-0 flex-col rounded-[24px] bg-mist p-4 @3xl:p-5">
            <p className="flex items-center gap-2 text-[14px] font-medium"><FileText size={16} className="shrink-0" /> <bdi className="truncate">{name}</bdi></p>
            <ol ref={sheet} className="relative mt-3 max-h-[440px] overflow-y-auto rounded-2xl bg-white p-4 text-[14.5px] leading-relaxed shadow-sm">
              {lines.map((l, i) => <li key={i} dir="auto" className={cx("rounded-md px-2 py-1 break-words transition-colors", at === i ? "bg-[#ffe27a]" : marked.has(i) && "bg-lav")}>{l}</li>)}
            </ol>
            <p className="mt-3 text-[13px] leading-relaxed text-black/65">{tr("النموذج يقرأ النص المكتوب ويستخرج منه بقواعد ثابتة. في مشروعك نستخدم ذكاء اصطناعي يفهم الصياغات المختلفة والمستندات المصوّرة.", "This model reads typed text and uses fixed rules. In your project, AI handles different wording and scanned pages too.")}</p>
          </section>
        </div>
      </div>
    </Page>
  );
}
