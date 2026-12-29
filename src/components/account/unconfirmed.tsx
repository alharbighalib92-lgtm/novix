"use client";

import { useEffect, useState } from "react";
import { myUnconfirmed } from "@/server/actions";
import { ButtonLink } from "@/components/ui/button";
import { useT } from "@/lib/use-t";

/** Orders the customer went to pay for with no confirmation since: they say whether they paid, or finish paying. */
export function UnconfirmedOrders() {
  const { t, m } = useT();
  const [list, setList] = useState<Awaited<ReturnType<typeof myUnconfirmed>>>([]);
  useEffect(() => {
    let live = true;
    myUnconfirmed().then((l) => live && setList(l), () => {});
    return () => {
      live = false;
    };
  }, []);
  return list.map((o) => {
    const path = `/pay/${encodeURIComponent(o.orderId)}`;
    return (
      <div key={o.orderId} className="rounded-[var(--radius-card)] bg-lav p-6">
        <p className="font-semibold">{o.name}</p>
        <p className="mt-1 text-[14px] text-graphite"><span className="num" dir="ltr">{o.orderId}</span> · {m(o.amount)}</p>
        <p className="mt-3 text-[15px] leading-relaxed">{t("pay.didPay")}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <ButtonLink href={`${path}/done`} size="sm">{t("pay.iPaid")}</ButtonLink>
          <ButtonLink href={path} size="sm" variant="outline">{t("pay.title")}</ButtonLink>
        </div>
      </div>
    );
  });
}
