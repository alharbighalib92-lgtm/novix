"use client";

import { motion, type Variants } from "motion/react";
import { cx } from "@/lib/format";

export const rise: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] } },
};

/** Staggers its Glass children in once mounted. */
export function Stagger({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div className={className} initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}>
      {children}
    </motion.div>
  );
}

/** Frosted card that rises in and lifts on hover. */
export function Glass({ children, className, dark = false, as = "section", lift = true, standalone = false }: { children: React.ReactNode; className?: string; dark?: boolean; as?: "section" | "div" | "article"; lift?: boolean; standalone?: boolean }) {
  const C = as === "div" ? motion.div : as === "article" ? motion.article : motion.section;
  return (
    <C
      variants={rise}
      {...(standalone ? { initial: "hidden", animate: "show" } : {})}
      whileHover={lift ? { y: -4, transition: { type: "spring", stiffness: 300, damping: 22 } } : undefined}
      className={cx("relative min-w-0 rounded-[26px]", dark ? "bg-ink text-paper shadow-[0_30px_60px_-30px_rgba(40,16,110,.55)]" : "glass", className)}
    >
      {children}
    </C>
  );
}
