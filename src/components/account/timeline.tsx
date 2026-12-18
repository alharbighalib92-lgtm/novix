"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import { useT } from "@/lib/use-t";
import { stageDescKey, stageKey } from "@/lib/i18n";
import { STAGES, type Order } from "@/lib/types";
import { cx } from "@/lib/format";

export function Timeline({ order }: { order: Order }) {
  const { t, d } = useT();
  const cur = STAGES.indexOf(order.stage);
  return (
    <ol className="relative">
      {STAGES.map((s, i) => {
        const ev = order.history.find((h) => h.stage === s);
        const done = i < cur || (i === cur && s === "delivered");
        const now = i === cur && s !== "delivered";
        return (
          <li key={s} className="relative flex gap-5 pb-8 last:pb-0">
            {i < STAGES.length - 1 && (
              <span className="absolute start-[13px] top-8 bottom-0 w-px bg-line" aria-hidden="true">
                <motion.span
                  className="block w-px bg-violet"
                  initial={{ height: 0 }}
                  animate={{ height: i < cur ? "100%" : 0 }}
                  transition={{ duration: 0.6, delay: i * 0.08 }}
                />
              </span>
            )}
            <span
              className={cx(
                "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2",
                done ? "border-violet bg-violet text-paper" : now ? "border-violet bg-paper" : "border-line bg-paper",
              )}
            >
              {done && <Check size={14} strokeWidth={3} />}
              {now && (
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet opacity-60" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-violet" />
                </span>
              )}
            </span>
            <div className="-mt-0.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className={cx("text-[16px] font-semibold", !done && !now && "text-graphite")}>{t(stageKey(s))}</h3>
                {ev && <time className="num text-[13px] text-graphite">{d(ev.at, true)}</time>}
              </div>
              <p className="mt-0.5 text-[14.5px] text-graphite">{t(stageDescKey(s))}</p>
              {ev?.note && <p className="mt-2 rounded-xl bg-mist px-4 py-2.5 text-[14px] text-ink/80">{ev.note}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
