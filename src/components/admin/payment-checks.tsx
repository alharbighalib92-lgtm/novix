"use client";

import { useEffect, useState } from "react";
import { paymentChecks } from "@/server/actions";
import { Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import type { AdminKey } from "@/lib/i18n-admin";

/** Payments Tuwaiq Pay hasn't confirmed, for the owner to compare with its dashboard, and whether its notices arrive at all. */
export function PaymentChecks() {
  const { a, m, locale } = useT();
  const payments = useStore((s) => s.payments);
  const wallets = useStore((s) => s.wallets);
  const setPay = useStore((s) => s.setPaymentStatus);
  const approve = useStore((s) => s.approveTopUp);
  const [data, setData] = useState<Awaited<ReturnType<typeof paymentChecks>> | null>(null);
  useEffect(() => {
    let live = true;
    paymentChecks().then((d) => live && setData(d), () => {});
    return () => {
      live = false;
    };
  }, [payments, wallets]);
  if (!data) return null;
  const when = (iso: string) => new Date(iso).toLocaleString(locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Riyadh" });
  const n = data.notice;
  return (
    <Panel title={a("pcTitle")} className="mb-4">
      <p className="rounded-2xl bg-lav px-5 py-4 text-[14.5px] leading-relaxed">
        {n ? a(`pc_${n.result}` as AdminKey) : a("pcNone")}
        {n && <span className="mt-1 block text-[13px] text-graphite">{when(n.at)}{n.billId && <> · <span className="num" dir="ltr">{n.billId}</span></>}</span>}
      </p>
      {data.list.length > 0 && (
        <>
          <p className="mt-5 text-[14px] leading-relaxed text-graphite">{a("pcD")}</p>
          <ul className="mt-2">
            {data.list.map((o) => (
              <li key={o.orderId} className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4 last:border-0">
                <div className="min-w-0">
                  <p className="font-medium">{o.customer} · {m(o.amount)}{o.topup && <> · {a("pcTopUp")}</>}</p>
                  <p className="mt-1 text-[13px] text-graphite"><span className="num" dir="ltr">{o.orderId}</span> · {a("pcBill")} <span className="num" dir="ltr">{o.billId}</span> · {when(o.at)}</p>
                </div>
                <Button size="sm" variant="accent" onClick={() => (o.topup ? approve(o.orderId) : setPay(o.paymentId, "paid"))}>{a("markPaid")}</Button>
              </li>
            ))}
          </ul>
        </>
      )}
      {data.settled.length > 0 && (
        <>
          <p className="mt-5 text-[14px] leading-relaxed text-graphite">{a("pcAuto")}</p>
          <ul className="mt-2">
            {data.settled.map((o) => (
              <li key={o.billId} className="border-b border-line py-4 last:border-0">
                <p className="font-medium">{o.customer} · {m(o.amount)}{o.topup && <> · {a("pcTopUp")}</>}</p>
                <p className="mt-1 text-[13px] text-graphite"><span className="num" dir="ltr">{o.orderId}</span> · {a("pcBill")} <span className="num" dir="ltr">{o.billId}</span> · {when(o.at)}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}
