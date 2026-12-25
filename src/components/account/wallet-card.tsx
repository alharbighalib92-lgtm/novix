"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { Logo } from "@/components/site/logo";
import { cx } from "@/lib/format";

/** Money split so the whole part can count up while the currency stays put. */
function Amount({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const from = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      el.textContent = format(value);
      return;
    }
    const c = animate(from.current, value, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => (el.textContent = format(Math.round(v * 100) / 100)),
    });
    from.current = value;
    return () => c.stop();
  }, [value, format, reduce]);
  return <span ref={ref}>{format(value)}</span>;
}

function Chip() {
  return (
    <svg viewBox="0 0 52 40" className="h-9 w-12" aria-hidden="true">
      <defs>
        <linearGradient id="chipg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4efff" />
          <stop offset="0.45" stopColor="#bfa8ff" />
          <stop offset="1" stopColor="#8a63ff" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="50" height="38" rx="8" fill="url(#chipg)" />
      <path d="M1 14h15m20 0h15M1 26h15m20 0h15M16 1v38m20-38v38M16 14c4 3 16 3 20 0M16 26c4-3 16-3 20 0" stroke="#5b2bd6" strokeOpacity=".45" strokeWidth="1.2" fill="none" />
    </svg>
  );
}

function Contactless({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M8.5 7.5a6 6 0 0 1 0 9M12 5a9.5 9.5 0 0 1 0 14M15.5 2.5a13 13 0 0 1 0 19M5 10a2.5 2.5 0 0 1 0 4" />
    </svg>
  );
}

export interface WalletCardProps {
  balance: number;
  number: string;
  holder: string;
  since: string;
  labels: { balance: string; holder: string; since: string; flip: string; back: string };
  format: (n: number) => string;
  className?: string;
}

/**
 * The NOVIX wallet card: black metal with a violet aurora, a holographic sheen that follows
 * the pointer, the X mark engraved across it, and a back face that flips on click.
 */
