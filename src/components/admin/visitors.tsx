"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { Glass } from "@/components/admin/glass";
import { Odometer } from "@/components/admin/odometer";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";

/** How many people opened the site: today, this week, this month, and each of the last 14 days. */
export function VisitorsCard() {
  const { a, locale } = useT();
  const visits = useStore((s) => s.visits);
  const [table, setTable] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  if (!visits) return null;

  const all = visits.days;
  const sum = (n: number) => all.slice(-n).reduce((x, d) => x + d.people, 0);
  const num = (n: number) => new Intl.NumberFormat("en-US").format(n);
  const intl = locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB";
  // The day is a date in Riyadh; noon UTC keeps it on the same date in any time zone.
  const name = (day: string) => new Intl.DateTimeFormat(intl, { day: "numeric", month: "short" }).format(new Date(`${day}T12:00:00Z`));
  const days = all.slice(-14);
  const max = Math.max(...days.map((d) => d.people), 1);
  const last = days.length - 1;
  const shown = hover ?? last;
  const today = all.at(-1)?.people ?? 0;

  return (
    <Glass lift={false} className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-[16px] font-semibold"><Eye size={18} className="text-violet" /> {a("visits")}</h2>
        <span className="inline-flex items-center gap-2 rounded-full bg-lav px-3 py-1 text-[13px] font-medium text-violet-deep">
          <span className={cx("h-2 w-2 rounded-full", visits.now ? "bg-[#1fb57a]" : "bg-ink/25")} />
          {a("visitsNow").replace("{n}", num(visits.now))}
        </span>
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-[auto_1fr] md:gap-10">
        <div>
          <p className="text-[13px] text-graphite">{a("visitsToday")}</p>
          <p className="display mt-1 text-[56px] font-semibold leading-none"><Odometer value={num(today)} /></p>
          <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-3 text-[13px]">
            {([["visitsYesterday", all.at(-2)?.people ?? 0], ["visits7", sum(7)], ["visits30", sum(30)], ["visitsTotal", visits.total]] as const).map(([k, v]) => (
              <div key={k}>
                <dt className="text-graphite">{a(k)}</dt>
                <dd className="num mt-0.5 text-[19px] font-semibold">{num(v)}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3 text-[13px]">
            <p aria-live="polite">
              {!table && <><span className="text-graphite">{name(days[shown].day)}: </span><span className="num font-semibold">{num(days[shown].people)}</span> <span className="text-graphite">({a("visitsViews")} <span className="num">{num(days[shown].views)}</span>)</span></>}
            </p>
            <button onClick={() => setTable((v) => !v)} className="shrink-0 font-medium underline underline-offset-4 hover:text-violet">{table ? a("showChart") : a("showTable")}</button>
          </div>
          {table ? (
            <div className="mt-3 max-h-[190px] overflow-y-auto">
              <table className="w-full text-[13.5px]">
                <thead>
                  <tr className="border-b border-line text-graphite">
                    <th className="py-2 text-start font-normal">{a("visitsDay")}</th>
                    <th className="py-2 text-end font-normal">{a("visitsPeople")}</th>
                    <th className="py-2 text-end font-normal">{a("visitsViews")}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...all].reverse().map((d) => (
                    <tr key={d.day} className="border-b border-line last:border-0">
                      <td className="py-2">{name(d.day)}</td>
                      <td className="num py-2 text-end">{num(d.people)}</td>
                      <td className="num py-2 text-end">{num(d.views)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div dir="ltr" className="mt-4">
              <div role="list" className="flex h-[150px] items-end border-b border-ink/20" onMouseLeave={() => setHover(null)}>
                {days.map((d, i) => (
                  <div
                    key={d.day}
                    role="listitem"
                    tabIndex={0}
                    aria-label={`${name(d.day)}: ${num(d.people)}`}
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    className="flex h-full flex-1 items-end justify-center rounded-t-md outline-none focus-visible:bg-lav"
                  >
                    <span className={cx("w-[62%] max-w-[22px] rounded-t-[4px] transition-colors", i === shown ? "bg-violet" : "bg-[#c4adfb]")} style={{ height: d.people ? `max(4px, ${(d.people / max) * 100}%)` : 0 }} />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-[12px] text-graphite"><span dir="auto">{name(days[0].day)}</span><span dir="auto">{name(days[last].day)}</span></div>
            </div>
          )}
        </div>
      </div>
      <p className="mt-5 text-[12.5px] text-graphite">{a("visitsNote")}</p>
    </Glass>
  );
}
