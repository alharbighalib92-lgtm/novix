"use client";

import { BadgePercent } from "lucide-react";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import { regularPrice } from "@/lib/pricing";

/** "30% off", for a discount that the price beside it already includes. */
export function OffTag({ off, className }: { off?: number; className?: string }) {
  const { t } = useT();
  if (!off) return null;
  return (
    <span className={cx("num inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-violet px-2.5 text-[13px] font-semibold leading-none text-white", className)}>
      <BadgePercent size={15} strokeWidth={2.2} aria-hidden="true" /> {t("off.tag").replace("{n}", String(off))}
    </span>
  );
}

/**
 * The price after the launch offer, crossed out beside the price that is paid.
 * Always shown with the "off.then" line, which says in words what the number is; screen readers get only that line.
 */
export function CrossedPrice({ price, off, className }: { price: number; off?: number; className?: string }) {
  const { m } = useT();
  if (!off) return null;
  return <s aria-hidden="true" className={cx("num whitespace-nowrap font-medium decoration-violet decoration-2", className)}>{m(regularPrice(price, off))}</s>;
}
