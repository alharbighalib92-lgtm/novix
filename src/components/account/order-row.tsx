"use client";

import Link from "next/link";
import { ServiceIcon } from "../ui/icon";
import { OrderStatusBadge, OrderTotal, ProgressBar } from "./status";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { stageKey } from "@/lib/i18n";
import type { Order } from "@/lib/types";
import { unreadCount } from "@/lib/chat";
import { UnreadBadge } from "./messages";

export function OrderRow({ order }: { order: Order }) {
  const { t, p, d } = useT();
  const svc = useStore((s) => s.services.find((x) => x.id === order.serviceId));
  return (
    <Link href={`/account/orders/${order.id}`} className="group grid gap-4 rounded-[var(--radius-card)] border border-line p-6 transition-colors hover:border-ink sm:grid-cols-12 sm:items-center">
      <div className="flex min-w-0 items-center gap-4 sm:col-span-5">
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lav text-violet">
          {svc && <ServiceIcon name={svc.icon} size={20} />}
          <span className="absolute -top-1.5 -end-1.5"><UnreadBadge count={unreadCount(order, "client")} /></span>
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold">{order.brief.projectName}</p>
          <p className="truncate text-[13.5px] text-graphite">
            <span className="num" dir="ltr">{order.id}</span> · {svc ? p(svc.name) : ""}
          </p>
        </div>
      </div>
      <div className="sm:col-span-4">
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-medium">{t(stageKey(order.stage))}</span>
          <span className="text-graphite">{t("acc.due")} <span className="num">{d(order.dueAt)}</span></span>
        </div>
        <ProgressBar order={order} className="mt-2" />
      </div>
      <div className="flex items-center justify-between gap-3 sm:col-span-3 sm:justify-end">
        <span className="num text-[15px] font-medium"><OrderTotal order={order} /></span>
        <OrderStatusBadge order={order} />
      </div>
    </Link>
  );
}
