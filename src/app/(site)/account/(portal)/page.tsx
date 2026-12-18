"use client";

import { Package } from "lucide-react";
import { useStore, useSessionUser } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { OrderRow } from "@/components/account/order-row";
import { Empty } from "@/components/account/empty";
import { ButtonLink } from "@/components/ui/button";

export default function AccountHome() {
  const { t, m } = useT();
  const user = useSessionUser()!;
  const allOrders = useStore((s) => s.orders);
  const payments = useStore((s) => s.payments);
  const orders = allOrders.filter((o) => o.userId === user.id);
  const active = orders.filter((o) => o.status === "active");
  const paid = payments.filter((p) => p.userId === user.id && p.status === "paid").reduce((n, p) => n + p.amount, 0);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-[clamp(32px,4vw,48px)] font-semibold">{t("acc.overview")}</h1>
        <ButtonLink href="/checkout">{t("acc.newOrder")}</ButtonLink>
      </div>
      <dl className="mt-8 grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-3">
        {[
          [t("acc.active"), String(active.length)],
          [t("acc.completed"), String(orders.filter((o) => o.status === "completed").length)],
          [t("acc.spent"), m(paid)],
        ].map(([k, v]) => (
          <div key={k} className="bg-paper p-6">
            <dt className="text-sm text-graphite">{k}</dt>
            <dd className="display num mt-3 text-[30px] font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-12 text-[20px] font-semibold">{t("acc.recent")}</h2>
      <div className="mt-5 flex flex-col gap-3">
        {orders.length === 0 ? (
          <Empty title={t("acc.empty")} body={t("acc.emptyD")} cta={t("acc.browse")} href="/services" icon={<Package size={28} />} />
        ) : (
          orders.slice(0, 4).map((o) => <OrderRow key={o.id} order={o} />)
        )}
      </div>
    </div>
  );
}
