"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, FileSpreadsheet, FileText, Inbox, LoaderCircle, Mail, MessageCircle, Play, ShieldCheck, Tag, UserPlus, X } from "lucide-react";
import type { L } from "@/lib/types";
import { cx } from "@/lib/format";
import { input, Page, useTr, Word } from "./kit";

type Vars = Record<string, string>;
interface Step { id: string; icon: typeof Mail; name: L; out: (v: Vars) => L; ask?: (v: Vars) => boolean; fixed?: boolean }
interface Scenario { title: L; fields: { id: string; name: L; start: L; num?: boolean }[]; steps: Step[]; mins: number }
const l = (ar: string, en: string): L => ({ ar, en });
const mood = (s: string) => (/(مستعجل|ضروري|اليوم|عاجل|urgent|today|asap)/i.test(s) ? l("مستعجل", "Urgent") : l("عادي", "Normal"));

export const SCENARIOS: Record<"order" | "lead" | "bill", Scenario> = {
  order: { title: l("طلب جديد من متجر نوفكس", "A new NOVIX store order"), mins: 12, fields: [{ id: "who", name: l("اسم العميل", "Customer"), start: l("نورة", "Noura") }, { id: "sum", name: l("قيمة الطلب (ريال)", "Order value (SAR)"), start: l("640", "640"), num: true }], steps: [
    { id: "in", icon: Inbox, name: l("وصول الطلب", "Order arrives"), fixed: true, out: (v) => l(`طلب من ${v.who} بقيمة ${v.sum} ريال`, `Order from ${v.who} for SAR ${v.sum}`) },
    { id: "bill", icon: FileText, name: l("إصدار الفاتورة", "Make the invoice"), out: (v) => l(`فاتورة NVX-2041، منها ضريبة ${(+v.sum - +v.sum / 1.15).toFixed(2)} ريال`, `Invoice NVX-2041, including SAR ${(+v.sum - +v.sum / 1.15).toFixed(2)} VAT`) },
    { id: "wa", icon: MessageCircle, name: l("رسالة واتساب للعميل", "WhatsApp the customer"), out: (v) => l(`«هلا ${v.who}، معك نوفكس. استلمنا طلبك ونبدأ فيه الحين»`, `“Hi ${v.who}, it's NOVIX. We've got your order and we're starting on it now”`) },
    { id: "sheet", icon: FileSpreadsheet, name: l("تسجيل في جدول مبيعات نوفكس", "Add to the NOVIX sales sheet"), out: (v) => l(`صف جديد: ${v.who}، ${v.sum}، مدفوع`, `New row: ${v.who}, ${v.sum}, paid`) } ] },
  lead: { title: l("عميل مهتم من موقع نوفكس", "A new enquiry from the NOVIX site"), mins: 18, fields: [{ id: "who", name: l("اسم العميل", "Name"), start: l("خالد", "Khaled") }, { id: "msg", name: l("رسالته", "Message"), start: l("أبي عرض سعر لموقع شركتي، مستعجل", "I need a quote for my company site today") }], steps: [
    { id: "in", icon: Inbox, name: l("استقبال الرسالة", "Message arrives"), fixed: true, out: (v) => l(`${v.who}: ${v.msg}`, `${v.who}: ${v.msg}`) },
    { id: "tag", icon: Tag, name: l("تصنيف الرسالة", "Sort the message"), out: (v) => l(`الأولوية: ${mood(v.msg).ar}`, `Priority: ${mood(v.msg).en}`) },
    { id: "crm", icon: UserPlus, name: l("إضافته لقائمة عملاء نوفكس", "Add to the NOVIX customer list"), out: (v) => l(`بطاقة جديدة باسم ${v.who}`, `New card for ${v.who}`) },
    { id: "mail", icon: Mail, name: l("رد فوري بالبريد", "Reply by email"), out: (v) => (mood(v.msg).en === "Urgent" ? l(`«هلا ${v.who}، وصل طلبك نوفكس ونكلمك خلال ساعة»`, `“Hi ${v.who}, NOVIX has your request. We'll call you within the hour”`) : l(`«هلا ${v.who}، وصلت رسالتك نوفكس ونرد عليك اليوم»`, `“Hi ${v.who}, thanks for writing to NOVIX. We'll reply today”`)) } ] },
  bill: { title: l("فاتورة مورد لنوفكس", "A bill to NOVIX"), mins: 25, fields: [{ id: "who", name: l("المورد", "Supplier"), start: l("مزود الاستضافة", "The hosting provider") }, { id: "sum", name: l("المبلغ (ريال)", "Amount (SAR)"), start: l("1800", "1800"), num: true }], steps: [
    { id: "in", icon: FileText, name: l("قراءة الفاتورة", "Read the bill"), fixed: true, out: (v) => l(`المورد ${v.who}، المبلغ ${v.sum} ريال`, `${v.who}, SAR ${v.sum}`) },
    { id: "ok", icon: ShieldCheck, name: l("موافقة المدير فوق 1,000 ريال", "Manager approval above SAR 1,000"), ask: (v) => +v.sum > 1000, out: (v) => (+v.sum > 1000 ? l("تمت الموافقة", "Approved") : l("المبلغ أقل من الحد، ما يحتاج موافقة", "Under the limit, no approval needed")) },
    { id: "sheet", icon: FileSpreadsheet, name: l("تسجيل في حسابات نوفكس", "Record in the NOVIX accounts"), out: (v) => l(`مصروف جديد: ${v.sum} ريال`, `New expense: SAR ${v.sum}`) },
    { id: "mail", icon: Mail, name: l("إشعار المورد", "Tell the supplier"), out: (v) => l(`«فاتورتكم معتمدة من نوفكس، والتحويل خلال 3 أيام» إلى ${v.who}`, `“NOVIX has approved your bill. Payment within 3 days” to ${v.who}`) } ] },
};
type State = "wait" | "run" | "ask" | "done" | "off" | "stop";

