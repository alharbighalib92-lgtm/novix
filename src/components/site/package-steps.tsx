"use client";

import { useT } from "@/lib/use-t";
import type { DictKey } from "@/lib/i18n";
import { APP_STEPS } from "@/lib/mobile-app";
import type { Service } from "@/lib/types";
import { cx } from "@/lib/format";

function Steps({ title, rows, spread }: { title: string; rows: { name: string; text: string }[]; spread?: boolean }) {
  return (
    <div className="flex flex-col rounded-[var(--radius-card)] bg-lav p-8">
      <h3 className="text-[22px] font-semibold">{title}</h3>
      <ol className={cx("mt-6 flex flex-col gap-6", spread && "flex-1 justify-between lg:mt-10")}>
        {rows.map((r, i) => (
          <li key={r.name} className="flex gap-4">
            <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet text-[15px] font-semibold text-paper">{i + 1}</span>
            <div>
              <p className="pt-1 text-[17px] font-medium">{r.name}</p>
              <p className="mt-1 text-[15.5px] leading-relaxed text-ink/75">{r.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Beside a service's only package: how an open price is settled, or how an app is made, in the order it happens. */
export function PackageSteps({ service }: { service: Service }) {
  const { t, p } = useT();
  if (service.openPrice) return <Steps title={t("open.howT")} rows={[1, 2, 3].map((n) => ({ name: t(`open.how${n}` as DictKey), text: t(`open.how${n}d` as DictKey) }))} />;
  if (service.slug === "mobile-app-development" && service.packages.length === 1) return <Steps spread title={t("app.make")} rows={APP_STEPS.map((s) => ({ name: p(s.name), text: p(s.text) }))} />;
  return null;
}
