"use client";

import { Fragment } from "react";
import { Check, Minus, Play } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { SHORTS_FEATURE, WEB_COMPARE } from "@/lib/packages";
import type { Service } from "@/lib/types";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";

/** The comparison of the three website packages, and the feature only the top one has. */
export function WebsiteExtras({ service }: { service: Service }) {
  const { t, p } = useT();
  const cols = WEB_COMPARE.ids.map((id) => service.packages.find((k) => k.id === id));
  if (cols.some((c) => !c)) return null;
  const name = (i: number) => p(cols[i]!.name).replace(/^NOVIX\s+/i, "");
  const top = p(cols[2]!.name);
  return (
    <>
      <section className="wrap pb-24" aria-labelledby="cmp-h">
        <h2 id="cmp-h" className="display text-[clamp(30px,3.6vw,48px)] font-semibold">{t("services.compare")}</h2>
        <table className="mt-8 w-full table-fixed border-collapse text-[13.5px] sm:text-[16px]">
          <thead>
            <tr>
              <th scope="col" className="w-[34%] py-4 text-start font-medium text-graphite">{t("services.feature")}</th>
              {cols.map((c, i) => (
                <th key={c!.id} scope="col" className={cx("px-1 py-4 text-center text-[11.5px] font-semibold sm:text-[16px]", c!.popular && "rounded-t-2xl bg-ink text-paper")}>{name(i)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {WEB_COMPARE.rows.map((r, n) => (
              <tr key={r.name.en}>
                <th scope="row" className="border-t border-line py-3.5 pe-2 text-start font-medium">{p(r.name)}</th>
                {r.cells.map((v, i) => (
                  <td key={i} className={cx("border-t px-1 py-3.5 text-center", cols[i]!.popular ? cx("border-paper/15 bg-ink text-paper", n === WEB_COMPARE.rows.length - 1 && "rounded-b-2xl") : "border-line")}>
                    {typeof v === "object" ? p(v) : (
                      <Fragment>
                        {v ? <Check size={19} strokeWidth={2.4} aria-hidden="true" className={cx("mx-auto", cols[i]!.popular ? "text-paper" : "text-violet")} /> : <Minus size={17} aria-hidden="true" className="mx-auto opacity-45" />}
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

      <section className="wrap pb-24" aria-labelledby="ds-h">
        <div className="grid gap-9 rounded-[36px] bg-lav p-7 md:p-12 lg:grid-cols-2 lg:gap-14">
          <div className="flex flex-col items-start">
            <h2 id="ds-h" className="display text-[clamp(28px,3.2vw,44px)] font-semibold text-balance">{t("services.shortsT").replace("{name}", top)}</h2>
            <p className="mt-4 max-w-md text-[17px] leading-relaxed text-ink/80">{t("services.shortsD")}</p>
            <ButtonLink href={`/demo/${service.slug}?m=shorts`} size="lg" className="mt-7"><Play size={17} fill="currentColor" /> {t("services.shortsTry")}</ButtonLink>
          </div>
          <ul className="grid content-center gap-x-8 gap-y-4 sm:grid-cols-2">
            {SHORTS_FEATURE.map((f) => (
              <li key={f.en} className="flex items-start gap-3 text-[16px] font-medium leading-snug"><Check size={19} strokeWidth={2.2} className="mt-px shrink-0 text-violet" /> {p(f)}</li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
