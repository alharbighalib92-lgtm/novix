"use client";

import { useStore, useSessionUser } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { OrderRow } from "@/components/account/order-row";
import { UnconfirmedOrders } from "@/components/account/unconfirmed";
import { Empty } from "@/components/account/empty";
import { Object3D } from "@/components/site/object";
import { ButtonLink } from "@/components/ui/button";

export default function Orders() {
  const { t } = useT();
  const user = useSessionUser()!;
  const all = useStore((s) => s.orders);
  const orders = all.filter((o) => o.userId === user.id);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-[clamp(32px,4vw,48px)] font-semibold">{t("acc.orders")}</h1>
        <ButtonLink href="/checkout">{t("acc.newOrder")}</ButtonLink>
      </div>
      <div className="mt-8 flex flex-col gap-3">
        <UnconfirmedOrders />
        {orders.length === 0 ? (
          <Empty title={t("acc.empty")} body={t("acc.emptyD")} cta={t("acc.browse")} href="/services" icon={<Object3D name="parcel" mode="once" className="-ms-4 w-[190px]" />} />
        ) : (
          orders.map((o) => <OrderRow key={o.id} order={o} />)
        )}
      </div>
    </div>
  );
}
