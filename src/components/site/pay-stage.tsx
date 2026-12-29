"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, ChevronLeft, ChevronRight, Landmark } from "lucide-react";
import { Logo, Mark } from "./logo";
import { cx } from "@/lib/format";

export type PayKey = "wallet" | "card" | "applepay" | "tabby" | "tamara" | "transfer";

export interface PayOption {
  key: PayKey;
  title: string;
  /** Under the card: what happens with this choice. */
  note: React.ReactNode;
  /** False when this way can't be used right now (shown with `badge`). */
  ready: boolean;
  badge?: string;
}

export function AppleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 17 20" className={className} aria-hidden="true" fill="currentColor">
      <path d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.6 4.8 2 5.8 1.1 7.4c-1.9 3.2-.5 8 1.3 10.6.9 1.3 2 2.7 3.3 2.7 1.3-.1 1.8-.9 3.4-.9s2 .9 3.4.8c1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-3-4.4ZM11.5 3c.7-.9 1.2-2 1.1-3.2-1 .1-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.1.1 2.3-.6 3-1.5Z" />
    </svg>
  );
}

function Chip() {
  return (
    <svg viewBox="0 0 40 30" className="h-[26px] w-[34px]" aria-hidden="true">
      <defs>
        <linearGradient id="pchip" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e7b0" />
          <stop offset=".5" stopColor="#c9a64e" />
          <stop offset="1" stopColor="#f1d98a" />
        </linearGradient>
      </defs>
      <rect x=".5" y=".5" width="39" height="29" rx="6" fill="url(#pchip)" />
      <path d="M.5 11h12m15 0h12M.5 19h12m15 0h12M12.5.5v29m15-29v29" stroke="#8a6a1f" strokeOpacity=".45" fill="none" />
    </svg>
  );
}

/** The face of each payment card. */
function Face({ k, balance }: { k: PayKey; balance: string }) {
  if (k === "wallet")
    return (
      <span className="relative flex h-full flex-col justify-between overflow-hidden rounded-[20px] bg-black p-5 text-white">
        <span className="absolute -end-10 -top-14 h-44 w-44 rounded-full bg-violet blur-[50px]" />
        <span className="absolute -bottom-16 -start-10 h-40 w-40 rounded-full bg-[#2d0f8f] blur-[50px]" />
        <svg viewBox="0 0 100 100" className="absolute -end-6 top-1/2 h-[150%] -translate-y-1/2 opacity-[.13]" aria-hidden="true">
          <path d="M10 10 90 90M90 10 10 90" stroke="#fff" strokeWidth="9" strokeLinecap="square" />
        </svg>
        <span className="relative flex items-center justify-between">
          <Logo inverse className="text-[17px]" />
          <span className="rounded-full border border-white/30 px-2 py-0.5 text-[10px] tracking-[.18em]">WALLET</span>
        </span>
        <span className="relative">
          <span className="block text-[11px] text-white/60">Balance</span>
          <span className="display num block text-[26px] font-semibold leading-tight" dir="ltr">{balance}</span>
        </span>
      </span>
    );
  if (k === "card")
    return (
      <span className="relative flex h-full flex-col justify-between overflow-hidden rounded-[20px] p-5 text-[#2a2a33]" style={{ background: "linear-gradient(135deg,#f4f4f7 0%,#c9cbd4 38%,#eef0f5 58%,#aeb1bd 100%)" }}>
        <span className="absolute inset-0 opacity-60 mix-blend-overlay" style={{ background: "repeating-linear-gradient(115deg,transparent 0 3px,rgba(255,255,255,.35) 3px 4px)" }} />
        <span className="relative flex items-center justify-between">
          <Chip />
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M8.5 7.5a6 6 0 0 1 0 9M12 5a9.5 9.5 0 0 1 0 14M15.5 2.5a13 13 0 0 1 0 19" /></svg>
        </span>
        <span className="relative">
          <span className="num block text-[17px] tracking-[.14em]" dir="ltr">•••• •••• •••• ••••</span>
          <span className="mt-1 block text-[11px] font-semibold tracking-wider opacity-70" dir="ltr">MADA · VISA · MASTERCARD</span>
        </span>
      </span>
    );
  if (k === "applepay")
    return (
      <span className="relative flex h-full flex-col items-center justify-center overflow-hidden rounded-[20px] bg-[#111114] text-white" style={{ background: "radial-gradient(120% 90% at 20% 0%,#3a3a44,#111114 60%)" }}>
        <span className="flex items-center gap-1.5 text-[34px] font-semibold" dir="ltr"><AppleMark className="h-9 w-8" /> Pay</span>
        <span className="mt-2 text-[11px] tracking-[.2em] text-white/50">FACE ID · TOUCH ID</span>
      </span>
    );
  if (k === "tabby" || k === "tamara")
    return (
      <span
        className="relative flex h-full flex-col justify-between overflow-hidden rounded-[20px] p-5 text-black"
        style={{ background: k === "tabby" ? "linear-gradient(140deg,#7dffd8 0%,#3bffc1 55%,#1fe0a6 100%)" : "linear-gradient(140deg,#ffd9b8 0%,#f6b4d2 48%,#b9a0f4 100%)" }}
      >
        <span className="flex gap-1.5" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => <span key={i} className={cx("h-2 w-9 rounded-full", i ? "bg-black/20" : "bg-black")} />)}
        </span>
        <span className="block text-[38px] font-bold leading-none tracking-tight" dir="ltr">{k}</span>
      </span>
    );
  return (
    <span className="relative flex h-full flex-col justify-between overflow-hidden rounded-[20px] p-5 text-ink" style={{ background: "linear-gradient(140deg,#f6f2ff 0%,#dccdff 55%,#c2a9ff 100%)" }}>
      <span className="absolute -end-8 -top-8 h-32 w-32 rounded-full bg-white/50 blur-2xl" />
      <span className="relative flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/70 text-violet"><Landmark size={20} /></span>
        <Mark className="h-5 w-5" />
      </span>
      <span className="relative">
        <span className="block text-[11px] text-ink/60">IBAN</span>
        <span className="num block text-[16px] tracking-[.12em]" dir="ltr">SA•• •••• •••• ••••</span>
      </span>
    </span>
  );
}

