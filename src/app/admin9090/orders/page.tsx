"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { AdminHead, Panel } from "@/components/admin/shell";
import { OrderStatusBadge, PaymentBadge, ProgressBar } from "@/components/account/status";
import { stageKey, type DictKey } from "@/lib/i18n";
import { STAGES, type Order } from "@/lib/types";
import { cx } from "@/lib/format";
import { unreadCount } from "@/lib/chat";
import { UnreadBadge } from "@/components/account/messages";

export default function AdminOrders() {
  const { a, t, m, d, p } = useT();
  const orders = useStore((s) => s.orders);
  const users = useStore((s) => s.users);
  const services = useStore((s) => s.services);
  const payments = useStore((s) => s.payments);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | Order["status"]>("all");
  const [stage, setStage] = useState<"all" | Order["stage"]>("all");

  const name = (id: string) => users.find((u) => u.id === id)?.name ?? "—";
  const list = orders.filter((o) => {
    if (status !== "all" && o.status !== status) return false;
    if (stage !== "all" && o.stage !== stage) return false;
    const s = q.trim().toLowerCase();
    return !s || o.id.toLowerCase().includes(s) || o.brief.projectName.toLowerCase().includes(s) || name(o.userId).toLowerCase().includes(s);
  });

  return (
    <>
      <AdminHead title={a("orders")} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative min-w-[260px] flex-1">
          <span className="sr-only">{a("search")}</span>
          <Search size={17} className="absolute start-4 top-1/2 -translate-y-1/2 text-graphite" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={a("search")} className="h-11 w-full rounded-full border border-line bg-paper ps-11 pe-4 text-[14.5px] focus:border-violet focus:outline-none" />
        </label>
        <div className="flex gap-1 rounded-full bg-paper p-1" role="group" aria-label={a("status")}>
          {(["all", "active", "completed", "cancelled"] as const).map((s) => (
            <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s} className={cx("h-9 rounded-full px-4 text-[13.5px]", status === s ? "bg-ink text-paper" : "text-graphite hover:text-ink")}>
              {s === "all" ? a("all") : t(`status.${s}` as DictKey)}
            </button>
          ))}
        </div>
        <select value={stage} onChange={(e) => setStage(e.target.value as typeof stage)} aria-label={a("stage")} className="h-11 rounded-full border border-line bg-paper px-4 text-[14px]">
          <option value="all">{a("stage")}: {a("all")}</option>
          {STAGES.map((s) => <option key={s} value={s}>{t(stageKey(s))}</option>)}
        </select>
      </div>
      <Panel>
        {list.length === 0 ? (
          <div className="py-10 text-center">
            <p className="font-medium">{a("noOrders")}</p>
            <p className="mt-1 text-[14px] text-graphite">{a("noOrdersD")}</p>
          </div>
        ) : (
          <div className="-mx-6 overflow-x-auto">
            <table className="w-full min-w-[900px] text-[14px]">
              <thead>
                <tr className="border-b border-line text-graphite">
                  {[a("order"), a("customer"), a("service"), a("stage"), a("date"), a("total"), a("payments"), a("status")].map((h) => (
                    <th key={h} className="px-6 py-2.5 text-start font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((o) => {
                  const svc = services.find((s) => s.id === o.serviceId);
                  const pay = payments.find((x) => x.id === o.paymentId);
                  return (
                    <tr key={o.id} className="border-b border-line last:border-0 hover:bg-mist">
                      <td className="px-6 py-3.5">
                        <span className="flex items-center gap-2">
                          <Link href={`/admin9090/orders/${o.id}`} className="num font-medium hover:text-violet" dir="ltr">{o.id}</Link>
                          <UnreadBadge count={unreadCount(o, "team")} />
                        </span>
                        <p className="max-w-[180px] truncate text-[12.5px] text-graphite">{o.brief.projectName}</p>
                      </td>
                      <td className="px-6 py-3.5">{name(o.userId)}</td>
                      <td className="px-6 py-3.5 text-graphite">{svc ? p(svc.name) : "—"}</td>
                      <td className="w-40 px-6 py-3.5">
                        <span className="text-[13px]">{t(stageKey(o.stage))}</span>
                        <ProgressBar order={o} className="mt-1.5" />
                      </td>
                      <td className="num px-6 py-3.5 text-graphite">{d(o.createdAt)}</td>
                      <td className="num px-6 py-3.5">{m(o.total)}</td>
                      <td className="px-6 py-3.5">{pay && <PaymentBadge status={pay.status} method={pay.method} />}</td>
                      <td className="px-6 py-3.5"><OrderStatusBadge order={o} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
