"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Archive, Check, Gauge, LoaderCircle, RefreshCw, ShieldAlert, ShieldCheck, TriangleAlert } from "lucide-react";
import { cx } from "@/lib/format";
import { CountUp } from "./count";
import { Page, useToast, useTr, Word } from "./kit";

type Job = "check" | "update" | "speed" | "restore" | null;

/** The NOVIX site under care: scan it, update it, break it and bring it back from a backup. */
export default function CareDemo() {
  const { tr } = useTr();
  const [down, setDown] = useState(false);
  const [updates, setUpdates] = useState(3);
  const [speed, setSpeed] = useState(61);
  const [job, setJob] = useState<Job>(null);
  const [seen, setSeen] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([tr("أُخذت نسخة احتياطية الليلة الماضية", "Backup taken last night")]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [toast, node] = useToast();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const say = (s: string) => { setLog((l) => [s, ...l].slice(0, 6)); toast(s); };
  const work = (j: Exclude<Job, null>, ms: number, end: () => void) => { if (job) return; setJob(j); timer.current = setTimeout(() => { setJob(null); end(); }, ms); };
  const good = !down && !updates && speed > 90;
  const btn = "flex h-12 items-center justify-center gap-2 rounded-2xl bg-violet px-5 text-[15px] font-semibold text-white disabled:opacity-45";
  const spin = (j: Job) => job === j && <LoaderCircle size={17} className="animate-spin" />;
  return (
    <Page className="bg-white" overlay={node} scrollRef={box}>
      <div className="mx-auto max-w-5xl p-5 pb-16 text-ink @3xl:p-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2"><Word className="text-[21px]" /><span dir="ltr" className="text-[14px] text-black/65">novix-sa.vercel.app</span></div>
        <motion.section animate={{ backgroundColor: down ? "#ffd7d2" : good ? "#cdf3df" : "#e3d8ff" }} role="status" className="flex flex-col gap-5 rounded-[30px] p-6 @3xl:flex-row @3xl:items-center @3xl:p-9">
          <motion.span key={String(down) + good} initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 15 }} className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-white">{down ? <TriangleAlert size={36} className="text-bad" /> : good ? <ShieldCheck size={36} /> : <ShieldAlert size={36} />}</motion.span>
          <div className="flex-1"><h2 className="display text-[30px] font-semibold @3xl:text-[42px]">{down ? tr("موقع نوفكس متوقف", "The NOVIX site is down") : good ? tr("موقع نوفكس بأفضل حال", "The NOVIX site is in great shape") : tr("موقع نوفكس شغّال وينتظر عناية", "The NOVIX site is up and due some care")}</h2><p className="mt-1.5 text-[16px]">{down ? tr("رجّعه من آخر نسخة احتياطية بضغطة.", "Bring it back from the last backup with one press.") : good ? tr("ما عليك شي اليوم.", "Nothing to do today.") : tr(`${updates ? `${updates} تحديثات تنتظر. ` : ""}${speed <= 90 ? "والسرعة تقدر تكون أفضل." : ""}`, `${updates ? `${updates} updates are waiting. ` : ""}${speed <= 90 ? "It could be faster too." : ""}`)}</p></div>
          {down ? <button className={btn} disabled={!!job} onClick={() => work("restore", 2200, () => { setDown(false); say(tr("رجع الموقع من نسخة الليلة الماضية", "Restored from last night's backup")); })}>{spin("restore") || <Archive size={17} />} {tr("استعد النسخة", "Restore backup")}</button> : <button className={btn} disabled={!!job} onClick={() => work("check", 1500, () => { setSeen(tr("ما فيه ملفات ضارة", "No harmful files")); say(tr("اكتمل الفحص الأمني، كل شي سليم", "Security scan finished, all clear")); })}>{spin("check") || <ShieldCheck size={17} />} {tr("افحص الآن", "Scan now")}</button>}
        </motion.section>
        <div className="mt-8 grid gap-8 @3xl:grid-cols-3">
          <div><h3 className="flex items-center gap-2 text-[17px] font-semibold"><Gauge size={20} /> {tr("السرعة", "Speed")}</h3><p className="display num mt-2 text-[58px] font-semibold leading-none"><CountUp value={down ? 0 : speed} format={String} /></p><div className="mt-4 h-3 overflow-hidden rounded-full bg-black/8"><motion.span initial={false} animate={{ width: `${down ? 0 : speed}%` }} transition={{ duration: 0.8 }} className="block h-full rounded-full bg-violet" /></div><button className={cx(btn, "mt-4 w-full")} disabled={!!job || down || speed > 90} onClick={() => work("speed", 1900, () => { setSpeed(96); say(tr("ضغطنا الصور وصارت السرعة 96", "Images compressed, speed is now 96")); })}>{spin("speed")} {speed > 90 ? tr("محسّنة", "Optimised") : tr("حسّن السرعة", "Improve speed")}</button></div>
          <div><h3 className="flex items-center gap-2 text-[17px] font-semibold"><RefreshCw size={20} /> {tr("التحديثات", "Updates")}</h3><ul className="mt-3 flex flex-col gap-3 text-[15.5px]">{[tr("نظام المحتوى", "Content system"), tr("نموذج التواصل", "Contact form"), tr("بوابة الدفع", "Payment gateway")].map((x, i) => <li key={x} className="flex items-center justify-between"><span>{x}</span><span className="flex items-center gap-1 text-[14px]">{i >= updates ? <><Check size={16} /> {tr("محدّث", "Up to date")}</> : tr("ينتظر", "Waiting")}</span></li>)}</ul><button className={cx(btn, "mt-5 w-full")} disabled={!!job || down || !updates} onClick={() => work("update", 1100, () => { setUpdates((u) => u - 1); say(tr("تم التحديث بعد أخذ نسخة احتياطية", "Updated, after taking a backup")); })}>{spin("update")} {updates ? tr("حدّث التالي", "Update next") : tr("الكل محدّث", "All up to date")}</button></div>
          <div><h3 className="flex items-center gap-2 text-[17px] font-semibold"><Archive size={20} /> {tr("السجل", "Log")}</h3><ul className="mt-3 flex flex-col gap-2.5 text-[15px] leading-snug">{log.map((x, i) => <motion.li key={log.length - i} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className={cx(i > 0 && "opacity-80")}>{x}</motion.li>)}</ul>{seen && <p className="mt-3 text-[14.5px] font-medium">{seen}</p>}</div>
        </div>
        {!down && <button disabled={!!job} onClick={() => { setDown(true); box.current?.scrollTo({ top: 0, behavior: "smooth" }); say(tr("تنبيه: الموقع ما يستجيب", "Alert: the site isn't responding")); }} className="mt-9 h-12 rounded-2xl border border-bad px-6 text-[15px] font-semibold text-bad disabled:opacity-45">{tr("جرّب: عطّل الموقع", "Try it: break the site")}</button>}
      </div>
    </Page>
  );
}
