"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { AdminHead, Panel } from "@/components/admin/shell";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { OrderStatusBadge } from "@/components/account/status";
import { stageKey } from "@/lib/i18n";

export default function AdminHome() {
  const { a, t, m, p, locale } = useT();
  const orders = useStore((s) => s.orders);
  const payments = useStore((s) => s.payments);
  const users = useStore((s) => s.users);
  const services = useStore((s) => s.services);
  const inquiries = useStore((s) => s.inquiries);

  const paid = payments.filter((x) => x.status === "paid");
  const pending = payments.filter((x) => x.status === "pending");
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1));
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-ca-gregory" : "en-GB", { month: "short" });
  const data = months.map((mo) => ({
    label: fmt.format(mo),
    value: paid
      .filter((x) => {
        const dt = new Date(x.paidAt ?? x.createdAt);
        return dt.getFullYear() === mo.getFullYear() && dt.getMonth() === mo.getMonth();
      })
      .reduce((n, x) => n + x.amount, 0),
  }));
  const userName = (id: string) => users.find((u) => u.id === id)?.name ?? "—";

  const tiles: [string, string, string?][] = [
    [a("kRevenue"), m(paid.reduce((n, x) => n + x.amount, 0))],
    [a("kActive"), String(orders.filter((o) => o.status === "active").length)],
    [a("kPending"), String(pending.length), pending.length ? m(pending.reduce((n, x) => n + x.amount, 0)) : undefined],
    [a("kCustomers"), String(users.filter((u) => u.role === "client").length)],
  ];

  return (
    <>
      <AdminHead title={a("overview")} />
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(([k, v, sub]) => (
          <div key={k} className="rounded-[22px] bg-paper p-6">
            <dt className="text-[13.5px] text-graphite">{k}</dt>
            <dd className="display num mt-3 whitespace-nowrap text-[clamp(22px,2.1vw,30px)] font-medium">{v}</dd>
            {sub && <dd className="num mt-1 text-[13px] text-warn">{sub}</dd>}
          </div>
        ))}
      </dl>

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <Panel title={a("revenueByMonth")} className="xl:col-span-7">
          <RevenueChart data={data} />
        </Panel>
        <Panel title={a("newInquiries")} action={<Link href="/admin/inquiries" className="text-[13px] text-graphite hover:text-ink">{a("viewAll")}</Link>} className="xl:col-span-5">
          <ul className="flex flex-col divide-y divide-line">
            {inquiries.filter((i) => !i.handled).slice(0, 4).map((i) => (
              <li key={i.id} className="py-3 first:pt-0">
                <p className="text-[14.5px] font-medium">{i.name} <span className="font-normal text-graphite">· {i.topic}</span></p>
                <p className="mt-0.5 line-clamp-2 text-[13.5px] text-graphite">{i.message}</p>
              </li>
            ))}
            {!inquiries.some((i) => !i.handled) && <li className="text-[14px] text-graphite">{a("noInquiries")}</li>}
          </ul>
        </Panel>
      </div>

      <Panel title={a("recentOrders")} action={<Link href="/admin/orders" className="text-[13px] text-graphite hover:text-ink">{a("viewAll")}</Link>} className="mt-4">
        <div className="-mx-6 overflow-x-auto">
          <table className="w-full min-w-[720px] text-[14px]">
            <thead>
              <tr className="border-b border-line text-graphite">
                {[a("order"), a("customer"), a("service"), a("stage"), a("total"), a("status")].map((h) => (
                  <th key={h} className="px-6 py-2.5 text-start font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 6).map((o) => {
                const svc = services.find((s) => s.id === o.serviceId);
                return (
                  <tr key={o.id} className="border-b border-line last:border-0 hover:bg-mist">
                    <td className="px-6 py-3"><Link href={`/admin/orders/${o.id}`} className="num font-medium hover:text-violet" dir="ltr">{o.id}</Link></td>
                    <td className="px-6 py-3">{userName(o.userId)}</td>
                    <td className="px-6 py-3 text-graphite">{svc ? p(svc.name) : "—"}</td>
                    <td className="px-6 py-3">{t(stageKey(o.stage))}</td>
                    <td className="num px-6 py-3">{m(o.total)}</td>
                    <td className="px-6 py-3"><OrderStatusBadge order={o} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
