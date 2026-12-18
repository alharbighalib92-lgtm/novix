"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Calendar, Check, CheckCheck, FileText, MapPin, Menu, Search, Send, ShoppingBag, Ticket, Truck } from "lucide-react";
import { useT } from "@/lib/use-t";
import type { Project } from "@/lib/types";
import { cx } from "@/lib/format";

/*
 * Code-built screen mockups for the portfolio. Each one is drawn on a fixed
 * 640×420 canvas and scaled to fit its container, so text stays crisp at any size.
 * They are illustrations of the kind of product delivered, not screenshots.
 */

const W = 640;
const H = 420;
const ease = [0.16, 1, 0.3, 1] as const;

type C = Project["colors"];
type MockProps = { c: C; on: boolean; tx: (en: string, ar: string) => string };

function useTx() {
  const { locale } = useT();
  return { locale, tx: (en: string, ar: string) => (locale === "ar" ? ar : en) };
}

/** Scales a fixed-size canvas to its container's width. */
function Canvas({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setS(e.contentRect.width / W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }} dir="ltr">
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: W, height: H, transform: `scale(${s})` }}>
        {children}
      </div>
    </div>
  );
}

const STAGES: Record<Project["stage"], string> = {
  lav: "bg-lav",
  ink: "bg-ink",
  mist: "bg-mist",
};

/** The full portfolio visual: a colored stage, gentle scroll parallax, and the project's mockup. */
export function ProjectVisual({ project, className, tall = false }: { project: Project; className?: string; tall?: boolean }) {
  const { locale, tx } = useTx();
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, { once: true, amount: 0.35 });
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [28, -28]);
  const Mock = MOCKS[project.kind];
  return (
    <div
      ref={ref}
      className={cx("relative flex items-center justify-center overflow-hidden", STAGES[project.stage], tall ? "px-[6%] py-[12%]" : "px-[7%] py-[7%]", className)}
      role="img"
      aria-label={`${project.client}: ${project.title[locale]}`}
    >
      <motion.div className="w-full" style={{ y }} aria-hidden="true">
        <div className="transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.025]">
          <Canvas>
            <div dir={locale === "ar" ? "rtl" : "ltr"} className="h-full w-full">
              <Mock c={project.colors} on={on} tx={tx} />
            </div>
          </Canvas>
        </div>
      </motion.div>
    </div>
  );
}

/* ---------- frames ---------- */

function Browser({ url, children, className }: { url: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cx("absolute overflow-hidden rounded-[14px] bg-white shadow-[0_30px_60px_-20px_rgba(0,0,0,0.35)] ring-1 ring-black/5", className)}>
      <div className="flex h-8 items-center gap-1.5 border-b border-black/5 bg-[#f6f6f8] px-3" dir="ltr">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        <span className="mx-auto rounded-md bg-white px-10 py-0.5 text-[10px] text-black/65 ring-1 ring-black/5">{url}</span>
      </div>
      <div className="relative h-[calc(100%-2rem)]">{children}</div>
    </div>
  );
}

function Phone({ children, className, bg = "#fff" }: { children: React.ReactNode; className?: string; bg?: string }) {
  return (
    <div className={cx("absolute rounded-[34px] bg-[#111] p-[7px] shadow-[0_30px_60px_-18px_rgba(0,0,0,0.45)]", className)}>
      <div className="relative h-full w-full overflow-hidden rounded-[28px]" style={{ background: bg }}>
        <div className="absolute left-1/2 top-2 z-20 h-[18px] w-[72px] -translate-x-1/2 rounded-full bg-[#111]" />
        {children}
      </div>
    </div>
  );
}

/* ---------- 1. Store ---------- */

