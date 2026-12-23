"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Activity, Check, ChevronDown, Clock, Database, Headset } from "lucide-react";
import { cx } from "@/lib/format";
import { input, Page, useGoods, useTr, VIOLET, Word } from "./kit";

/** The landing page of one NOVIX service in two versions, with the events an ad pixel would record. */
export default function LandingDemo({ variant = "a" }: { variant?: "a" | "b" }) {
  const { tr, m } = useTr();
  const goods = useGoods();
  const ai = goods.find((x) => x.slug === "ai-solutions") ?? goods[0];
  const [left, setLeft] = useState(2 * 3600 + 17 * 60 + 40);
  const [stock, setStock] = useState(14);
  const [faq, setFaq] = useState<number | null>(null);
  const [f, setF] = useState({ name: "", phone: "" });
  const [state, setState] = useState<"idle" | "bad" | "ok">("idle");
  const [log, setLog] = useState<string[]>([tr("زيارة الصفحة", "Page view")]);
  const [show, setShow] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const b = variant === "b";
  useEffect(() => {
    const t = setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  const track = (e: string) => setLog((x) => [e, ...x].slice(0, 6));
  const cta = () => { track(tr("ضغط زر الطلب", "Order button")); form.current?.scrollIntoView({ behavior: "smooth", block: "center" }); };
  const phoneOk = /^05\d{8}$/.test(f.phone.replace(/\s/g, ""));
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (!f.name.trim() || !phoneOk) return setState("bad"); setState("ok"); setStock((s) => s - 1); track(tr("تسجيل عميل", "Lead")); };
  const time = [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60].map((x) => String(x).padStart(2, "0"));
  const bg = b ? "#121017" : "#e3d8ff";
  const fg = b ? "#fff" : "#121017";
  const btn = { background: VIOLET, color: "#fff" };
  const clock = <div className="flex gap-2" dir="ltr" aria-label={tr("ينتهي التسجيل بعد", "Sign-up ends in")}>{time.map((x, i) => <span key={i} className="display num flex h-14 w-14 items-center justify-center rounded-2xl text-[23px] font-semibold" style={{ background: b ? "rgba(255,255,255,.12)" : "rgba(255,255,255,.7)" }}>{x}</span>)}</div>;
  const formNode = (
    <form ref={form} onSubmit={submit} noValidate className="w-full max-w-md rounded-[28px] bg-white p-6 text-[#121017] shadow-xl">
      <AnimatePresence mode="wait" initial={false}>
        {state === "ok" ? (
          <motion.div key="ok" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} role="status" className="py-4 text-center"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-violet text-white"><Check size={30} /></span><p className="mt-4 text-[20px] font-semibold">{tr(`حجزنا مكانك يا ${f.name}`, `Your place is saved, ${f.name}`)}</p><p className="mt-1.5 text-[14.5px]">{tr("هذه تجربة، وما انحفظ رقمك.", "This is a demo. Your number wasn't saved.")}</p><button type="button" onClick={() => { setState("idle"); setF({ name: "", phone: "" }); }} className="mt-3 h-11 text-[14.5px] underline underline-offset-4">{tr("جرّب مرة ثانية", "Try again")}</button></motion.div>
        ) : (
          <motion.div key="form" exit={{ opacity: 0 }} className="flex flex-col gap-3.5">
            <p className="text-[20px] font-semibold">{tr("احجز مكانك في الإطلاق", "Reserve your place at launch")}</p>
            <label className="flex flex-col gap-1.5 text-[14px] font-medium">{tr("الاسم", "Name")}<input className={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />{state === "bad" && !f.name.trim() && <span role="alert" className="text-[13px] font-normal text-bad">{tr("اكتب اسمك", "Enter your name")}</span>}</label>
            <label className="flex flex-col gap-1.5 text-[14px] font-medium">{tr("الجوال", "Mobile")}<input className={input} dir="ltr" inputMode="tel" placeholder="05XXXXXXXX" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />{state === "bad" && !phoneOk && <span role="alert" className="text-[13px] font-normal text-bad">{tr("رقم يبدأ بـ 05 من 10 أرقام. اكتب أي رقم للتجربة", "10 digits starting with 05. Any number will do")}</span>}</label>
            <button className="h-13 rounded-2xl text-[16px] font-semibold text-white" style={{ background: VIOLET }}>{tr("احجز الآن", "Reserve now")}</button>
            <p className="num text-center text-[13.5px]">{tr(`الأماكن المتاحة في هذا النموذج: ${stock}`, `Places open in this model: ${stock}`)}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
  return (
    <Page
      className="bg-white"
      overlay={
        <div className="pointer-events-none absolute bottom-4 end-4 z-30 flex w-[230px] flex-col items-end [&>*]:pointer-events-auto">
          <AnimatePresence>{show && <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="mb-2 w-full rounded-2xl bg-black p-4 text-white shadow-xl"><p className="text-[13.5px] font-semibold">{tr("وش يسجّل البكسل", "What the pixel records")}</p><ul className="mt-2 flex flex-col gap-1.5 text-[13px]">{log.map((x, i) => <li key={log.length - i} className={cx("flex items-center gap-2", i > 0 && "opacity-75")}><span className="h-2 w-2 rounded-full bg-[#7df0b2]" />{x}</li>)}</ul></motion.div>}</AnimatePresence>
          <button onClick={() => setShow(!show)} aria-expanded={show} className="flex h-11 items-center gap-2 rounded-full bg-black px-4 text-[13.5px] font-medium text-white shadow-lg"><Activity size={16} /> {tr("التتبع المباشر", "Live tracking")}</button>
        </div>
      }
    >
      <section style={{ background: bg, color: fg }} className="px-5 pb-12 pt-7 @3xl:px-14 @3xl:pb-16">
        <Word ink={fg} x={b ? "#8f5cff" : VIOLET} className="text-[21px]" />
        <div className="mt-8 grid items-center gap-9 @3xl:mt-6 @3xl:grid-cols-2">
          <div className="flex flex-col items-start gap-5">
            <h1 className="display text-[42px] font-semibold @3xl:text-[62px]">{b ? tr("24 ساعة. ولا عميل ينتظر.", "24 hours. No customer left waiting.") : tr("متجرك يرد وأنت نايم", "Your store replies while you sleep")}</h1>
            <p className="max-w-md text-[17px] leading-relaxed">{tr("مساعد ذكي من نوفكس يرد على عملائك بالعربي والإنجليزي، ويتعلم من بيانات مشروعك.", "A smart assistant from NOVIX that answers your customers in Arabic and English, and learns from your own data.")}</p>
            <p className="num flex items-baseline gap-3"><span className="text-[17px]">{tr("تبدأ من", "From")}</span><span className="display text-[34px] font-semibold">{m(ai.price)}</span></p>
            {!b && clock}
            <button onClick={cta} className="h-14 rounded-2xl px-8 text-[17px] font-semibold transition-transform hover:-translate-y-0.5" style={btn}>{b ? tr("أبي واحد", "I want one") : tr("احجز مكانك", "Reserve your place")}</button>
          </div>
          {b ? <div className="flex justify-center">{formNode}</div> : <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}><Image src="/3d/v3/ai-assistant/08.webp" alt="" width={720} height={720} className="mx-auto aspect-square w-full max-w-[440px] rounded-[36px] object-cover" /></motion.div>}
        </div>
      </section>
      <section className="grid gap-7 px-5 py-12 text-[#121017] @3xl:grid-cols-3 @3xl:px-14">
        {[[Clock, tr("يرد 24 ساعة", "Replies 24 hours a day"), tr("بالليل وفي الإجازات، وبنفس الأسلوب.", "At night and on holidays, in the same voice.")], [Database, tr("يتعلم من بياناتك", "Learns from your data"), tr("منتجاتك وسياساتك والأسئلة المتكررة.", "Your products, your policies and the questions you get most.")], [Headset, tr("يحوّل لموظف", "Hands over to a person"), tr("إذا احتاج العميل إنسان، ومعه ملخص المحادثة.", "When a customer needs one, with a summary of the chat.")]].map(([I, h, d], i) => { const Icon = I as typeof Clock; return <div key={i}><Icon size={28} strokeWidth={1.6} /><h2 className="mt-3 text-[19px] font-semibold">{h as string}</h2><p className="mt-1 text-[15.5px]">{d as string}</p></div>; })}
      </section>
      {!b && <section className="flex justify-center px-5 py-12" style={{ background: "#f1ecff" }}>{formNode}</section>}
      <section className="mx-auto max-w-2xl px-5 pb-28 pt-12 text-[#121017]">
        <h2 className="display text-[28px] font-semibold">{tr("أسئلة قبل ما تطلب", "Before you order")}</h2>
        <div className="mt-4 divide-y divide-black/12">
          {[[tr("كم مدة التنفيذ؟", "How long does it take?"), tr(`${ai.days} يوماً أو أكثر، حسب مشروعك.`, `${ai.days} days or more, depending on your project.`)], [tr("يفهم العربي؟", "Does it understand Arabic?"), tr("نعم، ويرد على كل عميل بلغته.", "Yes, and it answers each customer in their own language.")], [tr("وش لو طلع خلل بعد التسليم؟", "What if something breaks after delivery?"), tr("نصلحه مجاناً إذا بلّغتنا خلال 30 يوماً من التسليم.", "We fix it free if you tell us within 30 days of delivery.")]].map(([q, a], i) => <div key={i}><button onClick={() => { setFaq(faq === i ? null : i); if (faq !== i) track(tr("فتح سؤال", "Opened a question")); }} aria-expanded={faq === i} className="flex w-full items-center justify-between py-4 text-start text-[16.5px] font-medium">{q}<ChevronDown size={19} className={cx("shrink-0 transition-transform", faq === i && "rotate-180")} /></button><AnimatePresence initial={false}>{faq === i && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden text-[15.5px]"><span className="block pb-4">{a}</span></motion.p>}</AnimatePresence></div>)}
        </div>
      </section>
    </Page>
  );
}