export function WalletCard({ balance, number, holder, since, labels, format, className }: WalletCardProps) {
  const reduce = useReducedMotion();
  const [flipped, setFlipped] = useState(false);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 140, damping: 16 });
  const sy = useSpring(py, { stiffness: 140, damping: 16 });
  const rotY = useTransform(sx, [0, 1], [-14, 14]);
  const rotX = useTransform(sy, [0, 1], [10, -10]);
  const flipY = useSpring(0, { stiffness: 90, damping: 15 });
  const rotateY = useTransform([rotY, flipY], ([a, b]) => (a as number) + (b as number));
  const sheen = useTransform([sx, sy], ([x, y]) => {
    const gx = (x as number) * 100, gy = (y as number) * 100;
    return `radial-gradient(60% 80% at ${gx}% ${gy}%, rgba(255,255,255,.28), transparent 60%), conic-gradient(from ${(x as number) * 240}deg at ${gx}% ${gy}%, rgba(255,120,220,.0), rgba(130,200,255,.22), rgba(190,150,255,.26), rgba(255,170,230,.18), rgba(255,120,220,0))`;
  });
  const glowX = useTransform(sx, [0, 1], ["35%", "65%"]);

  useEffect(() => {
    flipY.set(flipped ? 180 : 0);
  }, [flipped, flipY]);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const leave = () => {
    px.set(0.5);
    py.set(0.5);
  };

  const face = "absolute inset-0 overflow-hidden rounded-[24px] [backface-visibility:hidden]";

  return (
    <div className={cx("relative w-full max-w-[480px]", className)} style={{ perspective: 1400 }}>
      {/* soft violet light the card floats over */}
      <motion.div aria-hidden="true" className="absolute -inset-x-6 -bottom-10 top-10 -z-10 rounded-[40px] bg-violet/45 blur-3xl" style={{ left: glowX }} />
      <motion.div
        role="button"
        tabIndex={0}
        aria-label={labels.flip}
        aria-pressed={flipped}
        onClick={() => setFlipped((f) => !f)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setFlipped((f) => !f);
          }
        }}
        onPointerMove={move}
        onPointerLeave={leave}
        className="relative aspect-[1.586] w-full cursor-pointer select-none rounded-[24px] outline-offset-4"
        style={{ rotateX: reduce ? 0 : rotX, rotateY: reduce ? flipY : rotateY, transformStyle: "preserve-3d" }}
        initial={reduce ? false : { opacity: 0, y: 60, rotateZ: -6 }}
        animate={{ opacity: 1, y: 0, rotateZ: 0 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* front */}
        <div className={cx(face, "bg-[#07050d] text-white shadow-[0_30px_60px_-20px_rgba(40,10,120,.65),inset_0_1px_0_rgba(255,255,255,.18)]")} dir="ltr">
          <div aria-hidden="true" className="absolute inset-0" style={{ background: "radial-gradient(90% 120% at 100% 0%, #6b2cf5 0%, rgba(107,44,245,.35) 35%, transparent 62%), radial-gradient(70% 90% at 0% 100%, #2a0f86 0%, transparent 60%), radial-gradient(40% 50% at 78% 88%, rgba(201,181,255,.45), transparent 70%)" }} />
          {/* engraved X mark */}
          <svg aria-hidden="true" viewBox="0 0 24 24" className="absolute -end-[14%] -top-[30%] h-[150%] opacity-[.16]">
            <path d="M3 3 L21 21" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="square" />
            <path d="M21 3 L3 21" stroke="#b69cff" strokeWidth="3.2" strokeLinecap="square" />
          </svg>
          {/* fine guilloché lines */}
          <div aria-hidden="true" className="absolute inset-0 opacity-[.13]" style={{ background: "repeating-radial-gradient(circle at 18% 120%, transparent 0 9px, rgba(255,255,255,.5) 9px 10px)" }} />
          <motion.div aria-hidden="true" className="absolute inset-0 mix-blend-screen" style={{ background: sheen }} />
          <div className="relative flex h-full flex-col justify-between p-[6.5%]">
            <div className="flex items-start justify-between">
              <Logo inverse className="text-[clamp(18px,4.6vw,24px)]" />
              <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 font-[family-name:var(--font-unbounded)] text-[10px] tracking-[.12em] text-white/85 backdrop-blur">WALLET</span>
            </div>
            <div className="flex items-center gap-3">
              <Chip />
              <Contactless className="h-6 w-6 text-white/70" />
            </div>
            <div>
              <p className="text-[11px] text-white/60" dir="auto">{labels.balance}</p>
              <p className="num mt-0.5 [font-family:var(--font-riyal),var(--font-unbounded)] text-[clamp(24px,6.4vw,36px)] font-semibold leading-none tracking-[-0.02em]" dir="auto">
                <Amount value={balance} format={format} />
              </p>
            </div>
            <div className="flex items-end justify-between gap-4">
              <div className="min-w-0">
                <p className="num font-[family-name:var(--font-unbounded)] text-[clamp(11px,2.8vw,15px)] tracking-[.14em] text-white/90">{number}</p>
                <p className="mt-1.5 truncate text-[clamp(11px,2.6vw,13px)] uppercase tracking-[.08em] text-white/70">{holder}</p>
              </div>
              <div className="shrink-0 text-end">
                <p className="text-[9px] text-white/50" dir="auto">{labels.since}</p>
                <p className="num font-[family-name:var(--font-unbounded)] text-[12px] text-white/85">{since}</p>
              </div>
            </div>
          </div>
        </div>
        {/* back */}
        <div className={cx(face, "bg-[#0b0814] text-white [transform:rotateY(180deg)]")}>
          <div aria-hidden="true" className="absolute inset-0" style={{ background: "radial-gradient(80% 100% at 0% 0%, rgba(107,44,245,.55), transparent 60%)" }} />
          <div className="absolute inset-x-0 top-[13%] h-[18%] bg-black" />
          <div className="relative flex h-full flex-col justify-end gap-4 p-[6.5%]">
            <div className="flex items-center gap-3" dir="ltr">
              <div className="h-9 flex-1 rounded-md" style={{ background: "repeating-linear-gradient(135deg, #efeaff 0 6px, #dcd2fb 6px 12px)" }} />
              <span className="num rounded-md bg-white px-3 py-2 font-[family-name:var(--font-unbounded)] text-[12px] text-ink">{number.slice(-4)}</span>
            </div>
            <p className="text-[12.5px] leading-relaxed text-white/75">{labels.back}</p>
            <div className="flex items-center justify-between" dir="ltr">
              <Logo inverse className="text-[15px]" />
              <span className="font-[family-name:var(--font-unbounded)] text-[10px] text-white/50">novix-sa.vercel.app</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