function StoreMock({ c, on, tx }: MockProps) {
  const [cart, setCart] = useState(0);
  const [toast, setToast] = useState(false);
  useEffect(() => {
    if (!on) return;
    const a = setTimeout(() => { setCart(1); setToast(true); }, 1100);
    const b = setTimeout(() => setToast(false), 3200);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [on]);
  const products = [
    { n: tx("Yirgacheffe", "يرغاتشيفي"), p: "68", hue: c.accent },
    { n: tx("Huila", "هويلا"), p: "62", hue: c.fg },
    { n: tx("Sidamo", "سيدامو"), p: "74", hue: "#7A8B5B" },
  ];
  return (
    <>
      <Browser url="qamra.coffee" className="left-0 top-0 h-[400px] w-[520px]">
        <div className="h-full" style={{ background: c.bg, color: c.fg }}>
          <div className="flex items-center justify-between px-6 py-3.5">
            <span className="text-[17px] font-bold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>{tx("Qamra", "قمرة")}</span>
            <div className="flex gap-4 text-[10.5px] opacity-70">
              <span>{tx("Shop", "المتجر")}</span><span>{tx("Subscriptions", "الاشتراكات")}</span><span>{tx("Our story", "قصتنا")}</span>
            </div>
            <div className="flex items-center gap-3">
              <Search size={14} />
              <span className="relative">
                <ShoppingBag size={15} />
                <AnimatePresence>
                  {cart > 0 && (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}
                      className="absolute -right-2 -top-2 flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px] font-bold text-white" style={{ background: c.accent }}>
                      {cart}
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
            </div>
          </div>
          <div className="mx-6 flex h-[136px] items-center justify-between overflow-hidden rounded-2xl px-6" style={{ background: c.soft }}>
            <div className="max-w-[220px]">
              <p className="text-[22px] font-bold leading-[1.05]" style={{ fontFamily: "var(--font-display)" }}>{tx("Roasted this week.", "تحميص هذا الأسبوع.")}</p>
              <p className="mt-2 text-[10.5px] opacity-70">{tx("Delivered across Riyadh the same day.", "توصيل في نفس اليوم داخل الرياض.")}</p>
              <span className="mt-3 inline-block rounded-full px-3.5 py-1.5 text-[10px] font-semibold text-white" style={{ background: c.fg }}>{tx("Shop beans", "تسوّق البن")}</span>
            </div>
            <motion.div className="relative h-[110px] w-[86px]" initial={{ y: 30, rotate: -8, opacity: 0 }} animate={on ? { y: 0, rotate: -4, opacity: 1 } : {}} transition={{ duration: 0.9, ease }}>
              <Bag hue={c.accent} label={tx("QAMRA", "قمرة")} />
            </motion.div>
          </div>
          <div className="mx-6 mt-4 grid grid-cols-3 gap-3">
            {products.map((pr, i) => (
              <motion.div key={pr.n} className="rounded-xl bg-white/70 p-2.5" initial={{ opacity: 0, y: 14 }} animate={on ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.2 + i * 0.1, duration: 0.6, ease }}>
                <div className="flex h-[70px] items-center justify-center rounded-lg" style={{ background: c.soft }}>
                  <div className="h-[54px] w-[40px]"><Bag hue={pr.hue} label="" small /></div>
                </div>
                <p className="mt-2 text-[10.5px] font-semibold">{pr.n}</p>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-[10px] opacity-70">{tx("SAR", "ر.س")} {pr.p}</span>
                  <motion.span
                    className="rounded-full px-2 py-0.5 text-[9px] font-semibold text-white"
                    style={{ background: i === 0 ? c.accent : c.fg }}
                    animate={on && i === 0 ? { scale: [1, 0.86, 1.08, 1] } : {}}
                    transition={{ delay: 0.95, duration: 0.45 }}
                  >
                    + {tx("Add", "أضف")}
                  </motion.span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </Browser>
      <Phone className="right-0 top-[86px] h-[320px] w-[156px]" bg={c.bg}>
        <div className="px-3 pt-8" style={{ color: c.fg }}>
          <p className="text-[11px] font-bold">{tx("Checkout", "إتمام الطلب")}</p>
          <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-white/80 p-2">
            <div className="h-8 w-6"><Bag hue={c.accent} label="" small /></div>
            <div className="text-[8.5px]"><p className="font-semibold">{products[0].n}</p><p className="opacity-75">250g · {tx("SAR", "ر.س")} 68</p></div>
          </div>
          <p className="mt-3 text-[8.5px] opacity-75">{tx("Pay with", "ادفع عبر")}</p>
          <div className="mt-1.5 flex flex-col gap-1.5">
            <span className="rounded-lg bg-black py-1.5 text-center text-[9px] font-semibold text-white">Apple Pay</span>
            <span className="rounded-lg border border-black/10 bg-white py-1.5 text-center text-[9px] font-semibold">{tx("mada", "مدى")}</span>
          </div>
          <div className="mt-3 flex items-center gap-1.5 rounded-lg p-2 text-[8.5px]" style={{ background: c.soft }}>
            <Truck size={11} /> {tx("Arrives today, 4–6 pm", "يصلك اليوم ٤–٦ مساءً")}
          </div>
          <span className="mt-3 block rounded-full py-2 text-center text-[9.5px] font-semibold text-white" style={{ background: c.accent }}>{tx("Place order", "أكّد الطلب")}</span>
        </div>
      </Phone>
      <AnimatePresence>
        {toast && (
          <motion.div className="absolute left-[150px] top-[52px] flex items-center gap-2 rounded-full bg-[#111] px-3.5 py-2 text-[10.5px] text-white shadow-lg"
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <Check size={12} style={{ color: c.accent }} /> {tx("Added to cart", "أُضيف إلى السلة")}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Bag({ hue, label, small = false }: { hue: string; label: string; small?: boolean }) {
  return (
    <svg viewBox="0 0 60 80" className="h-full w-full" aria-hidden="true">
      <path d="M8 14 L52 14 L56 76 Q56 79 53 79 L7 79 Q4 79 4 76 Z" fill={hue} />
      <path d="M8 14 L14 4 L46 4 L52 14 Z" fill={hue} opacity="0.75" />
      <rect x="14" y="34" width="32" height={small ? 18 : 22} rx="3" fill="#fff" opacity="0.92" />
      {label && <text x="30" y="49" textAnchor="middle" fontSize="7" fontWeight="700" fill={hue}>{label}</text>}
    </svg>
  );
}

/* ---------- 2. Chat assistant ---------- */

function ChatMock({ c, on, tx }: MockProps) {
  const [played, setStep] = useState(0);
  const reduce = useReducedMotion();
  const step = reduce && on ? 6 : played;
  useEffect(() => {
    if (!on || reduce) return;
    const times = [300, 1100, 2000, 2900, 3700, 4500];
    const ids = times.map((t, i) => setTimeout(() => setStep(i + 1), t));
    return () => ids.forEach(clearTimeout);
  }, [on, reduce]);
  const bubble = (mine: boolean, children: React.ReactNode, key: string) => (
    <motion.div key={key} layout initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.35, ease }}
      className={cx("max-w-[82%] rounded-2xl px-3 py-2 text-[10px] leading-snug shadow-sm", mine ? "self-end rounded-ee-md bg-[#DCF8C6] text-[#111]" : "self-start rounded-es-md bg-white text-[#111]")}>
      {children}
    </motion.div>
  );
  return (
    <>
      <div className="absolute left-[18px] top-[64px] w-[178px] rounded-2xl bg-white p-4 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.5)]">
        <p className="text-[10px] text-black/65">{tx("Handled by the assistant", "تمت معالجته بواسطة المساعد")}</p>
        <div className="mt-2 flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full" style={{ background: c.soft, color: c.bg }}><Truck size={14} /></span>
          <p className="text-[12px] font-semibold text-[#111]">{tx("Tracking request", "استفسار تتبع")}</p>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/5">
          <motion.div className="h-full rounded-full" style={{ background: c.accent }} initial={{ width: "0%" }} animate={on ? { width: "100%" } : {}} transition={{ duration: 3.6, ease: "linear" }} />
        </div>
        <p className="mt-2 text-[9.5px] text-black/65">{tx("No staff time needed", "دون تدخل الموظفين")}</p>
      </div>
      <Phone className="left-1/2 top-0 h-[420px] w-[214px] -translate-x-1/2" bg="#ECE5DD">
        <div className="flex items-center gap-2 px-3 pb-2 pt-8 text-white" style={{ background: c.bg }}>
          <span className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold" style={{ background: c.accent, color: c.bg }}>D</span>
          <div>
            <p className="text-[10.5px] font-semibold">{tx("Darb Assistant", "مساعد درب")}</p>
            <p className="text-[8.5px] opacity-70">{step > 1 && step < 3 ? tx("typing…", "يكتب…") : tx("online", "متصل")}</p>
          </div>
        </div>
        <div className="flex h-[320px] flex-col justify-end gap-2 overflow-hidden p-3">
          <AnimatePresence initial={false}>
            {step >= 1 && bubble(true, tx("Where is my shipment DRB-2291?", "وين شحنتي DRB-2291؟"), "q1")}
            {step === 2 && (
              <motion.div key="typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex gap-1 self-start rounded-2xl bg-white px-3 py-2.5">
                {[0, 1, 2].map((i) => <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-black/35" animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.12 }} />)}
              </motion.div>
            )}
            {step >= 3 && bubble(false, (
              <>
                {tx("It's out for delivery in Riyadh. Expected today, 4–6 pm.", "شحنتك خرجت للتوصيل في الرياض، متوقع وصولها اليوم ٤–٦ مساءً.")}
                <span className="mt-2 block rounded-lg p-2" style={{ background: c.soft }}>
                  <span className="flex items-center justify-between text-[8.5px] font-semibold" style={{ color: c.bg }}>
                    <span>DRB-2291</span><span className="flex items-center gap-1"><MapPin size={9} />{tx("Riyadh", "الرياض")}</span>
                  </span>
                  <span className="mt-1.5 flex gap-1">
                    {[1, 1, 1, 0].map((f, i) => <span key={i} className="h-1 flex-1 rounded-full" style={{ background: f ? c.bg : "rgba(0,0,0,0.12)" }} />)}
                  </span>
                </span>
              </>
            ), "a1")}
            {step >= 4 && bubble(true, tx("Can I change the address?", "أقدر أغيّر العنوان؟"), "q2")}
            {step >= 5 && bubble(false, tx("Sure. Connecting you with Noura from our team now.", "أكيد. أحوّلك الآن إلى نورة من فريقنا.") , "a2")}
          </AnimatePresence>
        </div>
        <div className="absolute inset-x-2 bottom-2 flex items-center gap-1.5">
          <span className="flex-1 rounded-full bg-white px-3 py-1.5 text-[9px] text-black/60">{tx("Message", "رسالة")}</span>
          <span className="flex h-6 w-6 items-center justify-center rounded-full text-white" style={{ background: c.bg }}><Send size={11} className="flip-rtl" /></span>
        </div>
      </Phone>
      <motion.div className="absolute right-[18px] top-[230px] w-[170px] rounded-2xl p-4 text-white shadow-[0_20px_50px_-20px_rgba(0,0,0,0.5)]" style={{ background: c.bg }}
        initial={{ opacity: 0, x: 20 }} animate={step >= 5 ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.5, ease }}>
        <p className="text-[9.5px] opacity-70">{tx("Handed to a person", "تحويل إلى موظف")}</p>
        <p className="mt-1 text-[12px] font-semibold">{tx("Address change", "تغيير العنوان")}</p>
        <p className="mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold" style={{ background: c.accent, color: c.bg }}>{tx("With full context", "مع سياق المحادثة")}</p>
      </motion.div>
    </>
  );
}

/* ---------- 3. Editorial website ---------- */

function SiteMock({ c, on, tx }: MockProps) {
  const [slot, setSlot] = useState<number | null>(null);
  useEffect(() => {
    if (!on) return;
    const id = setTimeout(() => setSlot(1), 1500);
    return () => clearTimeout(id);
  }, [on]);
  return (
    <Browser url="rawaa.studio" className="inset-0">
      <div className="h-full" style={{ background: c.bg, color: c.fg }}>
        <div className="flex items-center justify-between px-7 py-4 text-[10.5px]">
          <span className="text-[14px] font-semibold tracking-[0.2em]">RAWAA</span>
          <div className="flex gap-5 opacity-70"><span>{tx("Projects", "المشاريع")}</span><span>{tx("Studio", "الاستوديو")}</span><span>{tx("Journal", "المدونة")}</span></div>
          <Menu size={14} />
        </div>
        <div className="grid grid-cols-[1.05fr_1fr] gap-6 px-7 pt-2">
          <div>
            <motion.p className="text-[36px] font-medium leading-[1.02]" style={{ fontFamily: "var(--font-display)", letterSpacing: "-0.03em" }}
              initial={{ opacity: 0, y: 16 }} animate={on ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, ease }}>
              {tx("Spaces that feel like home.", "مساحات تشبه البيت.")}
            </motion.p>
            <p className="mt-3 max-w-[230px] text-[10.5px] leading-relaxed opacity-70">{tx("Residential and hospitality interiors in Riyadh and Jeddah.", "تصميم داخلي سكني وضيافة في الرياض وجدة.")}</p>
            <span className="mt-5 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[10px] font-semibold text-white" style={{ background: c.fg }}>
              <Calendar size={11} /> {tx("Book a consultation", "احجز استشارة")}
            </span>
          </div>
          <div className="grid h-[238px] grid-cols-2 grid-rows-2 gap-2.5">
            <Room tone={c.accent} className="row-span-2" arch delay={0.1} on={on} />
            <Room tone={c.soft} delay={0.2} on={on} />
            <Room tone={c.fg} delay={0.3} on={on} lamp />
          </div>
        </div>
        <motion.div className="absolute bottom-6 rounded-2xl bg-white p-3.5 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.35)] ltr:left-7 rtl:right-7"
          initial={{ opacity: 0, y: 24 }} animate={on ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.7, duration: 0.6, ease }}>
          <p className="text-[10px] font-semibold">{tx("Pick a time · Sunday", "اختر موعداً · الأحد")}</p>
          <div className="mt-2 flex gap-1.5">
            {["10:00", "12:30", "15:00", "17:30"].map((tm, i) => (
              <span key={tm} className="rounded-lg px-2.5 py-1 text-[9.5px] transition-colors duration-500" style={slot === i ? { background: c.fg, color: "#fff" } : { background: c.bg }}>
                {tm}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </Browser>
  );
}

function Room({ tone, className, arch, lamp, delay, on }: { tone: string; className?: string; arch?: boolean; lamp?: boolean; delay: number; on: boolean }) {
  return (
    <motion.div className={cx("relative overflow-hidden rounded-xl", className)} style={{ background: tone }}
      initial={{ clipPath: "inset(100% 0 0 0)" }} animate={on ? { clipPath: "inset(0% 0 0 0)" } : {}} transition={{ delay, duration: 0.9, ease }}>
      {arch && <div className="absolute bottom-0 left-1/2 h-[70%] w-[58%] -translate-x-1/2 rounded-t-full bg-white/25" />}
      {arch && <div className="absolute bottom-[10%] left-[18%] h-[14%] w-[64%] rounded-md bg-black/20" />}
      {lamp && <><div className="absolute left-1/2 top-[18%] h-[22%] w-[30%] -translate-x-1/2 rounded-t-full bg-white/70" /><div className="absolute left-1/2 top-[40%] h-[40%] w-px -translate-x-1/2 bg-white/50" /></>}
      {!arch && !lamp && <div className="absolute bottom-[14%] left-[14%] h-[30%] w-[72%] rounded-lg bg-white/50" />}
    </motion.div>
  );
}

/* ---------- 4. Brand board ---------- */

function BrandMock({ c, on, tx }: MockProps) {
  const tile = (i: number, cls: string, children: React.ReactNode, style?: React.CSSProperties) => (
    <motion.div className={cx("absolute overflow-hidden rounded-2xl", cls)} style={style}
      initial={{ opacity: 0, scale: 0.94 }} animate={on ? { opacity: 1, scale: 1 } : {}} transition={{ delay: i * 0.1, duration: 0.6, ease }}>
      {children}
    </motion.div>
  );
  const swatches = [c.fg, c.accent, c.soft, "#FFFFFF"];
  return (
    <>
      {tile(0, "left-0 top-0 h-[260px] w-[300px] flex flex-col items-center justify-center", (
        <>
          <svg viewBox="0 0 64 64" className="h-[92px] w-[92px]" aria-hidden="true">
            <motion.path d="M32 56 C32 40 32 30 32 22" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" initial={{ pathLength: 0 }} animate={on ? { pathLength: 1 } : {}} transition={{ delay: 0.3, duration: 0.8 }} />
            <motion.path d="M32 30 C20 30 12 22 12 10 C24 10 32 18 32 30 Z" fill={c.accent} initial={{ scale: 0, originX: "32px", originY: "30px" }} animate={on ? { scale: 1 } : {}} transition={{ delay: 0.9, type: "spring", stiffness: 200, damping: 12 }} />
            <motion.path d="M32 38 C44 38 52 30 52 18 C40 18 32 26 32 38 Z" fill="#fff" initial={{ scale: 0 }} animate={on ? { scale: 1 } : {}} transition={{ delay: 1.1, type: "spring", stiffness: 200, damping: 12 }} />
          </svg>
          <p className="mt-3 text-[28px] font-semibold tracking-tight text-white" style={{ fontFamily: "var(--font-display)" }}>{tx("nabta", "نبتة")}</p>
          <p className="mt-1 text-[10px] text-white/70">{tx("Family clinics", "عيادات العائلة")}</p>
        </>
      ), { background: c.fg })}
      {tile(1, "left-[314px] top-0 h-[124px] w-[326px] grid grid-cols-4 gap-0", (
        swatches.map((s) => (
          <div key={s} className="flex flex-col justify-end p-2.5" style={{ background: s, color: s === "#FFFFFF" || s === c.soft ? c.fg : "#fff" }}>
            <span className="text-[9px] font-semibold uppercase">{s}</span>
          </div>
        ))
      ), { boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.06)" })}
      {tile(2, "left-[314px] top-[136px] h-[124px] w-[156px] p-4", (
        <>
          <p className="text-[46px] font-semibold leading-none" style={{ fontFamily: "var(--font-display)" }}>Aa</p>
          <p className="mt-2 text-[9.5px] opacity-75">Readex Pro · 400–700</p>
        </>
      ), { background: "#fff", color: c.fg })}
      {tile(3, "left-[482px] top-[136px] h-[124px] w-[158px] p-4", (
        <>
          <p className="text-[46px] font-semibold leading-none" style={{ fontFamily: "var(--font-readex)" }}>أب</p>
          <p className="mt-2 text-[9.5px] opacity-75">{tx("Arabic display", "العناوين العربية")}</p>
        </>
      ), { background: c.soft, color: c.fg })}
      {tile(4, "left-0 top-[272px] h-[148px] w-[640px] flex items-center gap-4 px-5", (
        <>
          {[tx("Dr. Lama · Pediatrics", "د. لمى · طب الأطفال"), tx("Dr. Saad · Dental", "د. سعد · الأسنان"), tx("Dr. Reem · Family", "د. ريم · طب الأسرة")].map((n, i) => (
            <div key={n} className="flex-1 rounded-xl bg-white p-3.5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="h-7 w-7 rounded-full" style={{ background: i === 0 ? c.accent : c.soft }} />
                <p className="text-[10px] font-semibold" style={{ color: c.fg }}>{n}</p>
              </div>
              <div className="mt-3 flex gap-1.5">
                {["9:00", "11:30", "16:00"].map((t, j) => (
                  <span key={t} className="rounded-md px-1.5 py-0.5 text-[9px]" style={i === 0 && j === 1 ? { background: c.fg, color: "#fff" } : { background: c.bg, color: c.fg }}>{t}</span>
                ))}
              </div>
            </div>
          ))}
        </>
      ), { background: c.bg })}
    </>
  );
}

/* ---------- 5. Automation dashboard ---------- */

function DashMock({ c, on, tx }: MockProps) {
  const bars = [42, 58, 51, 70, 64, 82, 76, 94];
  const rows = [
    { v: tx("Al-Majd Trading", "المجد للتجارة"), a: "12,400" },
    { v: tx("Saqr Supplies", "صقر للتوريدات"), a: "3,860" },
    { v: tx("Nakheel Print", "نخيل للطباعة"), a: "1,215" },
    { v: tx("Wadi Foods", "وادي للأغذية"), a: "8,930" },
  ];
  return (
    <Browser url="app.sanad.finance" className="inset-0">
      <div className="flex h-full" style={{ background: c.bg, color: c.fg }}>
        <div className="flex w-[52px] flex-col items-center gap-4 py-4" style={{ background: c.fg }}>
          <span className="h-6 w-6 rounded-lg" style={{ background: c.accent }} />
          {[0, 1, 2, 3].map((i) => <span key={i} className={cx("h-5 w-5 rounded-md", i === 1 ? "bg-white/90" : "bg-white/20")} />)}
        </div>
        <div className="flex-1 p-5">
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-semibold">{tx("Invoices", "الفواتير")}</p>
            <span className="rounded-full px-3 py-1 text-[9.5px] font-semibold text-white" style={{ background: c.accent }}>{tx("Weekly summary sent", "تم إرسال الملخص الأسبوعي")}</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {[[tx("Received", "مستلمة"), "312"], [tx("Auto-matched", "مطابقة تلقائياً"), "297"], [tx("Needs review", "بحاجة لمراجعة"), "15"]].map(([k, v], i) => (
              <div key={k} className="rounded-xl bg-white p-3">
                <p className="text-[9.5px] opacity-75">{k}</p>
                <p className="mt-1 text-[20px] font-semibold" style={{ fontFamily: "var(--font-display)", color: i === 1 ? c.accent : c.fg }}>{v}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-[1fr_1.15fr] gap-3">
            <div className="rounded-xl bg-white p-3">
              <p className="text-[9.5px] opacity-75">{tx("Processed per week", "المعالجة أسبوعياً")}</p>
              <div className="mt-3 flex h-[150px] items-end gap-1.5" dir="ltr">
                {bars.map((b, i) => (
                  <motion.span key={i} className="flex-1 rounded-t-[4px]" style={{ background: i === bars.length - 1 ? c.accent : c.soft }}
                    initial={{ height: 0 }} animate={on ? { height: `${b}%` } : {}} transition={{ delay: 0.15 + i * 0.07, duration: 0.7, ease }} />
                ))}
              </div>
            </div>
            <div className="rounded-xl bg-white p-3">
              <p className="text-[9.5px] opacity-75">{tx("Latest", "الأحدث")}</p>
              <ul className="mt-2 flex flex-col gap-2">
                {rows.map((r, i) => (
                  <li key={r.v} className="flex items-center gap-2 text-[10px]">
                    <FileText size={12} className="opacity-50" />
                    <span className="flex-1 truncate">{r.v}</span>
                    <span className="opacity-75">{r.a}</span>
                    <motion.span className="flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold"
                      style={i === 2 ? { background: "#FFF2D9", color: "#8A5A00" } : { background: c.soft, color: c.accent }}
                      initial={{ opacity: 0, scale: 0.6 }} animate={on ? { opacity: 1, scale: 1 } : {}} transition={{ delay: 0.9 + i * 0.25, type: "spring", stiffness: 400, damping: 18 }}>
                      {i === 2 ? tx("Review", "مراجعة") : <><CheckCheck size={9} />{tx("Matched", "مطابقة")}</>}
                    </motion.span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Browser>
  );
}

/* ---------- 6. Event landing page ---------- */

function LandingMock({ c, on, tx }: MockProps) {
  const [secs, setSecs] = useState(2 * 86400 + 14 * 3600 + 36 * 60 + 12);
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => setSecs((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [on]);
  const parts = [Math.floor(secs / 86400), Math.floor((secs % 86400) / 3600), Math.floor((secs % 3600) / 60), secs % 60];
  const labels = [tx("days", "يوم"), tx("hrs", "ساعة"), tx("min", "دقيقة"), tx("sec", "ثانية")];
  return (
    <>
      <Browser url="mawj.events" className="left-0 top-[30px] h-[360px] w-[430px]">
        <div className="relative h-full overflow-hidden" style={{ background: c.bg, color: c.fg }}>
          <motion.div className="absolute -right-16 -top-16 h-[260px] w-[260px] rounded-full" style={{ background: c.accent, filter: "blur(2px)" }}
            animate={on ? { scale: [1, 1.08, 1] } : {}} transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }} />
          <div className="absolute -bottom-24 -left-10 h-[220px] w-[220px] rounded-full border-[18px] opacity-40" style={{ borderColor: c.accent }} />
          <div className="relative p-7">
            <p className="text-[10px] tracking-[0.3em] opacity-70">MAWJ · RIYADH</p>
            <p className="mt-5 text-[40px] font-bold leading-[0.95]" style={{ fontFamily: "var(--font-display)" }}>{tx("Opening Night", "ليلة الافتتاح")}</p>
            <p className="mt-3 text-[11px] opacity-75">{tx("Thursday · 9 pm · Boulevard", "الخميس · ٩ مساءً · البوليفارد")}</p>
            <div className="mt-6 flex gap-2" dir="ltr">
              {parts.map((n, i) => (
                <div key={i} className="w-[58px] rounded-xl bg-white/10 py-2 text-center backdrop-blur">
                  <AnimatePresence mode="popLayout">
                    <motion.p key={n} className="text-[20px] font-semibold tabular-nums" initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} transition={{ duration: 0.25 }}>
                      {String(n).padStart(2, "0")}
                    </motion.p>
                  </AnimatePresence>
                  <p className="text-[8.5px] opacity-75">{labels[i]}</p>
                </div>
              ))}
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[11px] font-semibold" style={{ background: c.accent, color: "#fff" }}>
              <Ticket size={13} /> {tx("Get tickets", "احجز تذكرتك")}
            </span>
          </div>
        </div>
      </Browser>
      <Phone className="right-[8px] top-0 h-[420px] w-[206px]" bg="#fff">
        <div className="px-4 pt-9 text-[#111]">
          <p className="text-[12px] font-semibold">{tx("Choose tickets", "اختر التذاكر")}</p>
          {[[tx("General", "عام"), "150", 2], [tx("VIP lounge", "صالة VIP"), "450", 0]].map(([n, p, q], i) => (
            <div key={i} className="mt-3 flex items-center justify-between rounded-xl border border-black/10 p-3">
              <div><p className="text-[10.5px] font-semibold">{n}</p><p className="text-[9.5px] text-black/65">{tx("SAR", "ر.س")} {p}</p></div>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-black/15">−</span>
                <span className="w-3 text-center font-semibold">{q}</span>
                <span className="flex h-5 w-5 items-center justify-center rounded-full text-white" style={{ background: c.bg }}>+</span>
              </div>
            </div>
          ))}
          <div className="mt-4 flex justify-between border-t border-black/10 pt-3 text-[10.5px]">
            <span className="text-black/55">{tx("Total", "الإجمالي")}</span><span className="font-semibold">{tx("SAR", "ر.س")} 300</span>
          </div>
          <span className="mt-4 block rounded-full py-2.5 text-center text-[11px] font-semibold text-white" style={{ background: c.accent }}>{tx("Pay now", "ادفع الآن")}</span>
          <motion.div className="mt-4 rounded-xl p-3 text-white" style={{ background: c.bg }} initial={{ opacity: 0, y: 16 }} animate={on ? { opacity: 1, y: 0 } : {}} transition={{ delay: 1.2, duration: 0.5, ease }}>
            <p className="text-[9px] opacity-75">{tx("Your e-ticket", "تذكرتك الإلكترونية")}</p>
            <div className="mt-1.5 flex items-center justify-between">
              <p className="text-[11px] font-semibold">2 × {tx("General", "عام")}</p>
              <div className="grid h-8 w-8 grid-cols-4 gap-px bg-white p-0.5">
                {Array.from({ length: 16 }).map((_, i) => <span key={i} className={(i * 7) % 3 ? "bg-black" : "bg-white"} />)}
              </div>
            </div>
          </motion.div>
        </div>
      </Phone>
    </>
  );
}

const MOCKS: Record<Project["kind"], (p: MockProps) => React.ReactNode> = {
  store: StoreMock,
  chat: ChatMock,
  site: SiteMock,
  brand: BrandMock,
  dashboard: DashMock,
  landing: LandingMock,
};
