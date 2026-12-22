"use client";

import Link from "next/link";
import { useT } from "@/lib/use-t";
import type { Service } from "@/lib/types";
import { cx } from "@/lib/format";
import { ProductShot, productFor } from "./object";
import { OrderButton } from "./order-button";

export function minPrice(s: Service) {
  return s.packages.length ? Math.min(...s.packages.map((p) => p.price)) : 0;
}

export function ServiceCard({ service, large = false, as: H = "h3" }: { service: Service; large?: boolean; as?: "h2" | "h3" }) {
  const { t, p, m } = useT();
  const monthly = service.slug === "website-maintenance";
  const fastest = service.packages.length ? Math.min(...service.packages.map((k) => k.deliveryDays)) : 0;
  const pick = service.packages.find((k) => k.popular) ?? service.packages[0];

  return (
    <article data-turn className="group relative flex flex-col overflow-hidden rounded-[26px] border border-line bg-paper transition-colors duration-300 hover:border-ink/40">
      <div className={cx("relative overflow-hidden bg-mist", large ? "aspect-[4/3]" : "aspect-[3/2]")}>
        <ProductShot name={productFor(service)} sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw" />
      </div>

      {/* body */}
      <div className="flex flex-1 flex-col p-5 md:p-6">
        <H className={cx("font-semibold tracking-tight", large ? "text-[24px]" : "text-[20px]")}>
          {/* the whole card opens the service; the order button sits above this link */}
          <Link href={`/services/${service.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {p(service.name)}
          </Link>
        </H>
        <p className="mt-1.5 text-[15px] leading-relaxed text-graphite">{p(service.tagline)}</p>
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] text-graphite">
          <span>{t("svc.pkgs").replace("{x}", String(service.packages.length))}</span>
          {!monthly && fastest > 0 && <span>{t("svc.fast").replace("{x}", String(fastest))}</span>}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-6">
          <p className="leading-tight">
            <span className="block text-[12.5px] text-graphite">{t("home.from")}</span>
            <span className="display num text-[26px] font-semibold">{m(minPrice(service))}</span>
            {monthly && <span className="text-[13px] text-graphite"> / {t("services.monthly")}</span>}
          </p>
          {pick && (
            <OrderButton
              href={`/checkout?service=${service.slug}&package=${pick.id}`}
              label={t("svc.order")}
              done={t("svc.added")}
              className="relative z-10 h-12 shrink-0 px-5 text-[14.5px]"
            />
          )}
        </div>
      </div>
    </article>
  );
}
