"use client";

import Link from "next/link";
import { ServiceIcon } from "../ui/icon";
import { useT } from "@/lib/use-t";
import type { Service } from "@/lib/types";
import { cx } from "@/lib/format";
import { ArrowIcon } from "./arrow";
import { spotlightMove } from "../motion/spotlight";
import { PlatformLogo } from "./platform-logo";

export function minPrice(s: Service) {
  return s.packages.length ? Math.min(...s.packages.map((p) => p.price)) : 0;
}

export function ServiceCard({ service, large = false, as: H = "h3" }: { service: Service; large?: boolean; as?: "h2" | "h3" }) {
  const { t, p, m } = useT();
  const monthly = service.slug === "website-maintenance";
  return (
    <Link
      onPointerMove={spotlightMove}
      href={`/services/${service.slug}`}
      className={cx(
        "spotlight group relative flex flex-col rounded-[var(--radius-card)] border border-line bg-paper p-7 transition-colors duration-300 hover:border-ink",
        large ? "min-h-[300px]" : "min-h-[260px]",
      )}
    >
      <div className="flex items-start justify-between">
        {service.platform ? (
          <PlatformLogo platform={service.platform} decorative className="h-12 w-12 rounded-2xl ring-1 ring-line transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110" />
        ) : (
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lav text-violet transition-[background-color,color,transform] duration-500 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-violet group-hover:text-paper">
            <ServiceIcon name={service.icon} size={22} />
          </span>
        )}
        <span className="text-graphite transition-[color,transform] duration-300 group-hover:text-violet group-hover:translate-x-1 group-hover:-translate-y-1 rtl:group-hover:-translate-x-1">
          <ArrowIcon up size={20} />
        </span>
      </div>
      <H className={cx("mt-auto pt-10 font-semibold tracking-tight", large ? "text-[26px]" : "text-[21px]")}>{p(service.name)}</H>
      <p className="mt-2 text-[15px] leading-relaxed text-graphite">{p(service.tagline)}</p>
      <p className="mt-5 text-sm text-graphite">
        {t("home.from")} <span className="num font-medium text-ink">{m(minPrice(service))}</span>
        {monthly && <span> / {t("services.monthly")}</span>}
      </p>
    </Link>
  );
}
