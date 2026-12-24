"use client";

import { Fragment } from "react";
import { Check, Minus } from "lucide-react";
import { MOTION_COMPARE, MOTION_STEPS } from "@/lib/motion-graphics";
import type { Service } from "@/lib/types";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";

/** Our own ad, beside the steps a Professional video goes through. */
export function MotionMaking() {
  const { t, p } = useT();
  return (
    <section className="wrap pb-24" aria-labelledby="mg-m">
      <div className="grid items-center gap-9 rounded-[36px] bg-ink p-5 text-paper sm:p-8 md:p-12 lg:grid-cols-[minmax(0,360px)_1fr] lg:gap-16">
        <video src="/shorts/store-ad.mp4" poster="/shorts/store-ad.jpg" controls playsInline preload="none" aria-label={t("mg.film")} className="mx-auto aspect-[9/16] w-full max-w-[360px] rounded-[26px] bg-black object-cover" />
        <div>
          <h2 id="mg-m" className="display text-[clamp(30px,3.6vw,48px)] font-semibold text-balance">{t("mg.make")}</h2>
          <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-paper/80">{t("mg.makeD")}</p>
          <ol className="mt-8 grid gap-x-10 sm:grid-cols-2">
            {MOTION_STEPS.map((s, i) => (
              <li key={s.name.en} className="flex gap-4 border-t border-paper/20 py-5">
                <span aria-hidden="true" className="display num w-6 shrink-0 text-[26px] font-semibold leading-none text-lav">{i + 1}</span>
                <div>
                  <h3 className="text-[18px] font-semibold leading-tight">{p(s.name)}</h3>
                  <p className="mt-1.5 text-[15.5px] leading-relaxed text-paper/75">{p(s.text)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Basic beside Professional. */
export function MotionCompare({ service }: { service: Service }) {
  const { t, p } = useT();
  const cols = ["mg-s", "mg-g"].map((id) => service.packages.find((k) => k.id === id));
  if (cols.some((c) => !c)) return null;
  const last = MOTION_COMPARE.length - 1;
  return (
    <section className="wrap pb-24" aria-labelledby="mg-c">
      <h2 id="mg-c" className="display text-[clamp(30px,3.6vw,48px)] font-semibold">{t("services.compare")}</h2>
      <table className="mt-8 w-full table-fixed border-collapse text-[15px] sm:text-[17px]">
        <thead>
          <tr>
            <th scope="col" className="w-[34%] py-4 text-start font-medium text-graphite">{t("services.feature")}</th>
            {cols.map((c, i) => <th key={c!.id} scope="col" className={cx("px-2 py-4 text-center font-semibold", i === 1 && "rounded-t-2xl bg-ink text-paper")}>{p(c!.name)}</th>)}
          </tr>
        </thead>
        <tbody>
          {MOTION_COMPARE.map((r, n) => (
            <tr key={r.name.en}>
              <th scope="row" className="border-t border-line py-4 pe-2 text-start font-medium">{p(r.name)}</th>
              {r.cells.map((v, i) => (
                <td key={i} className={cx("border-t px-2 py-4 text-center", i ? cx("border-paper/15 bg-ink font-medium text-paper", n === last && "rounded-b-2xl") : "border-line")}>
                  {typeof v === "object" ? p(v) : (
                    <Fragment>
                      {v ? <Check size={20} strokeWidth={2.4} aria-hidden="true" className={cx("mx-auto", i ? "text-paper" : "text-violet")} /> : <Minus size={18} aria-hidden="true" className="mx-auto opacity-45" />}
                      <span className="sr-only">{t(v ? "services.yes" : "services.no")}</span>
                    </Fragment>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
