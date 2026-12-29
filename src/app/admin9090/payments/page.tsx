"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { PaymentChecks } from "@/components/admin/payment-checks";
import { AdminHead, Panel } from "@/components/admin/shell";
import { PaymentBadge } from "@/components/account/status";
import { Button } from "@/components/ui/button";
import { awaitingPrice } from "@/lib/pricing";
import type { DictKey } from "@/lib/i18n";

export default function Payments() {
  const { a, t, m, d } = useT();
  const payments = useStore((s) => s.payments);
  const users = useStore((s) => s.users);
  const setPay = useStore((s) => s.setPaymentStatus);
  const orders = useStore((s) => s.orders);
  // An order still waiting for its final price isn't money on the way yet.
  const waiting = (orderId: string) => awaitingPrice(orders.find((o) => o.id === orderId));
  const sum = (st: string) => payments.filter((p) => p.status === st && !(st === "pending" && waiting(p.orderId))).reduce((n, p) => n + p.amount, 0);
  return (
    <>
      <AdminHead title={a("payments")} />
      <dl className="mb-4 grid gap-4 sm:grid-cols-3">
        {(["paid", "pending", "refunded"] as const).map((st) => (
          <div key={st} className="rounded-[26px] glass p-6">
            <dt className="text-[13.5px] text-graphite">{t(`pay.${st}` as DictKey)}</dt>
            <dd className="display num mt-3 text-[26px] font-medium">{m(sum(st))}</dd>
          </div>
        ))}
      </dl>
      <PaymentChecks />
      <Panel>
        <div className="relative -mx-6 overflow-x-auto">
          <table className="w-full min-w-[820px] text-[14px]">
            <thead>
              <tr className="border-b border-line text-graphite">
                {[a("reference"), a("order"), a("customer"), a("method"), a("date"), a("amount"), a("status")].map((h, i) => (
                  <th key={i} className="px-6 py-2.5 text-start font-normal">{h}</th>
                ))}
                <th className="px-6 py-2.5"><span className="sr-only">{a("markPaid")}</span></th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-b border-line last:border-0">
                  <td className="num px-6 py-3.5">{p.reference}</td>
                  <td className="px-6 py-3.5">{orders.some((o) => o.id === p.orderId) ? <Link href={`/admin9090/orders/${p.orderId}`} className="num hover:text-violet" dir="ltr">{p.orderId}</Link> : <span className="num" dir="ltr">{p.orderId}</span>}</td>
                  <td className="px-6 py-3.5">{users.find((u) => u.id === p.userId)?.name}</td>
                  <td className="px-6 py-3.5 text-graphite">{t(`method.${p.method}` as DictKey)}{p.last4 ? ` ···· ${p.last4}` : ""}</td>
                  <td className="num px-6 py-3.5 text-graphite">{d(p.createdAt)}</td>
                  <td className="num px-6 py-3.5 font-medium">{m(p.amount)}</td>
                  <td className="px-6 py-3.5"><PaymentBadge owner status={p.status} method={p.method} order={orders.find((o) => o.id === p.orderId)} /></td>
                  <td className="px-6 py-3.5 text-end">
                    {p.status === "pending" && !waiting(p.orderId) && <Button size="sm" variant="accent" onClick={() => setPay(p.id, "paid")}>{a("markPaid")}</Button>}
                    {p.status === "paid" && <Button size="sm" variant="ghost" onClick={() => setPay(p.id, "refunded")}>{a("refund")}</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
