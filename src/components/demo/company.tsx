"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight, AtSign, Camera, Code, Menu, MessageCircle, PenTool, Workflow, X } from "lucide-react";
import { cx } from "@/lib/format";
import { INK, input, Page, useToast, useTr, Word } from "./kit";

type Route = "home" | "work" | "about" | "contact" | "lost";
/** The two projects NOVIX shows on its own work page, and the NOVIX site itself. */
const WORK = [
  { id: "waqqad", img: "/work/waqqad/desktop.jpg", name: { ar: "وقّاد", en: "WAQQAD" }, place: { ar: "موقع تفاعلي ثلاثي الأبعاد", en: "Interactive 3D website" }, note: { ar: "منظومة سعودية لرصد الحرائق: طائرة وبرج ذكي ومحاكاة للرؤية الحرارية.", en: "A Saudi fire-detection project: a drone, a smart tower and a thermal-vision simulation." } },
  { id: "cyberscan", img: "/work/cyberscan/desktop.jpg", name: { ar: "سايبر سكان", en: "CyberScan" }, place: { ar: "تطبيق أمني", en: "Security app" }, note: { ar: "يفحص الملفات والروابط ويشرح كل نتيجة بلغة بسيطة.", en: "Inspects files and links, and explains every finding in plain words." } },
  { id: "novix", img: "/demo/novix.webp", name: { ar: "موقع نوفكس", en: "The NOVIX site" }, place: { ar: "متجر خدمات", en: "Services store" }, note: { ar: "طلب ودفع ومحفظة ومتابعة المشروع من مكان واحد.", en: "Ordering, payment, a wallet and project tracking in one place." } },
];

