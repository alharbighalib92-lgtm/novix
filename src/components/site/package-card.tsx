"use client";

import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { ProductBadge } from "./product-badge";
import { regularPrice } from "@/lib/pricing";
import { CrossedPrice, OffTag } from "./off-tag";
import { OrderButton } from "./order-button";
import { useT } from "@/lib/use-t";
import type { Package, Service } from "@/lib/types";
import { cx, dayCount } from "@/lib/format";

export function PackageCard({ service, pkg, as: H = "h3" }: { service: Service; pkg: Package; as?: "h2" | "h3" }) {
  const { t, p, m, locale } = useT();
  const monthly = service.slug === "website-maintenance";
  const hi = !!pkg.popular;
  const [all, setAll] = useState(false);
  const features = pkg.features[locale].length ? pkg.features[locale] : pkg.features.en;
  // A long list starts folded beside other packages; hiding one or two rows wouldn't be worth a button.
  const folded = service.packages.length > 1 && features.length > 11 && !all;
  return (
    <div
      className={cx(
        "relative flex flex-col rounded-[var(--radius-card)] p-8",
        hi ? "bg-ink text-paper" : "border border-line bg-paper",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-3">
        <H className="text-[20px] font-semibold">{p(pkg.name)}</H>
        {hi && <span className="rounded-lg bg-violet px-2.5 py-1 text-[12.5px] font-medium">{t("services.popular")}</span>}
        {pkg.badge && <ProductBadge badge={pkg.badge} className="!shadow-none" />}
      </div>
      <p className="mt-6 flex flex-wrap items-baseline gap-x-2.5">
        {service.openPrice && <span className={hi ? "text-paper/60" : "text-graphite"}>{t("open.starts")}</span>}
        <span className="display num text-[40px] font-medium">{m(pkg.price)}</span>
        {monthly && <span className={hi ? "text-paper/60" : "text-graphite"}>/ {t("services.monthly")}</span>}
        <CrossedPrice price={pkg.price} off={service.off} className={cx("text-[21px]", hi ? "text-paper/60" : "text-graphite")} />
      </p>
      {!!service.off && (
        <p className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-2">
          <OffTag off={service.off} />
          <span className="text-[14px] font-medium">{t("off.launch")}</span>
          <span className={cx("num basis-full text-[14px]", hi ? "text-paper/70" : "text-graphite")}>{t("off.then").replace("{x}", m(regularPrice(pkg.price, service.off)))}</span>
        </p>
      )}
      <dl className={cx("mt-6 grid grid-cols-2 gap-4 border-y py-5 text-sm", hi ? "border-paper/15" : "border-line")}>
        <div>
          <dt className={hi ? "text-paper/50" : "text-graphite"}>{t("services.delivery")}</dt>
          <dd className="num mt-1 font-medium">
            {monthly ? t("services.unlimited") : dayCount(pkg.deliveryDays, locale)}{service.openPrice && ` ${t("open.more")}`}
          </dd>
        </div>
        {(monthly || pkg.revisions > 0) && (
          <div>
            <dt className={hi ? "text-paper/50" : "text-graphite"}>{t("services.revisions")}</dt>
            <dd className="num mt-1 font-medium">{pkg.revisions || "—"}</dd>
          </div>
        )}
      </dl>
      {pkg.about && p(pkg.about) && <p className={cx("mt-6 text-[15px] leading-relaxed", hi ? "text-paper/85" : "text-ink/80")}>{p(pkg.about)}</p>}
      <ul className="mt-6 flex flex-1 flex-col gap-3">
        {(folded ? features.slice(0, 11) : features).map((f) => (
          <li key={f} className="flex gap-3 text-[15px] leading-snug">
            <Check size={18} className={cx("mt-px shrink-0", hi ? "text-violet" : "text-violet")} strokeWidth={2} />
            <span className={hi ? "text-paper/85" : "text-ink/80"}>{f}</span>
          </li>
        ))}
        {folded && (
          <li>
            <button onClick={() => setAll(true)} className={cx("inline-flex h-11 items-center gap-2 text-[15px] font-medium underline-offset-4 hover:underline", hi ? "text-paper" : "text-violet")}>
              {t("services.allFeatures").replace("{n}", String(features.length))} <ChevronDown size={17} />
            </button>
          </li>
        )}
      </ul>
      <OrderButton
        item={{ serviceId: service.id, packageId: pkg.id }}
        href={`/checkout?service=${service.slug}&package=${pkg.id}`}
        label={t(service.openPrice ? "open.go" : "services.choose")}
        done={t("svc.added")}
        tone={hi ? "violet" : "ink"}
        className="mt-8 w-full"
      />
    </div>
  );
}
