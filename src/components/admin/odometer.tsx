"use client";

import { motion, useReducedMotion } from "motion/react";
import { cx } from "@/lib/format";

const DIGITS = "0123456789";

/** Rolling-digit number. Splits "SAR 12,400" into prefix / number / suffix so bidi stays correct in Arabic. */
export function Odometer({ value, className, delay = 0 }: { value: string; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  const match = value.match(/^(\D*?)([\d][\d.,]*)(\D*)$/);
  if (!match || reduce) return <span className={cx("num", className)}>{value}</span>;
  const [, pre, num, post] = match;
  const chars = num.split("");
  return (
    <span className={cx("num", className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">
        {pre}
        <span dir="ltr" className="inline-flex">
          {chars.map((c, i) => {
            const d = DIGITS.indexOf(c);
            if (d < 0) return <span key={i}>{c}</span>;
            return (
              <span key={i} className="relative inline-block h-[1em] overflow-hidden leading-none" style={{ width: "0.62em" }}>
                <motion.span
                  className="absolute inset-x-0 top-0 flex flex-col items-center"
                  initial={{ y: "0em" }}
                  animate={{ y: `${-d}em` }}
                  transition={{ duration: 1.1 + i * 0.08, delay: delay + (chars.length - i) * 0.05, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  {DIGITS.split("").map((n) => (
                    <span key={n} className="block h-[1em] leading-none">{n}</span>
                  ))}
                </motion.span>
              </span>
            );
          })}
        </span>
        {post}
      </span>
    </span>
  );
}
