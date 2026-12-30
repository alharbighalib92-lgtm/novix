"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useT } from "@/lib/use-t";

export type PayPhase = "wait" | "ok" | "no";

const EASE = [0.16, 1, 0.3, 1] as const;

/** The two strokes of each result, drawn like the X of the wordmark: one white, one in colour. */
const STROKES = {
  ok: [
    { d: "M36 63 L53 80", color: "#cbb8ff" },
    { d: "M53 80 L86 44", color: "#ffffff" },
  ],
  no: [
    { d: "M42 42 L78 78", color: "#ffffff" },
    { d: "M78 42 L42 78", color: "#ff5a63" },
  ],
};

/** Covers the page with the outcome of a payment: a turning ring that floods violet with a tick, or black with an X. */
export function PayScreen({ phase, title, note }: { phase: PayPhase | null; title?: string; note?: string }) {
  if (typeof document === "undefined") return null;
  return createPortal(<AnimatePresence>{phase && <Screen key="pay" phase={phase} title={title} note={note} />}</AnimatePresence>, document.body);
}

function Screen({ phase, title, note }: { phase: PayPhase; title?: string; note?: string }) {
  const { t } = useT();
  const reduce = useReducedMotion();
  const over = phase !== "wait";
  // The page under it is shown from its top again, where it says how the payment went.
  useEffect(() => {
    if (over) window.scrollTo({ top: 0, behavior: "instant" });
  }, [over]);
  const ring = phase === "ok" ? "#ffffff" : phase === "no" ? "#ff5a63" : "#6b2cf5";
  return (
    <motion.div
      role="status"
      data-pay={phase}
      className="fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-hidden bg-paper px-6 pb-[8vh] text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <motion.div
        className="relative h-[132px] w-[132px]"
        animate={phase === "no" && !reduce ? { x: [0, -14, 12, -8, 5, 0] } : { x: 0 }}
        transition={{ duration: 0.5, delay: phase === "no" ? 0.45 : 0 }}
      >
        <AnimatePresence>
          {over && (
            <motion.span
              key={phase}
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 -ml-[130vmax] -mt-[130vmax] h-[260vmax] w-[260vmax] rounded-full"
              style={{ background: phase === "ok" ? "#6b2cf5" : "#000000" }}
              initial={reduce ? { opacity: 0 } : { scale: 0 }}
              animate={reduce ? { opacity: 1 } : { scale: 1 }}
              transition={reduce ? { duration: 0.2 } : { duration: 0.75, ease: [0.6, 0, 0.2, 1] }}
            />
          )}
        </AnimatePresence>
        <svg viewBox="0 0 120 120" className="relative h-full w-full" aria-hidden="true">
          <circle cx="60" cy="60" r="54" fill="none" stroke={over ? "transparent" : "#e3d8ff"} strokeWidth="6" />
          <motion.g
            animate={over || reduce ? { rotate: 270 } : { rotate: [-90, 270] }}
            transition={over || reduce ? { duration: 0.45, ease: EASE } : { duration: 1, ease: "linear", repeat: Infinity }}
          >
            <motion.circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke={ring}
              strokeWidth="6"
              initial={{ pathLength: 0.28 }}
              animate={{ pathLength: over ? 1 : 0.28 }}
              transition={{ duration: reduce ? 0 : 0.5, ease: EASE }}
            />
          </motion.g>
          {over &&
            STROKES[phase as "ok" | "no"].map((s, i) => (
              <motion.path
                key={phase + i}
                d={s.d}
                fill="none"
                stroke={s.color}
                strokeWidth="11"
                strokeLinecap="square"
                initial={{ pathLength: reduce ? 1 : 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={reduce ? { duration: 0.2 } : { pathLength: { delay: 0.4 + i * 0.16, duration: 0.28, ease: "easeOut" }, opacity: { delay: 0.4 + i * 0.16, duration: 0.01 } }}
              />
            ))}
        </svg>
      </motion.div>
      <motion.div
        key={phase}
        className={over ? "relative mt-9 text-white" : "relative mt-9 text-ink"}
        initial={reduce || !over ? { opacity: 0 } : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: over ? 0.4 : 0.1, ease: EASE }}
      >
        <p className="display text-[clamp(30px,5vw,48px)] font-semibold">{title ?? t(phase === "ok" ? "pay.accepted" : phase === "no" ? "pay.failTitle" : "pay.checking")}</p>
        {note && over && <p className="mt-3 text-[17px] text-white/80">{note}</p>}
      </motion.div>
    </motion.div>
  );
}
