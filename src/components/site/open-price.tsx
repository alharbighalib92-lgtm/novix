"use client";

import { useT } from "@/lib/use-t";
import type { DictKey } from "@/lib/i18n";

/** How an open price is settled, in the order it happens. Sits beside the service's one package. */
export function OpenPriceSteps() {
  const { t } = useT();
  return (
    <div className="rounded-[var(--radius-card)] bg-lav p-8">
      <h3 className="text-[22px] font-semibold">{t("open.howT")}</h3>
      <ol className="mt-6 flex flex-col gap-6">
        {[1, 2, 3].map((n) => (
          <li key={n} className="flex gap-4">
            <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet text-[15px] font-semibold text-paper">{n}</span>
            <div>
              <p className="pt-1 text-[17px] font-medium">{t(`open.how${n}` as DictKey)}</p>
              <p className="mt-1 text-[15.5px] leading-relaxed text-ink/75">{t(`open.how${n}d` as DictKey)}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
