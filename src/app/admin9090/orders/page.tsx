"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, Search, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { AdminHead, Panel } from "@/components/admin/shell";
import { OrderStatusBadge, OrderTotal, PaymentBadge, ProgressBar } from "@/components/account/status";
import { stageKey, type DictKey } from "@/lib/i18n";
import { STAGES, type Order } from "@/lib/types";
import { cx } from "@/lib/format";
import { unreadCount } from "@/lib/chat";
import { UnreadBadge } from "@/components/account/messages";
import { Button } from "@/components/ui/button";
import { DeleteWarnings } from "@/components/admin/delete-warn";

export default function AdminOrders() {
  const { a, t, d, p } = useT();
  const orders = useStore((s) => s.orders);
  const users = useStore((s) => s.users);
  const services = useStore((s) => s.services);
  const payments = useStore((s) => s.payments);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | Order["status"]>("all");
  const [stage, setStage] = useState<"all" | Order["stage"]>("all");
  const deleteOrders = useStore((s) => s.deleteOrders);
  const [picked, setPicked] = useState<string[]>([]);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  const name = (id: string) => users.find((u) => u.id === id)?.name ?? "—";
  const list = orders.filter((o) => {
    if (status !== "all" && o.status !== status) return false;
    if (stage !== "all" && o.stage !== stage) return false;
    const s = q.trim().toLowerCase();
    return !s || o.id.toLowerCase().includes(s) || o.brief.projectName.toLowerCase().includes(s) || name(o.userId).toLowerCase().includes(s);
  });
  const sel = picked.filter((id) => orders.some((o) => o.id === id));
  const allOn = list.length > 0 && list.every((o) => sel.includes(o.id));
  const toggle = (id: string) => setPicked((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
  const toggleAll = () => setPicked(allOn ? sel.filter((id) => !list.some((o) => o.id === id)) : [...new Set([...sel, ...list.map((o) => o.id)])]);
  const remove = async () => {
    setBusy(true);
    try {
      await deleteOrders(sel);
      setPicked([]);
      setAsking(false);
    } finally {
      setBusy(false);
    }
  };
  const n = String(sel.length);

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
      {sel.length > 0 && (
        <div role="region" aria-label={a("selectedN").replace("{n}", n)} className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-bad/25 bg-bad/5 px-5 py-4">
          {asking ? (
            <>
              <div className="flex flex-1 flex-col gap-2" role="alert">
                <p className="text-[14.5px] text-ink">{a("deleteAsk").replace("{n}", n)}</p>
                <DeleteWarnings orders={orders.filter((o) => sel.includes(o.id))} />
              </div>
              <Button size="sm" variant="outline" onClick={() => setAsking(false)} disabled={busy}>{a("keepIt")}</Button>
              <Button size="sm" variant="danger" onClick={remove} disabled={busy} aria-busy={busy}>
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} {a("deleteYes")}
              </Button>
            </>
          ) : (
            <>
              <p className="flex-1 text-[14.5px] font-medium">{a("selectedN").replace("{n}", n)}</p>
              <Button size="sm" variant="danger" onClick={() => setAsking(true)}><Trash2 size={16} /> {a("deleteN").replace("{n}", n)}</Button>
            </>
          )}
        </div>
      )}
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
                  <th className="w-12 ps-6 py-2.5 text-start font-normal">
                    <input type="checkbox" checked={allOn} onChange={toggleAll} aria-label={a("selectAll")} className="size-[18px] accent-violet" />
                  </th>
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
                    <tr key={o.id} className={cx("border-b border-line last:border-0 hover:bg-mist", sel.includes(o.id) && "bg-lav/40")}>
                      <td className="w-12 ps-6 py-3.5">
                        <input type="checkbox" checked={sel.includes(o.id)} onChange={() => toggle(o.id)} aria-label={`${a("selectOrder")} ${o.id}`} className="size-[18px] accent-violet" />
                      </td>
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
                      <td className="num px-6 py-3.5"><OrderTotal order={o} /></td>
                      <td className="px-6 py-3.5">{pay && <PaymentBadge owner status={pay.status} method={pay.method} order={o} />}</td>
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
