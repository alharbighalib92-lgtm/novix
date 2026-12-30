"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Gift } from "lucide-react";
import { GIFT_CLIP, PAST_PACKAGES } from "@/lib/brand";
import { useStore, useSessionUser } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { Timeline } from "@/components/account/timeline";
import { Messages } from "@/components/account/messages";
import { OrderStatusBadge, OrderTotal, PaymentBadge, ProgressBar, progressPct } from "@/components/account/status";
import { PaymentWatch } from "@/components/account/payment-watch";
import { Certificate } from "@/components/account/certificate";
import { Empty } from "@/components/account/empty";
import { BankDetails } from "@/components/site/bank-details";
import { NeedsAnswers } from "@/components/site/needs";
import { ArrowIcon } from "@/components/site/arrow";
import { ButtonLink } from "@/components/ui/button";
import { stageDescKey, stageKey, type DictKey } from "@/lib/i18n";
import { awaitingPrice } from "@/lib/pricing";
import { Workstation } from "@/components/three";

export function OrderDetail({ id }: { id: string }) {
  const { t, p, m, d } = useT();
  const back = useSearchParams().get("paid");
  const user = useSessionUser()!;
  const order = useStore((s) => s.orders.find((o) => o.id === id && o.userId === user.id));
  const services = useStore((s) => s.services);
  const addons = useStore((s) => s.addons);
  const payment = useStore((s) => s.payments.find((x) => x.id === order?.paymentId));

  if (!order) return <Empty title={t("acc.notFound")} body={t("acc.notFoundD")} cta={t("acc.orders")} href="/account/orders" />;

  const svc = services.find((s) => s.id === order.serviceId);
  const pkg = svc?.packages.find((k) => k.id === order.packageId);

  const waiting = awaitingPrice(order);
  // Back from the payment page, with its confirmation on the way.
  const confirming = payment?.status === "pending" && order.status !== "cancelled" && !waiting && (!!order.hold || !!back);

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
          <p className="mt-2 text-graphite">{svc ? p(svc.name) : ""} · {p(pkg?.name ?? PAST_PACKAGES[order.packageId] ?? { ar: "", en: "" })}</p>
          {order.gift && <p className="mt-2 flex items-center gap-2 text-[15px] font-medium text-violet"><Gift size={16} /> {p(GIFT_CLIP)}: {t("gift.free")}</p>}
        </div>
        <OrderStatusBadge order={order} />
      </div>
      {confirming && <PaymentWatch orderId={order.id} accepted={order.hold === "accepted" || back === "ok"} />}

      <div className="mt-8 grid overflow-hidden rounded-[var(--radius-card)] bg-ink text-paper lg:grid-cols-12">
        <div className="flex flex-col justify-between p-7 lg:col-span-5 lg:p-9">
          <div>
            <p className="text-sm text-paper/50">{t("acc.progress")}</p>
            <p className="display mt-2 text-[34px] font-medium">{t(stageKey(order.stage))}</p>
            <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-paper/65">{t(waiting && order.stage === "received" ? "open.waitD" : stageDescKey(order.stage))}</p>
          </div>
          <div className="mt-8">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-paper/50">{t("acc.progress")}</span>
              <span className="display num text-[44px] font-medium text-violet">{progressPct(order)}%</span>
            </div>
            <div className="mt-3 [&>div]:bg-paper/10">
              <ProgressBar order={order} />
            </div>
            <dl className="mt-6 grid grid-cols-3 gap-4 text-sm">
              <div><dt className="text-paper/50">{t("acc.placed")}</dt><dd className="num mt-1">{d(order.createdAt)}</dd></div>
              <div><dt className="text-paper/50">{t("acc.due")}</dt><dd className="num mt-1">{waiting ? "—" : d(order.dueAt)}</dd></div>
              <div><dt className="text-paper/50">{t("co.total")}</dt><dd className="num mt-1"><OrderTotal order={order} /></dd></div>
            </dl>
          </div>
        </div>
        <Workstation
          stage={order.stage}
          pct={progressPct(order)}
          orderId={order.id}
          label={`${t("acc.progress")}: ${t(stageKey(order.stage))}`}
          className="h-[300px] sm:h-[380px] lg:col-span-7 lg:h-auto lg:min-h-[420px]"
        />
      </div>

      <Certificate order={order} payment={payment} />

      <div className="mt-10 grid grid-cols-1 gap-10 xl:grid-cols-12">
        <section id="chat" className="scroll-mt-24 xl:col-span-7" aria-labelledby="msg-h">
          <h2 id="msg-h" className="text-[20px] font-semibold">{t("acc.messages")}</h2>
          <div className="mt-6">
            <Messages order={order} as="client" />
          </div>
        </section>
        <section className="xl:col-span-5" aria-labelledby="tl-h">
          <h2 id="tl-h" className="text-[20px] font-semibold">{t("acc.timeline")}</h2>
          <div className="mt-6"><Timeline order={order} /></div>
        </section>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-2">
        <section className="rounded-[var(--radius-card)] border border-line p-7">
          <h2 className="text-[18px] font-semibold">{t("acc.brief")}</h2>
          <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink/80">{order.brief.description}</p>
          {order.brief.links && <p className="mt-3 whitespace-pre-line break-words text-[14px] text-graphite">{order.brief.links}</p>}
          <p className="mt-4 text-sm text-graphite">{t("co.language")}: {order.brief.languageOther || t(`co.lang.${order.brief.language}` as DictKey)}</p>
          {order.addonIds.length > 0 && (
            <p className="mt-2 text-sm text-graphite">
              {t("acc.extras")}: {addons.filter((a) => order.addonIds.includes(a.id)).map((a) => p(a.name)).join("، ")}
            </p>
          )}
          <NeedsAnswers order={order} service={svc} guides className="mt-6 border-t border-line pt-5" />
        </section>
        <section className="rounded-[var(--radius-card)] border border-line p-7">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-semibold">{t("acc.receipt")}</h2>
            {payment && <PaymentBadge status={payment.status} method={payment.method} order={order} />}
          </div>
          <dl className="mt-4 flex flex-col gap-2.5 text-[14.5px]">
            <R k={t("co.subtotal")} v={m(order.subtotal)} />
            {order.discount > 0 && <R k={`${t("co.discount")} (${order.couponCode})`} v={m(order.discount, "−")} />}
            <R k={t("co.vat")} v={m(order.vat)} />
            <div className="my-1 border-t border-line" />
            <R k={waiting ? t("open.starts") : t("co.total")} v={m(order.total)} strong />
            {payment && !(order.quote && payment.status === "pending") && (
              <>
                <R k={t("acc.method")} v={t(`method.${payment.method}` as DictKey) + (payment.last4 ? ` ···· ${payment.last4}` : "")} />
                <R k={t("acc.ref")} v={payment.reference} />
              </>
            )}
          </dl>
          {order.quote && payment?.status === "pending" && order.status !== "cancelled" && (
            <p className="mt-5 rounded-2xl bg-lav px-5 py-4 text-[14.5px] leading-relaxed">{t(waiting ? "open.waitD" : "open.setD")}</p>
          )}
          {payment?.status === "pending" && !confirming && !waiting && order.status !== "cancelled" && (payment.method !== "transfer" || order.quote) && (
            <ButtonLink href={`/pay/${encodeURIComponent(order.id)}`} variant="accent" className="mt-5 w-full">{t("pay.payNow")}</ButtonLink>
          )}
          {payment?.status === "pending" && payment.method === "transfer" && !order.quote && order.status !== "cancelled" && (
            <BankDetails orderId={order.id} amount={order.total} className="mt-5" />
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
