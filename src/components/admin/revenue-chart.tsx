"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { useT } from "@/lib/use-t";
import { plainMoney } from "@/lib/format";

/** Single-series pill columns on soft tracks; latest month emphasised, per-column tooltip, table view toggle. */
export function RevenueChart({ data }: { data: { label: string; value: number }[] }) {
  const { a, m, locale } = useT();
  const [table, setTable] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 1);
  const nice = Math.ceil(max / 5000) * 5000 || 5000;
  const H = 220;
  const ticks = [0, 0.5, 1].map((f) => f * nice);
  const last = data.length - 1;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-[13px] text-graphite">{a("revenueNote")}</p>
        <button onClick={() => setTable((v) => !v)} className="text-[13px] font-medium text-ink underline underline-offset-4 hover:text-violet">
          {table ? a("showChart") : a("showTable")}
        </button>
      </div>
      {table ? (
        <table className="w-full text-[14px]">
          <thead>
            <tr className="border-b border-line text-start text-graphite">
              <th className="py-2 text-start font-normal">{a("month")}</th>
              <th className="py-2 text-end font-normal">{a("amount")}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-b border-line last:border-0">
                <td className="py-2.5">{d.label}</td>
                <td className="num py-2.5 text-end">{m(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative pt-8" dir="ltr">
          <div className="absolute inset-x-0 top-8" style={{ height: H }} aria-hidden="true">
            {ticks.map((tk) => (
              <div key={tk} className="absolute inset-x-0 flex items-center gap-2" style={{ bottom: (tk / nice) * H }}>
                <span className="num w-10 shrink-0 text-[11.5px] text-graphite">{tk >= 1000 ? `${tk / 1000}k` : tk}</span>
                <span className={`h-px flex-1 ${tk === 0 ? "bg-ink/25" : "bg-line"}`} />
              </div>
            ))}
          </div>
          <div className="relative ms-12 flex items-end justify-around" style={{ height: H }} role="list">
            {data.map((d, i) => {
              const h = Math.max((d.value / nice) * H, d.value > 0 ? 3 : 0);
              return (
                <div
                  key={d.label}
                  role="listitem"
                  aria-label={`${d.label}: ${plainMoney(m(d.value), locale)}`}
                  tabIndex={0}
                  className="group relative flex h-full flex-1 items-end justify-center outline-none"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                >
                  {(i === last || hover === i) && d.value > 0 && (
                    <span className="num absolute z-10 -translate-y-2 shadow-lg whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-[12px] text-paper" style={{ bottom: h }}>
                      {m(d.value)}
                    </span>
                  )}
                  <span className="absolute inset-y-0 w-full max-w-[34px] rounded-full bg-ink/[0.05]" aria-hidden="true" />
                  <motion.span
                    className="relative block w-full max-w-[34px] rounded-full"
                    initial={{ height: 0 }}
                    animate={{ height: h }}
                    transition={{ duration: 0.9, delay: 0.15 + i * 0.07, ease: [0.2, 0.8, 0.2, 1] }}
                    style={{
                      background: i === last ? "linear-gradient(180deg,#8b5cf6,#6B2CF5)" : "#d9c9ff",
                      opacity: hover === null || hover === i ? 1 : 0.55,
                    }}
                  />
                </div>
              );
            })}
          </div>
          <div className="ms-12 mt-2 flex justify-around">
            {data.map((d) => (
              <span key={d.label} className="flex-1 text-center text-[12px] text-graphite">{d.label}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
