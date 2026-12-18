"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

/** Counts from 0 to the number in `value` when scrolled into view. Non-numeric values render as-is. */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.8 });
  const reduce = useReducedMotion();
  const target = /^\d+$/.test(value) ? parseInt(value, 10) : null;

  useEffect(() => {
    if (!inView || target === null || reduce || !ref.current) return;
    const el = ref.current;
    const c = animate(0, target, {
      duration: 1.4,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => (el.textContent = String(Math.round(v))),
    });
    return () => c.stop();
  }, [inView, target, reduce]);

  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  );
}