/** An automation you can fill in, switch parts of, run and approve. */
export default function FlowDemo({ scenario = "order" }: { scenario?: keyof typeof SCENARIOS }) {
  const { tr, p } = useTr();
  const s = SCENARIOS[scenario];
  const [vars, setVars] = useState<Vars>(() => Object.fromEntries(s.fields.map((f) => [f.id, p(f.start)])));
  const [off, setOff] = useState<string[]>([]);
  const [st, setSt] = useState<State[]>(s.steps.map(() => "wait"));
  const [runs, setRuns] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const running = st.some((x) => x === "run" || x === "ask");
  const ok = s.fields.every((f) => (f.num ? +vars[f.id] > 0 : vars[f.id].trim()));
  const put = (i: number, v: State) => setSt((x) => x.map((y, j) => (j === i ? v : y)));

  const step = (i: number) => {
    if (i >= s.steps.length) return setRuns((r) => r + 1);
    const x = s.steps[i];
    if (off.includes(x.id)) { put(i, "off"); return step(i + 1); }
    put(i, "run");
    timer.current = setTimeout(() => {
      if (x.ask?.(vars)) return put(i, "ask");
      put(i, "done");
      step(i + 1);
    }, 900);
  };
  const run = () => { if (!ok || running) return; setSt(s.steps.map(() => "wait")); step(0); if (box.current && box.current.clientWidth < 768) box.current.scrollTo({ top: (list.current?.offsetTop ?? 0) - 24, behavior: "smooth" }); };
  const decide = (i: number, yes: boolean) => { put(i, yes ? "done" : "stop"); if (yes) step(i + 1); };

  return (
    <Page className="bg-[#121017] text-white" scrollRef={box}>
      <div className="mx-auto grid max-w-5xl gap-8 p-5 pb-14 @3xl:min-h-full @3xl:grid-cols-[360px_1fr] @3xl:content-center @3xl:gap-14 @3xl:p-10">
        <div>
          <Word ink="#fff" x="#8f5cff" className="mb-5 text-[21px]" />
          <h2 className="display text-[28px] font-semibold @3xl:text-[36px]">{p(s.title)}</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-white/75">{tr("غيّر البيانات، شغّل المسار، وشوف كل خطوة وش تسوي.", "Change the details, run it, and see what each step does.")}</p>
          <div className="mt-6 flex flex-col gap-4">
            {s.fields.map((f) => <label key={f.id} className="flex flex-col gap-1.5 text-[14px] font-medium">{p(f.name)}<input className={input} inputMode={f.num ? "numeric" : undefined} value={vars[f.id]} disabled={running} onChange={(e) => setVars({ ...vars, [f.id]: f.num ? e.target.value.replace(/[^\d.]/g, "") : e.target.value })} /></label>)}
          </div>
          <button onClick={run} disabled={running || !ok} className="mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-violet text-[16px] font-semibold text-white disabled:opacity-50">{running ? <LoaderCircle size={19} className="animate-spin" /> : <Play size={17} fill="currentColor" />} {running ? tr("شغّال", "Running") : tr("شغّل المسار", "Run it")}</button>
          <p aria-live="polite" className="mt-4 text-[14.5px] text-white/80">{runs > 0 && tr(`اكتمل المسار. مرات التشغيل: ${runs}. لو يسويها شخص بيده تأخذ منه تقريباً ${s.mins} دقيقة كل مرة.`, `Finished ${runs} time${runs > 1 ? "s" : ""}. By hand this takes a person roughly ${s.mins} minutes each time.`)}</p>
        </div>
        <ol ref={list} className="flex flex-col">
          {s.steps.map((x, i) => {
            const v = st[i];
            const on = !off.includes(x.id);
            return (
              <li key={x.id} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <motion.span animate={{ scale: v === "run" ? [1, 1.1, 1] : 1 }} transition={{ repeat: v === "run" ? Infinity : 0, duration: 0.8 }} className={cx("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-colors", v === "done" ? "bg-violet text-white" : v === "stop" ? "bg-[#ff7d7d] text-black" : v === "run" || v === "ask" ? "bg-white text-black" : "bg-white/12", !on && "opacity-40")}>{v === "done" ? <Check size={21} strokeWidth={2.6} /> : v === "stop" ? <X size={21} /> : <x.icon size={21} />}</motion.span>
                  {i < s.steps.length - 1 && <span className="relative my-1 w-[3px] flex-1 overflow-hidden rounded-full bg-white/14"><motion.span initial={false} animate={{ height: v === "done" ? "100%" : "0%" }} className="absolute inset-x-0 top-0 bg-violet" /></span>}
                </div>
                <div className={cx("min-w-0 flex-1 pb-6 @3xl:pb-9", !on && "opacity-55")}>
                  <div className="flex min-h-12 items-center justify-between gap-3">
                    <h3 className="text-[16.5px] font-semibold">{p(x.name)}</h3>
                    {!x.fixed && <button role="switch" aria-checked={on} aria-label={`${tr("تشغيل الخطوة", "Use step")}: ${p(x.name)}`} disabled={running} onClick={() => setOff((o) => (on ? [...o, x.id] : o.filter((y) => y !== x.id)))} className={cx("flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors", on ? "justify-end bg-violet text-white" : "justify-start bg-white/25 text-white")}><span className="h-5 w-5 rounded-full bg-current" /></button>}
                  </div>
                  <AnimatePresence initial={false}>
                    {(v === "done" || v === "stop") && <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden text-[15px] leading-relaxed text-white/85">{v === "stop" ? tr("رُفضت، وتوقف المسار هنا", "Rejected, so it stopped here") : p(x.out(vars))}</motion.p>}
                    {v === "ask" && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden"><p className="text-[15px] text-white/85">{tr("المسار ينتظر قرارك", "Waiting for your decision")}</p><div className="mt-2 flex gap-2"><button onClick={() => decide(i, true)} className="h-11 rounded-xl bg-violet px-5 text-[14.5px] font-semibold text-white">{tr("وافق", "Approve")}</button><button onClick={() => decide(i, false)} className="h-11 rounded-xl bg-white/15 px-5 text-[14.5px] font-semibold">{tr("ارفض", "Reject")}</button></div></motion.div>}
                  </AnimatePresence>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </Page>
  );
}
