"use client";

import { useState } from "react";
import { Check, Loader2, Send } from "lucide-react";
import { Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { quoteTotals } from "@/lib/pricing";
import type { Order } from "@/lib/types";

/** Where the owner sets the final price of an open-price order. The customer can pay only after this. */
export function PriceSetter({ order }: { order: Order }) {
  const { a, m } = useT();
  const save = useStore((s) => s.setOrderPrice);
  const coupon = useStore((s) => s.coupons.find((c) => c.code === order.couponCode)) ?? null;
  const [price, setPrice] = useState(String(order.quote!.price));
  const from = new Date(order.quote!.set ?? order.createdAt).getTime();
  const [days, setDays] = useState(String(Math.max(1, Math.round((new Date(order.dueAt).getTime() - from) / 864e5))));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const value = Number(price);
  const ok = value > 0 && value <= 1_000_000 && Number(days) >= 1 && Number(days) <= 730;
  const total = ok ? quoteTotals(order, value, coupon).total : null;
  const extras = order.subtotal - order.quote!.price;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await save({ orderId: order.id, price: value, days: Number(days) });
      if (r) setErr(a(r === "paid" ? "priceErrPaid" : "priceErrPaying"));
    } catch {
      setErr(a("priceErr"));
    }
    setBusy(false);
  };

  return (
    <Panel title={a("finalPrice")}>
      <p className="text-[14.5px] leading-relaxed text-graphite">{a(order.quote!.set ? "finalPriceSet" : "finalPriceD")}</p>
      <form onSubmit={send} noValidate className="mt-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={a("finalPriceF")}>{(id) => <Input id={id} type="number" inputMode="decimal" min={1} step="any" className="num" value={price} onChange={(e) => setPrice(e.target.value)} />}</Field>
          <Field label={a("finalDays")}>{(id) => <Input id={id} type="number" inputMode="numeric" min={1} max={730} className="num" value={days} onChange={(e) => setDays(e.target.value)} />}</Field>
        </div>
        <p className="mt-4 flex flex-wrap items-baseline gap-x-2 text-[14.5px]">
          <span className="text-graphite">{a("finalPays")}</span>
          <span className="num text-[20px] font-semibold">{total === null ? "—" : m(total)}</span>
          {extras > 0 && <span className="num text-[13.5px] text-graphite">{a("finalExtras").replace("{x}", m(extras))}</span>}
          {order.couponCode && <span className="text-[13.5px] text-graphite">{a("finalCoupon").replace("{x}", order.couponCode)}</span>}
        </p>
        <Button type="submit" variant="accent" className="mt-4" disabled={!ok || busy} aria-busy={busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} {a(order.quote!.set ? "finalResend" : "finalSend")}
        </Button>
        {order.quote!.set && !err && <p role="status" className="mt-3 flex items-center gap-1.5 text-sm text-ok"><Check size={16} /> {a("finalSent")}</p>}
        {err && <p role="alert" className="mt-3 rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">{err}</p>}
      </form>
    </Panel>
  );
}
