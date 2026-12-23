"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Copy, Download, FileText } from "lucide-react";
import type { L } from "@/lib/types";
import { cx } from "@/lib/format";
import { FilePick } from "./file-pick";
import { Page, useGoods, useToast, useTr, Word, type Good } from "./kit";
import { docType, KIND, pull } from "./pull";

type Sample = { name: L; lines: Record<"ar" | "en", string[]> };
/** A NOVIX invoice and contract for a made-up customer, at today's prices. */
function samples(goods: Good[]): Sample[] {
  const price = (slug: string) => goods.find((x) => x.slug === slug)?.price ?? 0;
  const n = (x: number) => x.toLocaleString("en-US");
  const brand = price("brand-identity"), ux = price("ui-ux-design"), care = price("website-maintenance");
  return [
    { name: { ar: "فاتورة", en: "Invoice" }, lines: {
      ar: ["فاتورة نوفكس", "رقم الفاتورة: NVX-260145", "تاريخ الإصدار: 12/11/2026", "تاريخ الاستحقاق: 19/11/2026", "المورد: نوفكس للحلول الرقمية", "وثيقة العمل الحر: FL-295192479", "العميل: شركة تجريبية", `تصميم الهوية البصرية: ${n(brand)} ر.س`, `تصميم واجهات المستخدم: ${n(ux)} ر.س`, `الإجمالي المستحق: ${n(brand + ux)} ر.س`, "للاستفسار: 0535119090 أو novix.ksa@gmail.com"],
      en: ["NOVIX invoice", "Invoice number: NVX-260145", "Issue date: 12/11/2026", "Due date: 19/11/2026", "Supplier: NOVIX Digital Solutions", "Freelance document: FL-295192479", "Customer: Example Company", `Brand identity design: SAR ${n(brand)}`, `UI/UX design: SAR ${n(ux)}`, `Total due: SAR ${n(brand + ux)}`, "Questions: 0535119090 or novix.ksa@gmail.com"] } },
    { name: { ar: "عقد", en: "Contract" }, lines: {
      ar: ["عقد صيانة موقع، نموذج للتجربة", "رقم العقد: NVX-C-41", "الطرف الأول: نوفكس للحلول الرقمية", "الطرف الثاني: شركة تجريبية", "يبدأ العقد في 1 ديسمبر 2026 وينتهي في 30 نوفمبر 2027.", "مدة الإشعار: 30 يوماً قبل الإنهاء", `الاشتراك الشهري: ${n(care)} ريال`, "عدد الأشهر: 12 شهراً", `إجمالي قيمة العقد: ${n(care * 12)} ريال`, "للتواصل: novix.ksa@gmail.com"],
      en: ["Website maintenance contract, a sample", "Contract number: NVX-C-41", "First party: NOVIX Digital Solutions", "Second party: Example Company", "The contract starts on 1 December 2026 and ends on 30 November 2027.", "Notice period: 30 days before ending", `Monthly plan: SAR ${n(care)}`, "Number of months: 12 months", `Total contract value: SAR ${n(care * 12)}`, "Contact: novix.ksa@gmail.com"] } },
  ];
}

/** Upload a document and get its details in a table, each one tied to its line. */
export default function ExtractDemo() {
  const { tr, p, locale } = useTr();
  const SAMPLES = samples(useGoods());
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
        <Word className="mb-4 text-[20px]" />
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
                    <button onClick={() => setAt(f.line)} aria-pressed={at === f.line} className={cx("grid w-full grid-cols-[38%_1fr] items-baseline gap-3 px-2 py-3 text-start", at === f.line ? "bg-[#d6c7ff]" : "hover:bg-black/4")}>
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
              {lines.map((l, i) => <li key={i} dir="auto" className={cx("rounded-md px-2 py-1 break-words transition-colors", at === i ? "bg-[#d6c7ff]" : marked.has(i) && "bg-lav")}>{l}</li>)}
            </ol>
            <p className="mt-3 text-[13px] leading-relaxed text-black/65">{tr("النموذج يقرأ النص المكتوب ويستخرج منه بقواعد ثابتة. في مشروعك نستخدم ذكاء اصطناعي يفهم الصياغات المختلفة والمستندات المصوّرة.", "This model reads typed text and uses fixed rules. In your project, AI handles different wording and scanned pages too.")}</p>
          </section>
        </div>
      </div>
    </Page>
  );
}
