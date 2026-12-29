"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2, Mail, Phone, Trash2, Gift } from "lucide-react";
import { GIFT_CLIP, PAST_PACKAGES } from "@/lib/brand";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { Panel } from "@/components/admin/shell";
import { Timeline } from "@/components/account/timeline";
import { Messages } from "@/components/account/messages";
import { OrderStatusBadge, OrderTotal, PaymentBadge } from "@/components/account/status";
import { Button } from "@/components/ui/button";
import { PriceSetter } from "@/components/admin/price-setter";
import { NeedsAnswers } from "@/components/site/needs";
import { DeleteWarnings } from "@/components/admin/delete-warn";
import { ArrowIcon } from "@/components/site/arrow";
import { stageKey, type DictKey } from "@/lib/i18n";
import { STAGES, type Stage } from "@/lib/types";
import { cx } from "@/lib/format";
import { awaitingPrice } from "@/lib/pricing";

export function AdminOrder({ id }: { id: string }) {
  const { a, t, p, m, d } = useT();
  const order = useStore((s) => s.orders.find((o) => o.id === id));
  const services = useStore((s) => s.services);
  const addons = useStore((s) => s.addons);
  const users = useStore((s) => s.users);
  const payment = useStore((s) => s.payments.find((x) => x.id === order?.paymentId));
  const setStage = useStore((s) => s.setStage);
  const setStatus = useStore((s) => s.setOrderStatus);
  const setPay = useStore((s) => s.setPaymentStatus);
  const [target, setTarget] = useState<Stage | null>(null);
  const [note, setNote] = useState("");
  const [flash, setFlash] = useState(false);
  const deleteOrders = useStore((s) => s.deleteOrders);
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!order) return <p className="text-graphite">{t("acc.notFound")}</p>;
  const svc = services.find((s) => s.id === order.serviceId);
  const pkg = svc?.packages.find((k) => k.id === order.packageId);
  const user = users.find((u) => u.id === order.userId);
  const cur = STAGES.indexOf(order.stage);
  const next = STAGES[cur + 1];
  const chosen = target ?? next ?? order.stage;

  const apply = () => {
    setStage(order.id, chosen, note.trim());
    setNote("");
    setTarget(null);
    setFlash(true);
    setTimeout(() => setFlash(false), 2500);
  };

  return (
    <>
      <Link href="/admin9090/orders" className="inline-flex items-center gap-2 text-sm text-graphite hover:text-ink">
        <span className="inline-flex rotate-180"><ArrowIcon size={16} /></span>{a("orders")}
      </Link>
      <div className="mt-4 mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="num text-sm text-graphite" dir="ltr">{order.id}</p>
          <h1 className="display mt-1 text-[clamp(26px,3vw,36px)] font-semibold">{order.brief.projectName}</h1>
          <p className="mt-1 text-graphite">{svc ? p(svc.name) : ""} · {p(pkg?.name ?? PAST_PACKAGES[order.packageId] ?? { ar: "", en: "" })} · <span className="num"><OrderTotal order={order} /></span></p>
          {order.gift && <p className="mt-1 flex items-center gap-2 text-[15px] font-medium text-violet"><Gift size={16} /> {p(GIFT_CLIP)}: {t("gift.free")}</p>}
        </div>
        <OrderStatusBadge order={order} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="flex flex-col gap-4 xl:col-span-7">
          {order.quote && payment?.status === "pending" && order.status !== "cancelled" && <PriceSetter key={order.quote.set ?? "new"} order={order} />}
          <Panel title={a("updateStage")}>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={a("moveTo")}>
              {STAGES.map((s, i) => (
                <button
                  key={s}
                  role="radio"
                  aria-checked={chosen === s}
                  onClick={() => setTarget(s)}
                  className={cx(
                    "flex h-10 items-center gap-2 rounded-full border px-4 text-[13.5px] transition-colors",
                    chosen === s ? "border-violet bg-violet text-paper" : i <= cur ? "border-ink/15 bg-mist text-ink" : "border-line text-graphite hover:border-ink",
                  )}
                >
                  {i < cur && <Check size={14} />}
                  {t(stageKey(s))}
                </button>
              ))}
            </div>
            <label className="mt-5 block text-sm font-medium" htmlFor="note">{a("stageNote")}</label>
            <textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={a("stageNotePh")} rows={2} className="mt-2 w-full rounded-[var(--radius-field)] border border-line px-4 py-3 text-[14.5px] focus:border-violet focus:outline-none" />
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button onClick={apply} disabled={chosen === order.stage && !note.trim()}>
                {a("moveTo")} {t(stageKey(chosen))}
              </Button>
              {flash && <span role="status" className="inline-flex items-center gap-1.5 text-sm text-ok"><Check size={16} />{a("stageUpdated")}</span>}
            </div>
          </Panel>
          <Panel title={t("acc.timeline")}><Timeline order={order} /></Panel>
        </div>

        <div className="flex flex-col gap-4 xl:col-span-5">
          <Panel title={a("customer")}>
            <p className="font-semibold">{user?.name}</p>
            {user?.company && <p className="text-[14px] text-graphite">{user.company}</p>}
            <ul className="mt-3 flex flex-col gap-1.5 text-[14px]">
              <li className="flex items-center gap-2"><Mail size={15} className="text-graphite" /><a href={`mailto:${user?.email}`} className="hover:text-violet" dir="ltr">{user?.email}</a></li>
              {user?.phone && <li className="flex items-center gap-2"><Phone size={15} className="text-graphite" /><span className="num" dir="ltr">{user.phone}</span></li>}
            </ul>
          </Panel>
          <Panel title={a("payments")} action={payment && <PaymentBadge owner status={payment.status} method={payment.method} order={order} />}>
            {payment && (
              <>
                <dl className="grid grid-cols-2 gap-3 text-[14px]">
                  <div><dt className="text-graphite">{a("method")}</dt><dd>{t(`method.${payment.method}` as DictKey)}{payment.last4 ? ` ···· ${payment.last4}` : ""}</dd></div>
                  <div><dt className="text-graphite">{a("reference")}</dt><dd className="num">{payment.reference}</dd></div>
                  <div><dt className="text-graphite">{a("amount")}</dt><dd className="num">{m(payment.amount)}</dd></div>
                  <div><dt className="text-graphite">{a("date")}</dt><dd className="num">{d(payment.createdAt)}</dd></div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  {payment.status !== "paid" && !awaitingPrice(order) && <Button size="sm" variant="accent" onClick={() => setPay(payment.id, "paid")}>{a("markPaid")}</Button>}
                  {payment.status === "paid" && <Button size="sm" variant="outline" onClick={() => setPay(payment.id, "refunded")}>{a("refund")}</Button>}
                </div>
              </>
            )}
          </Panel>
          <Panel title={a("messagesAsTeam")}><Messages order={order} as="team" /></Panel>
          <Panel title={t("acc.brief")}>
            <p className="whitespace-pre-line text-[14.5px] leading-relaxed text-ink/80">{order.brief.description}</p>
            {order.brief.links && <p className="mt-3 whitespace-pre-line break-words text-[13.5px] text-graphite">{order.brief.links}</p>}
            <dl className="mt-4 grid grid-cols-2 gap-3 text-[13.5px]">
              <div><dt className="text-graphite">{t("co.language")}</dt><dd>{order.brief.languageOther || t(`co.lang.${order.brief.language}` as DictKey)}</dd></div>
              <div><dt className="text-graphite">{t("acc.due")}</dt><dd className="num">{d(order.dueAt)}</dd></div>
              {order.brief.deadline && <div><dt className="text-graphite">{t("co.deadline")}</dt><dd className="num">{order.brief.deadline}</dd></div>}
              {order.addonIds.length > 0 && <div className="col-span-2"><dt className="text-graphite">{t("acc.extras")}</dt><dd>{addons.filter((x) => order.addonIds.includes(x.id)).map((x) => p(x.name)).join(", ")}</dd></div>}
            </dl>
            <NeedsAnswers order={order} service={svc} className="mt-5 border-t border-line pt-4" />
          </Panel>
          <Panel title={a("orderStatus")}>
            {order.status === "cancelled" ? (
              <Button size="sm" variant="outline" onClick={() => setStatus(order.id, order.stage === "delivered" ? "completed" : "active")}>{a("reopenOrder")}</Button>
            ) : (
              <Button size="sm" variant="danger" onClick={() => setStatus(order.id, "cancelled")}>{a("cancelOrder")}</Button>
            )}
            <div className="mt-5 border-t border-line pt-5">
              {asking ? (
                <div className="flex flex-col gap-3">
                  <div role="alert" className="flex flex-col gap-2">
                    <p className="text-[14px] text-ink">{a("deleteAsk").replace("{n}", "1")}</p>
                    <DeleteWarnings orders={[order]} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => setAsking(false)} disabled={busy}>{a("keepIt")}</Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={busy}
                      aria-busy={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await deleteOrders([order.id]);
                          router.push("/admin9090/orders");
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      {busy ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} {a("deleteYes")}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setAsking(true)}><Trash2 size={16} /> {a("deleteOrder")}</Button>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
