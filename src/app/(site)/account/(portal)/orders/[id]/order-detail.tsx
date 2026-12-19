"use client";

import Link from "next/link";
import { useStore, useSessionUser } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { Timeline } from "@/components/account/timeline";
import { Messages } from "@/components/account/messages";
import { OrderStatusBadge, PaymentBadge, ProgressBar, progressPct } from "@/components/account/status";
import { Empty } from "@/components/account/empty";
import { ArrowIcon } from "@/components/site/arrow";
import { ButtonLink } from "@/components/ui/button";
import { stageKey, type DictKey } from "@/lib/i18n";

export function OrderDetail({ id }: { id: string }) {
  const { t, p, m, d } = useT();
  const user = useSessionUser()!;
  const order = useStore((s) => s.orders.find((o) => o.id === id && o.userId === user.id));
  const services = useStore((s) => s.services);
  const addons = useStore((s) => s.addons);
  const payment = useStore((s) => s.payments.find((x) => x.id === order?.paymentId));

  if (!order) return <Empty title={t("acc.notFound")} body={t("acc.notFoundD")} cta={t("acc.orders")} href="/account/orders" />;

  const svc = services.find((s) => s.id === order.serviceId);
  const pkg = svc?.packages.find((k) => k.id === order.packageId);

  return (
    <div>
      <Link href="/account/orders" className="inline-flex items-center gap-2 text-sm text-graphite hover:text-ink">
        <span className="inline-flex rotate-180"><ArrowIcon size={16} /></span>
        {t("acc.orders")}
      </Link>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="num text-sm text-graphite" dir="ltr">{order.id}</p>
          <h1 className="display mt-2 text-[clamp(28px,3.6vw,44px)] font-semibold">{order.brief.projectName}</h1>
          <p className="mt-2 text-graphite">{svc ? p(svc.name) : ""} · {pkg ? p(pkg.name) : ""}</p>
        </div>
        <OrderStatusBadge order={order} />
      </div>

      <div className="mt-8 rounded-[var(--radius-card)] bg-ink p-7 text-paper">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="text-sm text-paper/50">{t("acc.progress")}</p>
            <p className="display mt-2 text-[32px] font-medium">{t(stageKey(order.stage))}</p>
          </div>
          <p className="display num text-[44px] font-medium text-violet">{progressPct(order)}%</p>
        </div>
        <div className="mt-5 [&>div]:bg-paper/10">
          <ProgressBar order={order} />
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
          <div><dt className="text-paper/50">{t("acc.placed")}</dt><dd className="num mt-1">{d(order.createdAt)}</dd></div>
          <div><dt className="text-paper/50">{t("acc.due")}</dt><dd className="num mt-1">{d(order.dueAt)}</dd></div>
          <div><dt className="text-paper/50">{t("co.total")}</dt><dd className="num mt-1">{m(order.total)}</dd></div>
        </dl>
      </div>

      <div className="mt-10 grid gap-10 xl:grid-cols-12">
        <section className="xl:col-span-7" aria-labelledby="tl-h">
          <h2 id="tl-h" className="text-[20px] font-semibold">{t("acc.timeline")}</h2>
          <div className="mt-6"><Timeline order={order} /></div>
        </section>
        <section className="xl:col-span-5" aria-labelledby="msg-h">
          <h2 id="msg-h" className="text-[20px] font-semibold">{t("acc.messages")}</h2>
          <div className="mt-6 rounded-[var(--radius-card)] border border-line p-5">
            <Messages order={order} as="client" />
          </div>
        </section>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-2">
        <section className="rounded-[var(--radius-card)] border border-line p-7">
          <h2 className="text-[18px] font-semibold">{t("acc.brief")}</h2>
          <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink/80">{order.brief.description}</p>
          {order.brief.links && <p className="mt-3 whitespace-pre-line break-words text-[14px] text-graphite">{order.brief.links}</p>}
          <p className="mt-4 text-sm text-graphite">{t("co.language")}: {t(`co.lang.${order.brief.language}` as DictKey)}</p>
          {order.addonIds.length > 0 && (
            <p className="mt-2 text-sm text-graphite">
              {t("acc.extras")}: {addons.filter((a) => order.addonIds.includes(a.id)).map((a) => p(a.name)).join("، ")}
            </p>
          )}
        </section>
        <section className="rounded-[var(--radius-card)] border border-line p-7">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-semibold">{t("acc.receipt")}</h2>
            {payment && <PaymentBadge status={payment.status} method={payment.method} />}
          </div>
          <dl className="mt-4 flex flex-col gap-2.5 text-[14.5px]">
            <R k={t("co.subtotal")} v={m(order.subtotal)} />
            {order.discount > 0 && <R k={`${t("co.discount")} (${order.couponCode})`} v={`−${m(order.discount)}`} />}
            <R k={t("co.vat")} v={m(order.vat)} />
            <div className="my-1 border-t border-line" />
            <R k={t("co.total")} v={m(order.total)} strong />
            {payment && (
              <>
                <R k={t("acc.method")} v={t(`method.${payment.method}` as DictKey) + (payment.last4 ? ` ···· ${payment.last4}` : "")} />
                <R k={t("acc.ref")} v={payment.reference} />
              </>
            )}
          </dl>
          {payment?.status === "pending" && payment.method !== "transfer" && (
            <ButtonLink href={`/pay/${encodeURIComponent(order.id)}`} variant="accent" className="mt-5 w-full">{t("pay.payNow")}</ButtonLink>
          )}
        </section>
      </div>
    </div>
  );
}

function R({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className={strong ? "font-semibold" : "text-graphite"}>{k}</dt>
      <dd className={`num ${strong ? "font-semibold" : ""}`}>{v}</dd>
    </div>
  );
}