/** Payment ways as physical cards in a swipeable row: the one in the middle is the one chosen. */
export function PayCards({ options, value, onChange, balance, label }: { options: PayOption[]; value: PayKey; onChange: (k: PayKey) => void; balance: string; label: string }) {
  const row = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const settling = useRef(false);
  const idx = Math.max(0, options.findIndex((o) => o.key === value));

  const center = useCallback(
    (i: number, smooth = true) => {
      const el = row.current?.children[i] as HTMLElement | undefined;
      if (!el || !row.current) return;
      settling.current = true;
      const a = el.getBoundingClientRect();
      const r = row.current.getBoundingClientRect();
      row.current.scrollBy({ left: a.left + a.width / 2 - (r.left + r.width / 2), behavior: smooth && !reduce ? "smooth" : "auto" });
      setTimeout(() => (settling.current = false), 450);
    },
    [reduce],
  );

  useEffect(() => {
    center(idx, false);
    // first placement only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swiping picks whichever card ends up in the middle.
  const idle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onScroll = () => {
    if (idle.current) clearTimeout(idle.current);
    idle.current = setTimeout(settle, 90);
  };
  const settle = () => {
    const r = row.current;
    if (!r || settling.current) return;
    const box = r.getBoundingClientRect();
    const mid = box.left + box.width / 2;
    let best = 0;
    let dist = Infinity;
    Array.from(r.children).forEach((c, i) => {
      const a = (c as HTMLElement).getBoundingClientRect();
      const d = Math.abs(a.left + a.width / 2 - mid);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    if (options[best] && options[best].key !== value) onChange(options[best].key);
  };

  const pick = (i: number) => {
    onChange(options[i].key);
    center(i);
  };

  const sel = options[idx];

  return (
    <div className="min-w-0">
      <div className="flex items-end justify-between gap-3">
        <div aria-live="polite">
          <p className="text-[13px] text-graphite">{label}</p>
          <motion.p key={sel.key} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-[22px] font-semibold">
            {sel.title}
          </motion.p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => pick(Math.max(0, idx - 1))} disabled={idx === 0} aria-label="‹" className="flex h-10 w-10 items-center justify-center rounded-full border border-line transition-colors hover:border-ink disabled:opacity-30">
            <ChevronRight size={18} className="ltr:rotate-180" />
          </button>
          <button type="button" onClick={() => pick(Math.min(options.length - 1, idx + 1))} disabled={idx === options.length - 1} aria-label="›" className="flex h-10 w-10 items-center justify-center rounded-full border border-line transition-colors hover:border-ink disabled:opacity-30">
            <ChevronLeft size={18} className="ltr:rotate-180" />
          </button>
        </div>
      </div>

      <div
        ref={row}
        onScroll={onScroll}
        role="radiogroup"
        aria-label={label}
        className="-mx-2 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[calc(50%-min(150px,39vw))] py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ perspective: "1200px" }}
      >
        {options.map((o, i) => {
          const on = i === idx;
          const off = i - idx;
          return (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={o.title}
              onClick={() => pick(i)}
              className="relative aspect-[1.586] w-[min(300px,78vw)] shrink-0 snap-center rounded-[20px] outline-offset-4 transition-[transform,opacity,filter,box-shadow] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
              style={{
                transform: on ? "translateZ(0) rotateY(0deg) scale(1)" : `scale(.86) rotateY(${off > 0 ? -18 : 18}deg)`,
                opacity: on ? 1 : 0.55,
                filter: on ? "none" : "saturate(.7)",
                boxShadow: on ? "0 30px 60px -24px rgba(76,20,208,.55), 0 12px 24px -12px rgba(0,0,0,.35)" : "0 10px 30px -18px rgba(0,0,0,.4)",
              }}
            >
              <Face k={o.key} balance={balance} />
              {!o.ready && o.badge && (
                <span className="absolute end-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">{o.badge}</span>
              )}
              {on && (
                <motion.span initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} className="absolute -bottom-2.5 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-violet text-white ring-4 ring-paper">
                  <Check size={15} strokeWidth={3} />
                </motion.span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex justify-center gap-1.5" aria-hidden="true">
        {options.map((o, i) => (
          <span key={o.key} className={cx("h-1.5 rounded-full transition-all duration-300", i === idx ? "w-6 bg-ink" : "w-1.5 bg-line")} />
        ))}
      </div>

      <motion.div key={sel.key} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
        {sel.note}
      </motion.div>
    </div>
  );
}

/** A receipt that prints line by line. */
export function Receipt({ rows, total, totalLabel, title, sub }: { rows: { label: string; value: string; tone?: "muted" | "accent" }[]; total: string; totalLabel: string; title: string; sub: string }) {
  const reduce = useReducedMotion();
  const line = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.15 + i * 0.09, duration: 0.4 } });
  return (
    <div className="drop-shadow-[0_18px_30px_rgba(40,16,110,.16)]">
    <motion.div
      initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
      animate={{ clipPath: "inset(0 0 0% 0)" }}
      transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
      className="receipt relative bg-paper px-6 pb-10 pt-6"
    >
      <div className="flex items-center justify-between">
        <Logo className="text-[16px]" />
        <span className="num text-[12px] text-graphite" dir="ltr">{new Date().toLocaleDateString("en-GB")}</span>
      </div>
      <p className="mt-4 text-[17px] font-semibold">{title}</p>
      <p className="text-[13px] text-graphite">{sub}</p>
      <dl className="mt-4 flex flex-col gap-2.5 border-t border-dashed border-line pt-4 text-[14.5px]">
        {rows.map((r, i) => (
          <motion.div key={r.label + i} {...line(i)} className="flex justify-between gap-4">
            <dt className={r.tone === "muted" ? "text-graphite" : r.tone === "accent" ? "text-violet" : ""}>{r.label}</dt>
            <dd className={cx("num shrink-0", r.tone === "accent" && "text-violet")}>{r.value}</dd>
          </motion.div>
        ))}
      </dl>
      <motion.div {...line(rows.length + 1)} className="mt-4 flex items-baseline justify-between border-t border-dashed border-line pt-4">
        <span className="font-medium">{totalLabel}</span>
        <span className="display num text-[30px] font-semibold">{total}</span>
      </motion.div>
    </motion.div>
    </div>
  );
}

/** Slide the NOVIX knob across to pay. Enter or Space on the knob does the same. */
export function SlideToPay({ label, busyLabel, doneLabel, disabled, onDone }: { label: string; busyLabel: string; doneLabel: string; disabled?: boolean; onDone: () => Promise<boolean> }) {
  const track = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLButtonElement>(null);
  const start = useRef<number | null>(null);
  const [x, setX] = useState(0);
  const [drag, setDrag] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [room, setRoom] = useState(1);

  useEffect(() => {
    const t = track.current;
    if (!t) return;
    const ro = new ResizeObserver(() => setRoom(Math.max(1, t.clientWidth - (knob.current?.clientWidth ?? 56) - 12)));
    ro.observe(t);
    return () => ro.disconnect();
  }, []);

  const geom = () => {
    const t = track.current!;
    const k = knob.current!;
    const rtl = getComputedStyle(t).direction === "rtl";
    return { max: t.clientWidth - k.clientWidth - 12, sign: rtl ? -1 : 1 };
  };

  const finish = async () => {
    const { max } = geom();
    setX(max);
    setState("busy");
    const ok = await onDone().catch(() => false);
    if (ok) setState("done");
    else {
      setState("idle");
      setX(0);
    }
  };

  const down = (e: React.PointerEvent) => {
    if (disabled || state !== "idle") return;
    start.current = e.clientX;
    setDrag(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    if (start.current === null) return;
    const { max, sign } = geom();
    setX(Math.max(0, Math.min(max, (e.clientX - start.current) * sign)));
  };
  const up = () => {
    if (start.current === null) return;
    start.current = null;
    setDrag(false);
    const { max } = geom();
    if (x > max * 0.82) finish();
    else setX(0);
  };

  const pct = x / room;

  return (
    <div
      ref={track}
      className={cx("slide relative h-[68px] select-none overflow-hidden rounded-full p-1.5 transition-colors", disabled ? "bg-ink/20" : "bg-ink", state !== "idle" && "is-run")}
      data-state={state}
    >
      {/* violet fill that follows the knob */}
      <span
        aria-hidden="true"
        className={cx("absolute inset-y-0 start-0 rounded-full bg-gradient-to-r from-violet-deep to-violet rtl:bg-gradient-to-l", disabled && "opacity-0")}
        style={{ width: state === "idle" ? `calc(${x}px + 68px)` : "100%", transition: drag ? "none" : "width .45s cubic-bezier(.2,.8,.2,1)" }}
      />
      {/* label with a light sweep */}
      <span aria-hidden="true" className={cx("absolute inset-0 flex items-center justify-center ps-12 text-[15.5px] font-semibold", disabled ? "text-ink/45" : "slide-label text-white")} style={{ opacity: state === "idle" ? 1 - pct * 1.4 : 0 }}>
        {label}
      </span>
      {/* busy dots */}
      <span aria-hidden="true" className="slide-dots absolute inset-0 flex items-center justify-center gap-2" style={{ opacity: state === "busy" ? 1 : 0 }}>
        <i /><i /><i />
      </span>
      {/* done */}
      <span className="absolute inset-0 flex items-center justify-center gap-2 text-[15.5px] font-semibold text-white transition-opacity" style={{ opacity: state === "done" ? 1 : 0 }} aria-live="polite">
        {state === "done" && <><Check size={20} strokeWidth={3} /> {doneLabel}</>}
        {state === "busy" && <span className="sr-only">{busyLabel}</span>}
      </span>

      <button
        ref={knob}
        type="button"
        disabled={disabled || state !== "idle"}
        aria-label={label}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !disabled && state === "idle") {
            e.preventDefault();
            finish();
          }
        }}
        className={cx(
          "relative z-10 flex h-14 w-14 touch-none items-center justify-center rounded-full bg-white text-ink shadow-[0_6px_20px_rgba(0,0,0,.35)]",
          !disabled && state === "idle" && "cursor-grab active:cursor-grabbing",
        )}
        style={{
          transform: `translateX(calc(${x}px * var(--slide-sign, 1)))`,
          transition: drag ? "none" : "transform .45s cubic-bezier(.2,.8,.2,1), opacity .3s",
          opacity: state !== "idle" ? 0 : disabled ? 0.7 : 1,
        }}
      >
        <Mark className="h-6 w-6" />
        <span aria-hidden="true" className="slide-arrows absolute -end-7 flex text-white/70">›››</span>
      </button>
    </div>
  );
}
