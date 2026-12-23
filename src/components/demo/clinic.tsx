"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Baby, CalendarCheck, Check, HeartPulse, Smile } from "lucide-react";
import type { L } from "@/lib/types";
import { cx } from "@/lib/format";
import { input, Page, useTr } from "./kit";

const TEAL = "#0c5a5e";
const DEPTS: { id: string; icon: typeof Smile; name: L; doctors: L[]; mins: number; price: number }[] = [
  { id: "teeth", icon: Smile, name: { ar: "الأسنان", en: "Dentistry" }, doctors: [{ ar: "د. سارة", en: "Dr. Sarah" }, { ar: "د. فهد", en: "Dr. Fahad" }], mins: 45, price: 180 },
  { id: "kids", icon: Baby, name: { ar: "الأطفال", en: "Children" }, doctors: [{ ar: "د. هند", en: "Dr. Hind" }], mins: 30, price: 150 },
  { id: "heart", icon: HeartPulse, name: { ar: "الباطنة", en: "Internal medicine" }, doctors: [{ ar: "د. عمر", en: "Dr. Omar" }, { ar: "د. ليلى", en: "Dr. Layla" }], mins: 30, price: 200 },
];
const TIMES = ["09:00", "10:30", "12:00", "16:00", "17:30", "19:00", "20:30"];
const nextDays = () => Array.from({ length: 10 }, (_, i) => new Date(Date.now() + (i + 1) * 864e5)).filter((d) => d.getDay() !== 5).slice(0, 7);

