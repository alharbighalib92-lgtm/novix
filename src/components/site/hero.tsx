"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { ButtonLink } from "../ui/button";
import { useT } from "@/lib/use-t";
import { stageKey } from "@/lib/i18n";
import { STAGES, type Stage } from "@/lib/types";
import { cx } from "@/lib/format";
import { ArrowIcon } from "./arrow";
import { Tilt } from "../motion/tilt";
import { Magnetic } from "../motion/magnetic";
import { Workstation } from "../three";

const BEATS: { stage: Stage; pct: number; note: { en: string; ar: string } }[] = [
  { stage: "design", pct: 42, note: { en: "Homepage concepts ready for your review", ar: "مقترحات الصفحة الرئيسية جاهزة لمراجعتك" } },
  { stage: "development", pct: 71, note: { en: "Checkout connected to the payment gateway", ar: "تم ربط صفحة الدفع ببوابة الدفع" } },
  { stage: "delivered", pct: 100, note: { en: "Order emails and stock sync now run on their own", ar: "رسائل الطلبات ومزامنة المخزون تعمل تلقائياً الآن" } },
];

const ease = [0.16, 1, 0.3, 1] as const;

export function Hero() {
  const { t, locale } = useT();
  const reduce = useReducedMotion();
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setBeat((b) => (b + 1) % 3), 4600);
    return () => clearInterval(id);
  }, [reduce]);

  const verbs = [t("hero.v1"), t("hero.v2"), t("hero.v3")];
  const cur = BEATS[beat];
  const curIdx = STAGES.indexOf(cur.stage);

  return (
    <section className="relative overflow-hidden">
      <div className="wrap grid gap-14 pt-14 pb-20 md:pt-20 lg:grid-cols-12 lg:gap-8 lg:pt-24 lg:pb-28">
        <div className="lg:col-span-7">
          <h1 className="display font-semibold text-[clamp(52px,7.4vw,108px)]" aria-label={verbs.join(" ")}>
            {verbs.map((v, i) => (
              <motion.span
                key={v}
                className="block"
                initial={{ opacity: 0, y: "0.35em" }}
                animate={{ opacity: 1, y: 0, color: reduce || i === beat ? "#000000" : "#D6D3DF" }}
                transition={{
                  opacity: { duration: 0.7, delay: 0.1 + i * 0.12, ease },
                  y: { duration: 0.9, delay: 0.1 + i * 0.12, ease },
                  color: { duration: 0.6, ease: "easeOut" },
                }}
                aria-hidden="true"
              >
                {v}
              </motion.span>
            ))}
          </h1>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.55 }}
          >
            <p className="mt-10 max-w-xl text-[clamp(19px,1.7vw,23px)] leading-snug font-medium text-ink">
              {t("hero.lead")}
            </p>
            <p className="mt-4 max-w-xl text-[16.5px] leading-relaxed text-graphite">{t("hero.sub")}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Magnetic>
                <ButtonLink href="/checkout" size="lg">
                  {t("hero.cta")}
                  <ArrowIcon />
                </ButtonLink>
              </Magnetic>
              <ButtonLink href="/services" size="lg" variant="outline">
                {t("hero.cta2")}
              </ButtonLink>
            </div>
          </motion.div>
        </div>

        <motion.div
          className="lg:col-span-5 lg:ps-6 flex items-end"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.35, ease }}
        >
          <Tilt className="w-full">
          <div className="w-full rounded-[var(--radius-card)] bg-ink p-7 text-paper sm:p-8" aria-label="Example of live order tracking">
            <div className="flex items-center justify-between text-sm">
              <span className="text-paper/50">
                {t("hero.card.title")} <span className="num text-paper/90" dir="ltr">NVX-260144</span>
              </span>
              <span className="inline-flex items-center gap-2 text-paper/70">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-violet" />
                </span>
                {t("hero.card.live")}
              </span>
            </div>
            <p className="mt-6 text-[19px] font-medium leading-snug">{t("hero.card.client")}</p>
            <Workstation stage={cur.stage} pct={cur.pct} orderId="NVX-260144" className="-mx-7 h-[260px] sm:-mx-8 sm:h-[300px]" />

            <div className="mt-6">
              <div className="flex items-baseline justify-between">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={cur.stage}
                    className="display text-[30px] font-medium"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.35 }}
                  >
                    {t(stageKey(cur.stage))}
                  </motion.span>
                </AnimatePresence>
                <span className="num text-paper/60 text-sm">{cur.pct}%</span>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-paper/10">
                <motion.div
                  className="h-full rounded-full bg-violet"
                  initial={{ width: "8%" }}
                  animate={{ width: `${cur.pct}%` }}
                  transition={{ duration: 1.1, ease }}
                  style={{ transformOrigin: locale === "ar" ? "right" : "left" }}
                />
              </div>
            </div>

            <ol className="mt-7 grid grid-cols-3 gap-x-3 gap-y-3 text-[13px]">
              {STAGES.map((s, i) => {
                const done = i < curIdx || cur.stage === "delivered";
                const now = i === curIdx && cur.stage !== "delivered";
                return (
                  <li key={s} className={cx("flex items-center gap-2 transition-colors duration-500", done || now ? "text-paper" : "text-paper/55")}>
                    <span
                      className={cx(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-500",
                        done ? "border-violet bg-violet" : now ? "border-violet" : "border-paper/25",
                      )}
                    >
                      {done && <Check size={10} strokeWidth={3} />}
                      {now && <span className="h-1.5 w-1.5 rounded-full bg-violet" />}
                    </span>
                    {t(stageKey(s))}
                  </li>
                );
              })}
            </ol>

            <div className="mt-7 border-t border-paper/10 pt-5 min-h-[60px]">
              <AnimatePresence mode="wait">
                <motion.p
                  key={beat}
                  className="text-[14.5px] text-paper/75 leading-relaxed"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  {cur.note[locale]}
                </motion.p>
              </AnimatePresence>
              <p className="mt-1 text-[13px] text-paper/55">{t("hero.card.eta")}</p>
            </div>
          </div>
          </Tilt>
        </motion.div>
      </div>
    </section>
  );
}
