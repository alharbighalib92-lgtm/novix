"use client";

import { Badge } from "../ui/badge";
import { useT } from "@/lib/use-t";
import type { DictKey } from "@/lib/i18n";
import type { Order, PaymentMethod, PaymentStatus } from "@/lib/types";
import { STAGES } from "@/lib/types";
import { awaitingPrice } from "@/lib/pricing";

export function OrderStatusBadge({ order }: { order: Order }) {
  const { t } = useT();
  const tone = order.status === "completed" ? "ok" : order.status === "cancelled" ? "bad" : "violet";
  return <Badge tone={tone}>{t(`status.${order.status}` as DictKey)}</Badge>;
}

/** What the order costs, or where it starts while its final price isn't set. */
export function OrderTotal({ order }: { order: Order }) {
  const { t, m } = useT();
  return <>{awaitingPrice(order) ? `${t("open.starts")} ${m(order.total)}` : m(order.total)}</>;
}

export function PaymentBadge({ status, method, order, owner }: { status: PaymentStatus; method?: PaymentMethod; order?: Order; owner?: boolean }) {
  const { t } = useT();
  if (status === "pending" && awaitingPrice(order)) return <Badge tone="violet">{t("open.wait")}</Badge>;
  if (status === "pending" && order?.hold === "accepted") return owner ? <Badge tone="warn">{t("pay.acceptedWait")}</Badge> : <Badge tone="ok">{t("pay.accepted")}</Badge>;
  if (status === "pending" && order?.hold === "claimed") return <Badge tone="warn">{t("pay.confirming")}</Badge>;
  const tone = status === "paid" ? "ok" : status === "pending" ? "warn" : status === "refunded" ? "neutral" : "bad";
  const key = status === "pending" && ((method && method !== "transfer") || order?.quote) ? "pay.unpaid" : `pay.${status}`;
  return <Badge tone={tone}>{t(key as DictKey)}</Badge>;
}

export function progressPct(order: Order) {
  return Math.round((STAGES.indexOf(order.stage) / (STAGES.length - 1)) * 100);
}

export function ProgressBar({ order, className = "" }: { order: Order; className?: string }) {
  const { t } = useT();
  const pct = progressPct(order);
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-line ${className}`} role="progressbar" aria-label={`${t("acc.progress")}: ${t(`stage.${order.stage}` as DictKey)}`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-violet transition-[width] duration-700" style={{ width: `${Math.max(pct, 4)}%` }} />
    </div>
  );
}
