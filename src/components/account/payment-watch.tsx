"use client";

import { useEffect } from "react";
import { CircleCheck, Loader2 } from "lucide-react";
import { confirmPayment } from "@/server/actions";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";

/** Seconds between checks for the gateway's confirmation, which usually lands within a few; then twice a minute for a while. */
const WAITS = [2, 2, 3, 4, 6, 8, 10, 30, 30, 30, 30, 30, 30, 30, 30];
/** The check after which the owner is asked to look. */
const ASK = 6;

/** Shown on an order whose customer just came back from paying: says it was accepted, and turns it to paid as soon as the confirmation lands. */
export function PaymentWatch({ orderId, accepted }: { orderId: string; accepted: boolean }) {
  const { t } = useT();
  const refresh = useStore((s) => s.refresh);
  useEffect(() => {
    let live = true;
    (async () => {
      for (const [i, s] of WAITS.entries()) {
        await new Promise((r) => setTimeout(r, s * 1000));
        if (!live) return;
        // A failed check says nothing about the payment, so it's simply tried again.
        const status = await confirmPayment(orderId, { last: i === ASK }).then((r) => r.status, () => "pending");
        if (!live) return;
        if (status !== "pending") return void refresh();
      }
    })();
    return () => {
      live = false;
    };
  }, [orderId, refresh]);
  return (
    <p role="status" className="mt-6 flex items-start gap-3 rounded-2xl bg-lav px-5 py-4 text-[15px] leading-relaxed">
      {accepted ? <CircleCheck size={20} className="mt-0.5 shrink-0 text-ok" /> : <Loader2 size={18} className="mt-1 shrink-0 animate-spin text-violet" />}
      {t(accepted ? "pay.acceptedD" : "pay.confirmingD")}
    </p>
  );
}