/** The NOVIX company site with real pages, page transitions, parallax, a working form and its own 404. */
export default function CompanyDemo() {
  const { tr, p, locale } = useTr();
  const [route, setRoute] = useState<Route>("home");
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState(0);
  const [f, setF] = useState({ name: "", email: "", msg: "" });
  const [state, setState] = useState<"idle" | "bad" | "sent">("idle");
  const [toast, toastNode] = useToast();
  const box = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: box });
  const slow = useTransform(scrollY, [0, 600], [0, 150]);
  const go = (r: Route) => { setRoute(r); setMenu(false); box.current?.scrollTo({ top: 0 }); };
  const mailOk = /^\S+@\S+\.\S+$/.test(f.email);
  const send = (e: React.FormEvent) => { e.preventDefault(); setState(f.name.trim() && mailOk && f.msg.trim() ? "sent" : "bad"); };
  const NAV: [Route, string][] = [["home", tr("الرئيسية", "Home")], ["work", tr("أعمالنا", "Work")], ["about", tr("من نحن", "About us")], ["contact", tr("تواصل معنا", "Contact")]];

  return (
    <Page
      scrollRef={box}
      className="bg-white"
      overlay={
        <>
          <button onClick={() => toast(tr("في موقعك يفتح محادثة واتساب برقمك", "On your site this opens a WhatsApp chat with you"))} aria-label="WhatsApp" className="absolute bottom-5 end-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#128c4b] text-white shadow-xl transition-transform hover:scale-105"><MessageCircle size={24} /></button>
          {toastNode}
          <AnimatePresence>
            {menu && (
              <motion.nav initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-40 flex flex-col justify-center gap-6 p-8 text-white" style={{ background: INK }}>
                <button onClick={() => setMenu(false)} aria-label={tr("إغلاق", "Close")} className="absolute end-5 top-5 flex h-11 w-11 items-center justify-center"><X /></button>
                {NAV.map(([k, n]) => <button key={k} onClick={() => go(k)} className="display text-start text-[34px] font-semibold">{n}</button>)}
              </motion.nav>
            )}
          </AnimatePresence>
        </>
      }
    >
      <div style={{ color: INK }}>
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between bg-white/92 px-5 backdrop-blur @3xl:px-10">
          <button onClick={() => go("home")} aria-label={tr("نوفكس، الرئيسية", "NOVIX, home")} className="flex h-11 items-center"><Word className="text-[20px]" /></button>
          <nav className="hidden gap-7 text-[15px] @3xl:flex">
            {NAV.map(([k, n]) => (
              <button key={k} onClick={() => go(k)} aria-current={route === k ? "page" : undefined} className="relative py-2">{n}{route === k && <motion.span layoutId="company-nav" className="absolute inset-x-0 bottom-0.5 h-[3px] rounded-full bg-[#6b2cf5]" />}</button>
            ))}
          </nav>
          <button onClick={() => setMenu(true)} aria-label={tr("القائمة", "Menu")} className="flex h-11 w-11 items-center justify-center @3xl:hidden"><Menu /></button>
        </header>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={route + locale} initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.32 }}>
            {route === "home" && (
              <>
                <section className="relative h-[560px] overflow-hidden @3xl:h-[620px]">
                  <motion.div style={{ y: slow }} className="absolute inset-x-0 -top-20 bottom-0"><Image src="/3d/v3/brand-identity/08.webp" alt="" fill sizes="1200px" priority className="object-cover object-[50%_30%]" /></motion.div>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#12062f] from-15% via-[#1b0a4a]/75 via-50% to-transparent to-85%" />
                  <div className="absolute inset-x-5 bottom-9 text-white @3xl:inset-x-10 @3xl:bottom-12">
                    <h1 className="display max-w-[14ch] text-[40px] font-semibold @3xl:text-[68px]">{tr("نصمّم. نطوّر. نؤتمت.", "Design. Develop. Automate.")}</h1>
                    <p className="mt-4 max-w-md text-[16px] leading-relaxed">{tr("نحوّل الأفكار إلى تجارب رقمية وحلول تقنية تصنع الفرق.", "We turn ideas into digital products and technical solutions that make a difference.")}</p>
                    <button onClick={() => go("work")} className="mt-6 h-12 rounded-full bg-white px-6 text-[15px] font-semibold text-[#121017] transition-transform hover:-translate-y-0.5">{tr("شاهد أعمالنا", "See our work")}</button>
                  </div>
                </section>
                <section className="grid gap-8 px-5 py-14 @3xl:grid-cols-3 @3xl:px-10 @3xl:py-20">
                  {[[PenTool, tr("نصمّم", "Design"), tr("هوية بصرية وواجهات يتذكرها عميلك.", "Identities and interfaces your customers remember.")], [Code, tr("نطوّر", "Develop"), tr("مواقع ومتاجر سريعة على كل الشاشات.", "Fast websites and stores on every screen.")], [Workflow, tr("نؤتمت", "Automate"), tr("ذكاء اصطناعي ينجز المهام المتكررة عنك.", "AI that takes the repetitive work off your hands.")]].map(([I, h, d], i) => {
                    const Icon = I as typeof Code;
                    return <motion.div key={i} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}><Icon size={30} strokeWidth={1.5} className="text-[#6b2cf5]" /><h2 className="mt-4 text-[20px] font-semibold">{h as string}</h2><p className="mt-1.5 text-[15.5px] leading-relaxed opacity-80">{d as string}</p></motion.div>;
                  })}
                </section>
              </>
            )}
            {route === "work" && (
              <section className="px-5 pb-16 pt-8 @3xl:px-10">
                <h1 className="display text-[38px] font-semibold @3xl:text-[56px]">{tr("أعمالنا", "Our work")}</h1>
                <div className="mt-7 flex flex-col gap-3 @3xl:h-[470px] @3xl:flex-row">
                  {WORK.map((w, i) => (
                    <button key={w.id} onClick={() => setOpen(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)} aria-expanded={open === i} className="relative overflow-hidden rounded-[26px] text-start text-white transition-[flex-grow,height] duration-700 ease-[cubic-bezier(.16,1,.3,1)] @3xl:!h-auto @3xl:basis-0" style={{ flexGrow: open === i ? 4 : 1, height: open === i ? 330 : 96 }}>
                      <Image src={w.img} alt="" fill sizes="800px" className="object-cover" />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/85 to-black/10" />
                      <span className="absolute inset-x-5 bottom-5"><span className="block text-[20px] font-semibold">{p(w.name)}</span><span className="text-[14px]">{p(w.place)}</span><span className={cx("block max-w-sm overflow-hidden text-[14.5px] leading-relaxed transition-all duration-500", open === i ? "mt-2 max-h-24 opacity-100" : "max-h-0 opacity-0")}>{p(w.note)}</span></span>
                    </button>
                  ))}
                </div>
              </section>
            )}
            {route === "about" && (
              <section className="grid gap-9 px-5 pb-16 pt-8 @3xl:grid-cols-2 @3xl:items-center @3xl:px-10 @3xl:pt-12">
                <Image src="/3d/v3/website-development/08.webp" alt="" width={900} height={720} className="aspect-[4/3] w-full rounded-[28px] object-cover" />
                <div><h1 className="display text-[38px] font-semibold @3xl:text-[52px]">{tr("فريق واحد لكل شي رقمي", "One team for everything digital")}</h1><p className="mt-5 text-[17px] leading-relaxed opacity-85">{tr("تجمع نوفكس التصميم والتطوير والذكاء الاصطناعي في مكان واحد، حتى لا تضيع فكرتك بين أكثر من جهة. باقات واضحة، أسعار معلنة، وطلب تتابعه خطوة بخطوة من حسابك.", "NOVIX brings design, development and AI together, so your idea doesn't get lost between agencies. Clear packages, public prices, and an order you can follow step by step from your account.")}</p><button onClick={() => go("contact")} className="mt-7 h-12 rounded-full px-6 text-[15px] font-semibold text-white" style={{ background: INK }}>{tr("ابدأ مشروعك", "Start your project")}</button></div>
              </section>
            )}
            {route === "contact" && (
              <section className="mx-auto max-w-xl px-5 pb-16 pt-8">
                <h1 className="display text-[38px] font-semibold @3xl:text-[52px]">{tr("تواصل معنا", "Contact us")}</h1>
                {state === "sent" ? (
                  <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="mt-7 rounded-[26px] bg-[#f1ecff] p-7"><p className="text-[19px] font-semibold">{tr(`شكراً ${f.name}، وصلتنا رسالتك`, `Thanks ${f.name}, we got your message`)}</p><p className="mt-2 text-[15px] leading-relaxed">{tr("في موقعك الحقيقي توصل الرسالة إلى بريدك. هنا تجربة، وما أُرسل شي.", "On your real site this lands in your inbox. This is a demo, so nothing was sent.")}</p><button onClick={() => { setState("idle"); setF({ name: "", email: "", msg: "" }); }} className="mt-4 text-[15px] font-medium underline underline-offset-4">{tr("أرسل رسالة ثانية", "Send another")}</button></motion.div>
                ) : (
                  <form onSubmit={send} noValidate className="mt-7 flex flex-col gap-4">
                    {([["name", tr("الاسم", "Name"), !f.name.trim(), tr("اكتب اسمك", "Enter your name")], ["email", tr("البريد الإلكتروني", "Email"), !mailOk, tr("اكتب بريداً صحيحاً، مثل name@mail.com", "Enter a valid email, like name@mail.com")]] as const).map(([k, l, wrong, hint]) => (
                      <label key={k} className="flex flex-col gap-1.5 text-[14.5px] font-medium">{l}<input className={input} dir={k === "email" ? "ltr" : undefined} type={k === "email" ? "email" : "text"} aria-invalid={state === "bad" && wrong} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />{state === "bad" && wrong && <span role="alert" className="text-[13px] font-normal text-bad">{hint}</span>}</label>
                    ))}
                    <label className="flex flex-col gap-1.5 text-[14.5px] font-medium">{tr("رسالتك", "Message")}<textarea className={cx(input, "h-28 py-3")} value={f.msg} onChange={(e) => setF({ ...f, msg: e.target.value })} />{state === "bad" && !f.msg.trim() && <span role="alert" className="text-[13px] font-normal text-bad">{tr("اكتب رسالتك", "Write a message")}</span>}</label>
                    <button className="h-12 rounded-full text-[15px] font-semibold text-white" style={{ background: "#6b2cf5" }}>{tr("أرسل", "Send")}</button>
                  </form>
                )}
              </section>
            )}
            {route === "lost" && (
              <section className="flex min-h-[520px] flex-col items-center justify-center px-6 text-center">
                <motion.p animate={{ rotate: [0, -5, 5, 0] }} transition={{ duration: 3, repeat: Infinity }} className="display num text-[120px] font-semibold leading-none text-[#6b2cf5] @3xl:text-[190px]">404</motion.p>
                <h1 className="mt-4 text-[22px] font-semibold">{tr("هذه الصفحة ما انبنت بعد", "This page hasn't been built yet")}</h1>
                <button onClick={() => go("home")} className="mt-6 h-12 rounded-full px-6 text-[15px] font-semibold text-white" style={{ background: INK }}>{tr("ارجع للرئيسية", "Back to home")}</button>
              </section>
            )}
          </motion.div>
        </AnimatePresence>

        <footer className="px-5 pb-24 pt-10 text-white @3xl:px-10 @3xl:pb-10" style={{ background: INK }}>
          <div className="flex flex-col gap-6 @3xl:flex-row @3xl:items-center @3xl:justify-between">
            <Word ink="#fff" x="#8f5cff" className="text-[22px]" />
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-[14.5px]">{NAV.slice(1).map(([k, n]) => <button key={k} onClick={() => go(k)} className="py-1 hover:underline">{n}</button>)}<button onClick={() => go("lost")} className="inline-flex items-center gap-1 py-1 hover:underline">{tr("جرّب صفحة 404", "Try the 404 page")} <ArrowUpRight size={15} className="flip-rtl" /></button></div>
            <div className="flex gap-2">{[Camera, AtSign].map((I, i) => <button key={i} aria-label={i ? "X" : "Instagram"} onClick={() => toast(tr("في موقعك يفتح حسابك", "On your site this opens your profile"))} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/12 transition-colors hover:bg-white/25"><I size={18} /></button>)}</div>
          </div>
        </footer>
      </div>
    </Page>
  );
}
