"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, CircleAlert, ImageOff, LoaderCircle, Moon, Plus, Search, Sun, Wrench } from "lucide-react";
import { cx } from "@/lib/format";
import { useTr, Word } from "./kit";

type Bug = "nav" | "width" | "image" | "button" | "form";
type Extra = "section" | "motion" | "dark";
const BUGS: Bug[] = ["nav", "width", "image", "button", "form"];
const EXTRAS: Extra[] = ["section", "motion", "dark"];

/** A NOVIX page with real faults: find them, repair them one by one, then add to it. The page beside the list answers each step. */
export default function FixDemo() {
  const { tr } = useTr();
  const [found, setFound] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [fixed, setFixed] = useState<Bug[]>([]);
  const [added, setAdded] = useState<Extra[]>([]);
  const [before, setBefore] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const work = (id: string, ms: number, end: () => void) => {
    if (busy) return;
    setBusy(id); setBefore(false);
    timer.current = setTimeout(() => { setBusy(null); end(); }, ms);
  };
  const left = BUGS.length - fixed.length;
  const bugs: Record<Bug, [string, string]> = {
    nav: [tr("القائمة متداخلة", "The menu overlaps"), "CSS"],
    width: [tr("العنوان أعرض من الشاشة", "The headline is wider than the screen"), "Responsive"],
    image: [tr("الصورة ما تظهر", "The image doesn't show"), "HTML"],
    button: [tr("زر الطلب ما يستجيب", "The order button doesn't respond"), "JavaScript"],
    form: [tr("النموذج يرفض كل رقم", "The form rejects every number"), "JavaScript"],
  };
  const extras: Record<Extra, string> = {
    section: tr("قسم خدمات جديد", "A new services section"),
    motion: tr("حركات وانتقالات", "Animations and transitions"),
    dark: tr("وضع ليلي بزر", "A dark mode button"),
  };
  const main = "flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-violet px-5 text-[15.5px] font-semibold text-white disabled:opacity-60";
  const small = "flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-4 text-[14px] font-semibold disabled:opacity-45";
  const all = () => work("all", 1500, () => setFixed(BUGS));
  const live = !before;

  return (
    <div className="flex h-full flex-col bg-lav text-ink @3xl:flex-row">
      <div className="flex h-[52%] shrink-0 flex-col p-3 pb-0 @3xl:h-full @3xl:w-[58%] @3xl:p-6 @3xl:pe-0">
        <Site nav={live && fixed.includes("nav")} width={live && fixed.includes("width")} image={live && fixed.includes("image")} button={live && fixed.includes("button")} form={live && fixed.includes("form")} section={live && added.includes("section")} motionOn={live && added.includes("motion")} dark={live && added.includes("dark")} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5 [scrollbar-width:thin] @3xl:p-7">
        <div className="hidden @3xl:block"><Word className="text-[19px]" /></div>
        <h2 className="display text-[25px] font-semibold @3xl:mt-5 @3xl:text-[34px]" role="status">
          {!found ? tr("الموقع فيه مشاكل", "This site has problems") : left ? tr(left === 1 ? "باقي مشكلة وحدة" : left === 2 ? "باقي مشكلتين" : `لقينا ${left} مشاكل`, left === 1 ? "One problem left" : `${left} problems found`) : tr("الموقع رجع يشتغل", "The site works again")}
        </h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-black/70">
          {!found ? tr("جرّب الزر والنموذج في الصفحة، بعدها افحصها.", "Try the button and the form on the page, then check it.") : left ? tr("أصلحها وحدة وحدة، وشوف الصفحة تتغيّر.", "Fix them one by one and watch the page change.") : tr("جرّب الزر والنموذج الحين، أو طوّر الموقع.", "Try the button and the form now, or develop the site further.")}
        </p>
        {!found ? (
          <button className={cx(main, "mt-5")} disabled={!!busy} onClick={() => work("scan", 1500, () => setFound(true))}>{busy ? <LoaderCircle size={18} className="animate-spin" /> : <Search size={18} />} {busy ? tr("نفحص الصفحة", "Checking the page") : tr("افحص الموقع", "Check the site")}</button>
        ) : (
          <>
            <ul className="mt-4 flex flex-col">
              {BUGS.map((b, i) => {
                const ok = fixed.includes(b);
                return (
                  <motion.li key={b} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="flex min-h-[60px] items-center gap-3 border-b border-violet/20 py-1.5">
                    {ok ? <Check size={20} className="shrink-0 text-violet" /> : <CircleAlert size={20} className="shrink-0 text-bad" />}
                    <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium leading-snug">{bugs[b][0]}</span><span className="block text-[13px] text-black/65">{bugs[b][1]}</span></span>
                    {ok ? <span className="text-[14px] font-medium text-violet">{tr("انصلحت", "Fixed")}</span> : <button aria-label={`${tr("أصلح", "Fix")}: ${bugs[b][0]}`} disabled={!!busy} onClick={() => work(b, 850, () => setFixed((x) => [...x, b]))} className={cx(small, "bg-white text-ink")}>{busy === b ? <LoaderCircle size={16} className="animate-spin" /> : <Wrench size={15} />} {tr("أصلح", "Fix")}</button>}
                  </motion.li>
                );
              })}
            </ul>
            {left > 0 && <button className={cx(main, "mt-4")} disabled={!!busy} onClick={all}>{busy === "all" ? <LoaderCircle size={18} className="animate-spin" /> : <Wrench size={17} />} {tr("أصلح الكل", "Fix everything")}</button>}
            {!left && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <h3 className="mt-6 text-[18px] font-semibold">{tr("طوّر الموقع", "Develop the site")}</h3>
                <ul className="mt-1 flex flex-col">
                  {EXTRAS.map((e) => {
                    const on = added.includes(e);
                    return (
                      <li key={e} className="flex min-h-[56px] items-center justify-between gap-3 border-b border-violet/20 py-1.5">
                        <span className="text-[15px] font-medium">{extras[e]}</span>
                        <button aria-pressed={on} aria-label={`${on ? tr("شيل", "Remove") : tr("أضف", "Add")}: ${extras[e]}`} disabled={!!busy} onClick={() => (on ? setAdded((x) => x.filter((k) => k !== e)) : work(e, 700, () => setAdded((x) => [...x, e])))} className={cx(small, on ? "bg-ink text-white" : "bg-white")}>{busy === e ? <LoaderCircle size={16} className="animate-spin" /> : on ? <Check size={16} /> : <Plus size={16} />} {on ? tr("مضاف", "Added") : tr("أضف", "Add")}</button>
                      </li>
                    );
                  })}
                </ul>
              </motion.div>
            )}
            {fixed.length > 0 && (
              <div className="mt-5 flex rounded-2xl bg-white p-1" role="group" aria-label={tr("قارن", "Compare")}>
                {[true, false].map((k) => <button key={String(k)} aria-pressed={before === k} onClick={() => setBefore(k)} className={cx("h-11 flex-1 rounded-xl text-[14.5px] font-semibold", before === k ? "bg-ink text-white" : "text-black/70")}>{k ? tr("قبل", "Before") : tr("بعد", "After")}</button>)}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

type SiteProps = Record<Bug, boolean> & { section: boolean; motionOn: boolean; dark: boolean };

/** The page being repaired. Each prop is one thing that works. */
function Site({ nav, width, image, button, form, section, motionOn, dark }: SiteProps) {
  const { tr } = useTr();
  const [night, setNight] = useState(true);
  const [note, setNote] = useState<{ bad: boolean; text: string } | null>(null);
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState<"idle" | "bad" | "ok">("idle");
  const black = dark && night;
  // Each repair is brought into view: the form and the new section sit at the end, the rest at the top.
  const view = useRef<HTMLDivElement>(null);
  const show = (top: number) => { view.current?.scrollTo({ top, left: 0, behavior: "smooth" }); };
  useEffect(() => show(9999), [form, section]);
  useEffect(() => show(0), [nav, width, image, button, motionOn, dark]);
  const order = () => setNote(button ? { bad: false, text: tr("وصلنا طلبك. هذه تجربة.", "We've got your order. This is a demo.") } : { bad: true, text: "TypeError: openOrder is not a function" });
  const send = (e: React.FormEvent) => { e.preventDefault(); setSent(form && /^05\d{8}$/.test(phone.replace(/\s/g, "")) ? "ok" : "bad"); };
  const links = [tr("الخدمات", "Services"), tr("أعمالنا", "Work"), tr("تواصل", "Contact")];
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-[22px] bg-white shadow-xl @3xl:rounded-[22px]">
      <div className="flex h-9 shrink-0 items-center gap-1.5 bg-ink px-4" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} className="h-2.5 w-2.5 rounded-full bg-white/30" />)}<span dir="ltr" className="mx-auto text-[12px] text-white/80">novix-sa.vercel.app</span></div>
      <motion.div ref={view} animate={{ backgroundColor: black ? "#121017" : "#ffffff", color: black ? "#ffffff" : "#121017" }} className={cx("min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]", width ? "overflow-x-hidden" : "overflow-x-auto")}>
        <header className="flex h-14 items-center justify-between gap-3 px-4 @3xl:px-7">
          <Word ink={black ? "#fff" : undefined} x={black ? "#8f5cff" : undefined} className="shrink-0 text-[16px]" />
          <nav className={cx("flex items-center text-[13.5px]", nav ? "gap-4" : "relative h-6 w-[74px]")}>
            {links.map((x, i) => <span key={x} className={cx("whitespace-nowrap", !nav && "absolute")} style={nav ? undefined : { insetInlineStart: i * 17, top: i * 5 - 4, fontFamily: "serif", textDecoration: "underline", color: "#1a0dab" }}>{x}</span>)}
            {dark && <button onClick={() => setNight(!night)} aria-label={night ? tr("الوضع الفاتح", "Light mode") : tr("الوضع الليلي", "Dark mode")} className="-me-2 flex h-11 w-9 items-center justify-center">{night ? <Sun size={17} /> : <Moon size={17} />}</button>}
          </nav>
        </header>
        <div className="grid grid-cols-1 items-center gap-5 px-4 pb-6 pt-3 @3xl:px-7">
          <motion.div layout className="flex flex-col items-start gap-3.5">
            <motion.h3 key={String(motionOn)} initial={motionOn ? { opacity: 0, y: 26 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className={cx("display font-semibold", width ? "text-[31px] @3xl:text-[44px]" : "whitespace-nowrap text-[52px] @3xl:text-[78px]")}>{tr("نصمّم. نطوّر. نؤتمت.", "Design. Develop. Automate.")}</motion.h3>
            <motion.button onClick={order} whileHover={motionOn ? { scale: 1.06 } : undefined} whileTap={motionOn ? { scale: 0.95 } : undefined} className={cx("h-11 px-6 text-[14.5px] font-semibold", button ? "rounded-full bg-violet text-white" : "border border-black/40 bg-[#e6e6e6] text-black/70")}>{tr("اطلب الآن", "Order now")}</motion.button>
            <AnimatePresence mode="wait">{note && (button || note.bad) && note.bad !== button && <motion.p key={note.text} role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} dir={note.bad ? "ltr" : undefined} className={cx("rounded-lg px-3 py-2 text-[13px]", note.bad ? "bg-[#ffe3e0] font-mono text-[#9c1c10]" : "bg-lav font-medium text-ink")}>{note.text}</motion.p>}</AnimatePresence>
          </motion.div>
          {image ? (
            <motion.div animate={motionOn ? { y: [0, -8, 0] } : { y: 0 }} transition={motionOn ? { duration: 4.5, repeat: Infinity, ease: "easeInOut" } : undefined} className="relative aspect-[2/1] w-full overflow-hidden rounded-[18px]"><Image src="/3d/v3/website-development/00.webp" alt="" fill sizes="640px" className="object-cover object-[50%_45%]" /></motion.div>
          ) : (
            <div className="flex aspect-[2/1] w-full items-center justify-center gap-2 border border-black/30 bg-[#f1f1f1] text-[13px] text-black/70"><ImageOff size={18} /> <span dir="ltr">hero.webp 404</span></div>
          )}
          {section && (
            <motion.ul initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-3 gap-2.5 text-center text-[13.5px] font-medium">
              {[["ecommerce-development", tr("متاجر", "Stores")], ["ai-assistant", tr("ذكاء اصطناعي", "AI")], ["brand-identity", tr("هوية", "Branding")]].map(([id, n]) => <li key={id}><Image src={`/3d/v3/${id}/08.webp`} alt="" width={240} height={192} className="mb-1.5 aspect-[5/4] w-full rounded-[14px] object-cover" />{n}</li>)}
            </motion.ul>
          )}
          <form onSubmit={send} noValidate className="flex w-full max-w-md flex-col gap-2">
            <label className="flex flex-col gap-1.5 text-[14px] font-medium">{tr("رقمك ونكلمك", "Your number, and we'll call")}
              <span className="flex gap-2"><input dir="ltr" inputMode="tel" placeholder="05XXXXXXXX" value={phone} onChange={(e) => { setPhone(e.target.value); setSent("idle"); }} className={cx("h-11 min-w-0 flex-1 rounded-xl border bg-white px-3.5 text-[14.5px] text-black placeholder:text-black/50 focus:outline-none focus:ring-2 focus:ring-violet", sent === "bad" ? "border-bad" : "border-black/25")} /><button className={cx("h-11 shrink-0 rounded-xl px-5 text-[14.5px] font-semibold", black ? "bg-white text-ink" : "bg-ink text-white")}>{tr("أرسل", "Send")}</button></span>
            </label>
            {sent !== "idle" && <p role="status" className={cx("text-[13.5px]", sent === "ok" ? (black ? "text-white" : "text-ink") : black ? "text-[#ffb3a8]" : "text-bad")}>{sent === "ok" ? tr("وصل رقمك. هذه تجربة وما انحفظ.", "Got it. This is a demo and nothing was saved.") : form ? tr("10 أرقام تبدأ بـ 05. أي رقم يكفي للتجربة", "10 digits starting with 05. Any number will do") : tr("خطأ غير معروف", "Unknown error")}</p>}
          </form>
        </div>
      </motion.div>
    </div>
  );
}
