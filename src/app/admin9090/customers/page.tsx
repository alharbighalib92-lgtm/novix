"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { AdminHead, Panel } from "@/components/admin/shell";
import { OrderStatusBadge } from "@/components/account/status";
import { stageKey } from "@/lib/i18n";
import { cx } from "@/lib/format";

export default function Customers() {
  const { a, t, m, d } = useT();
  const users = useStore((s) => s.users);
  const orders = useStore((s) => s.orders);
  const payments = useStore((s) => s.payments);
  const [open, setOpen] = useState<string | null>(null);
  const clients = users.filter((u) => u.role === "client");

  return (
    <>
      <AdminHead title={a("customers")} />
      <Panel>
        {clients.length === 0 ? <p className="py-8 text-center text-graphite">{a("noCustomers")}</p> : (
          <ul className="-mx-6 divide-y divide-line">
            {clients.map((u) => {
              const os = orders.filter((o) => o.userId === u.id);
              const spent = payments.filter((p) => p.userId === u.id && p.status === "paid").reduce((n, p) => n + p.amount, 0);
              const isOpen = open === u.id;
              return (
                <li key={u.id}>
                  <button onClick={() => setOpen(isOpen ? null : u.id)} aria-expanded={isOpen} className="grid w-full items-center gap-3 px-6 py-4 text-start hover:bg-mist sm:grid-cols-[1.5fr_1.5fr_90px_130px_120px_24px]">
                    <span className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lav text-[13px] font-semibold text-violet">{u.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>
                      <span>
                        <span className="block font-medium">{u.name}</span>
                        {u.company && <span className="block text-[12.5px] text-graphite">{u.company}</span>}
                      </span>
                    </span>
                    <span className="truncate text-[14px] text-graphite" dir="ltr">{u.email}</span>
                    <span className="num text-[14px]">{os.length} <span className="text-graphite">{a("orderCount")}</span></span>
                    <span className="num text-[14px]">{m(spent)}</span>
                    <span className="num text-[13px] text-graphite">{d(u.createdAt)}</span>
                    <ChevronDown size={17} className={cx("text-graphite transition-transform", isOpen && "rotate-180")} />
                  </button>
                  {isOpen && (
                    <div className="bg-mist px-6 py-4">
                      {os.length === 0 ? <p className="text-[14px] text-graphite">{t("acc.empty")}</p> : (
                        <ul className="flex flex-col gap-2">
                          {os.map((o) => (
                            <li key={o.id} className="flex flex-wrap items-center gap-4 rounded-xl bg-paper px-4 py-3 text-[14px]">
                              <Link href={`/admin9090/orders/${o.id}`} className="num font-medium hover:text-violet" dir="ltr">{o.id}</Link>
                              <span className="flex-1">{o.brief.projectName}</span>
                              <span className="text-graphite">{t(stageKey(o.stage))}</span>
                              <span className="num">{m(o.total)}</span>
                              <OrderStatusBadge order={o} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