/** A clinic site whose booking works from choosing the department to cancelling the visit. */
export default function ClinicDemo() {
  const { tr, p, m, locale } = useTr();
  const [days] = useState(nextDays);
  const [dept, setDept] = useState(DEPTS[0]);
  const [doc, setDoc] = useState(0);
  const [day, setDay] = useState(0);
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [bad, setBad] = useState(false);
  const [visits, setVisits] = useState<{ key: string; text: string; who: string }[]>([]);
  const [done, setDone] = useState(false);
  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", o);
  const key = (t: string) => `${dept.id}-${doc}-${day}-${t}`;
  const taken = (t: string, i: number) => (i * 3 + day * 2 + doc) % 4 === 0 || visits.some((v) => v.key === key(t));

  const book = (e: React.FormEvent) => {
    e.preventDefault();
    if (!time || !name.trim()) return setBad(true);
    setVisits((v) => [{ key: key(time), who: name.trim(), text: `${p(dept.doctors[doc])}، ${fmt(days[day], { weekday: "long", day: "numeric", month: "long" })}، ${time}` }, ...v]);
    setDone(true);
    setTime(null);
    setBad(false);
  };
  const chip = (on: boolean) => cx("rounded-2xl border text-[14.5px] transition-colors disabled:border-transparent disabled:bg-black/5 disabled:text-black/40 disabled:line-through", on ? "border-transparent text-white" : "border-black/20 hover:border-current");
  const fill = (on: boolean) => (on ? { background: TEAL } : undefined);

  return (
    <Page className="bg-white">
      <div style={{ color: "#0d3335" }}>
        <section className="relative overflow-hidden px-5 pb-10 pt-6 text-white @3xl:px-10 @3xl:pb-14" style={{ background: TEAL }}>
          <motion.span aria-hidden="true" animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 7, repeat: Infinity }} className="absolute -end-24 -top-24 h-80 w-80 rounded-full bg-[#7fe0cf]/25" />
          <p className="display relative text-[20px] font-semibold">{tr("عيادات نقاء", "Naqaa Clinics")}</p>
          <h1 className="display relative mt-12 max-w-[16ch] text-[36px] font-semibold @3xl:mt-14 @3xl:text-[56px]">{tr("موعدك جاهز قبل ما توصل", "Your visit, ready before you arrive")}</h1>
          <p className="relative mt-3 max-w-md text-[16px] leading-relaxed">{tr("اختر القسم والطبيب والوقت، ويتأكد حجزك مباشرة.", "Choose a department, a doctor and a time. Your visit is confirmed right away.")}</p>
        </section>
        <form onSubmit={book} noValidate className="grid gap-8 p-5 pb-16 @3xl:grid-cols-[1.4fr_1fr] @3xl:p-10">
          <div className="flex min-w-0 flex-col gap-7">
            <fieldset><legend className="mb-3 text-[17px] font-semibold">{tr("القسم", "Department")}</legend>
              <div className="grid grid-cols-3 gap-2.5">{DEPTS.map((x) => <button type="button" key={x.id} aria-pressed={x === dept} onClick={() => { setDept(x); setDoc(0); setTime(null); setDone(false); }} className={cx(chip(x === dept), "flex flex-col items-center gap-2 px-2 py-4 text-center font-medium")} style={fill(x === dept)}><x.icon size={24} strokeWidth={1.6} />{p(x.name)}</button>)}</div>
            </fieldset>
            <fieldset><legend className="mb-3 text-[17px] font-semibold">{tr("الطبيب", "Doctor")}</legend>
              <div className="flex gap-2.5">{dept.doctors.map((x, i) => <button type="button" key={x.en} aria-pressed={i === doc} onClick={() => { setDoc(i); setTime(null); setDone(false); }} className={cx(chip(i === doc), "h-12 px-5 font-medium")} style={fill(i === doc)}>{p(x)}</button>)}</div>
            </fieldset>
            <fieldset className="min-w-0"><legend className="mb-3 text-[17px] font-semibold">{tr("اليوم", "Day")}</legend>
              <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] @3xl:mx-0 @3xl:px-0">{days.map((d, i) => <button type="button" key={i} aria-pressed={i === day} onClick={() => { setDay(i); setTime(null); setDone(false); }} className={cx(chip(i === day), "flex w-[70px] shrink-0 flex-col items-center py-3")} style={fill(i === day)}><span className="text-[12.5px]">{fmt(d, { weekday: "short" })}</span><span className="num text-[20px] font-semibold">{fmt(d, { day: "numeric" })}</span></button>)}</div>
            </fieldset>
            <fieldset><legend className="mb-3 text-[17px] font-semibold">{tr("الوقت", "Time")}</legend>
              <div className="grid grid-cols-4 gap-2">{TIMES.map((x, i) => <button type="button" key={x} disabled={taken(x, i)} aria-pressed={x === time} onClick={() => { setTime(x); setDone(false); }} className={cx(chip(x === time), "num h-11")} style={fill(x === time)} dir="ltr">{x}</button>)}</div>
              {bad && !time && <p role="alert" className="mt-2 text-[13.5px] text-bad">{tr("اختر وقتاً متاحاً", "Choose a free time")}</p>}
            </fieldset>
          </div>
          <div className="h-fit min-w-0 rounded-[26px] bg-[#e4f4f1] p-6">
            <h2 className="text-[19px] font-semibold">{tr("ملخص الموعد", "Your visit")}</h2>
            <dl className="mt-4 flex flex-col gap-2.5 text-[15px]">
              {[[tr("الطبيب", "Doctor"), p(dept.doctors[doc])], [tr("اليوم", "Day"), fmt(days[day], { weekday: "long", day: "numeric", month: "short" })], [tr("الوقت", "Time"), time ?? "—"], [tr("المدة", "Length"), tr(`${dept.mins} دقيقة`, `${dept.mins} minutes`)], [tr("الكشف", "Fee"), m(dept.price)]].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="opacity-75">{k}</dt><dd className="num font-medium">{v}</dd></div>)}
            </dl>
            <label className="mt-5 flex flex-col gap-1.5 text-[14.5px] font-medium">{tr("اسم المريض", "Patient name")}<input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("أي اسم للتجربة", "Any name will do")} />{bad && !name.trim() && <span role="alert" className="text-[13px] font-normal text-bad">{tr("اكتب اسم المريض", "Enter the patient's name")}</span>}</label>
            <button className="mt-4 h-12 w-full rounded-2xl text-[15px] font-semibold text-white" style={{ background: TEAL }}>{tr("أكّد الموعد", "Confirm visit")}</button>
            <AnimatePresence>{done && <motion.p role="status" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden"><span className="mt-4 flex items-center gap-2 text-[15px] font-semibold"><Check size={18} /> {tr("تأكد موعدك", "Your visit is confirmed")}</span></motion.p>}</AnimatePresence>
            {visits.length > 0 && (
              <div className="mt-6 border-t border-black/15 pt-5"><h3 className="flex items-center gap-2 text-[15.5px] font-semibold"><CalendarCheck size={18} /> {tr("مواعيدي", "My visits")}</h3>
                <ul className="mt-2 flex flex-col divide-y divide-black/10">{visits.map((v) => <li key={v.key} className="flex items-center justify-between gap-3 py-2.5 text-[14px]"><span><b className="font-semibold">{v.who}</b><br />{v.text}</span><button type="button" onClick={() => { setVisits((x) => x.filter((y) => y !== v)); setDone(false); }} className="shrink-0 text-bad underline underline-offset-4">{tr("إلغاء", "Cancel")}</button></li>)}</ul></div>
            )}
          </div>
        </form>
      </div>
    </Page>
  );
}
