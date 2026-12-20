"use client";

import { AlertTriangle } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import type { Order } from "@/lib/types";

/** What deleting these orders also does: live ones get cancelled, paid ones still need a refund. */
export function DeleteWarnings({ orders }: { orders: Order[] }) {
  const { a } = useT();
  const payments = useStore((s) => s.payments);
  const live = orders.filter((o) => o.status === "active").length;
  const paid = orders.filter((o) => payments.some((p) => p.id === o.paymentId && p.status === "paid")).length;
  if (!live && !paid) return null;
  return (
    <ul className="flex w-full flex-col gap-1.5">
      {live > 0 && (
        <li className="flex items-start gap-2 text-[13.5px] font-medium text-bad">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {a("deleteLive").replace("{n}", String(live))}
        </li>
      )}
      {paid > 0 && (
        <li className="flex items-start gap-2 text-[13.5px] font-medium text-bad">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {a("deletePaid").replace("{n}", String(paid))}
        </li>
      )}
    </ul>
  );
}
