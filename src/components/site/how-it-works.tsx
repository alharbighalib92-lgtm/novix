"use client";

import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "motion/react";
import { Check } from "lucide-react";
import { RevealWords, Reveal } from "../motion/reveal";
import { useT } from "@/lib/use-t";
import type { DictKey } from "@/lib/i18n";
import { cx } from "@/lib/format";
import { Sequence } from "./object";

const STEPS = [1, 2, 3, 4] as const;

/** The ordering steps, lit up one after another as the section scrolls through the viewport. */
export function HowItWorks() {
  const { t, locale } = useT();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.55"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  const [lit, setLit] = useState(reduce ? 4 : 0);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (!reduce) setLit(Math.min(4, Math.floor(v * 4.6)));
  });

  return (
    <section className="bg-lav" aria-labelledby="how-h">
      <div className="wrap py-24 md:py-32">
        <div className="grid items-center gap-8 lg:grid-cols-12">
        <div className="max-w-2xl lg:col-span-7">
          <RevealWords id="how-h" text={t("home.how.title")} className="display text-[clamp(36px,5vw,64px)] font-semibold" />
          <Reveal delay={0.2}>
            <p className="mt-5 text-lg leading-relaxed text-ink/70">{t("home.how.lead")}</p>
          </Reveal>
        </div>
        {/* loose blocks lock into the X as the section scrolls by */}
        <Sequence name="build" frames={48} size={[720, 720]} mode="follow" span={[0.08, 0.6]} className="mx-auto w-full max-w-[340px] lg:col-span-5 lg:-my-16 lg:max-w-[480px]" />
        </div>

        <div ref={ref} className="relative mt-10 lg:mt-16">
          {/* track: horizontal on desktop, vertical on mobile */}
          <div className="absolute inset-x-0 top-[27px] hidden h-0.5 bg-lav-2 lg:block" aria-hidden="true">
            <motion.div
              className="h-full bg-violet"
              style={{ scaleX: reduce ? 1 : progress, transformOrigin: locale === "ar" ? "right" : "left" }}
            />
          </div>
          <div className="absolute bottom-0 top-0 start-[27px] w-0.5 bg-lav-2 lg:hidden" aria-hidden="true">
            <motion.div className="w-full bg-violet" style={{ scaleY: reduce ? 1 : progress, transformOrigin: "top", height: "100%" }} />
          </div>

          <ol className="relative grid gap-10 lg:grid-cols-4 lg:gap-6">
            {STEPS.map((n, i) => {
              const on = lit > i;
              return (
                <li key={n} className="flex gap-6 lg:flex-col lg:gap-0">
                  <motion.span
                    className={cx(
                      "display num relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 text-[20px] font-medium transition-colors duration-500",
                      on ? "border-violet bg-violet text-paper" : "border-lav-2 bg-lav text-violet",
                    )}
                    animate={on && !reduce ? { scale: [1, 1.14, 1] } : {}}
                    transition={{ duration: 0.5 }}
                  >
                    {on && i < lit - 1 ? <Check size={20} strokeWidth={2.4} /> : n}
                  </motion.span>
                  <div className={cx("transition-opacity duration-500 lg:mt-8", on ? "opacity-100" : "opacity-45")}>
                    <h3 className="text-[20px] font-semibold">{t(`home.how.${n}` as DictKey)}</h3>
                    <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-ink/70">{t(`home.how.${n}d` as DictKey)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
