"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Bell } from "lucide-react";
import { useStore, useSessionUser } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { Empty } from "@/components/account/empty";
import { cx } from "@/lib/format";

export default function Notifications() {
  const { t, p, d } = useT();
  const user = useSessionUser()!;
  const all = useStore((s) => s.notices);
  const markRead = useStore((s) => s.markNoticesRead);
  const list = all.filter((n) => n.userId === user.id || n.userId === null);
  const unreadIds = new Set(list.filter((n) => !n.readBy.includes(user.id)).map((n) => n.id));
  // Remember which were unread when the page opened, then mark them read.
  useEffect(() => {
    const id = setTimeout(() => markRead(user.id), 1200);
    return () => clearTimeout(id);
  }, [markRead, user.id]);

  return (
    <div>
      <h1 className="display text-[clamp(32px,4vw,48px)] font-semibold">{t("acc.notifications")}</h1>
      <div className="mt-8">
        {list.length === 0 ? (
          <Empty title={t("acc.noNotices")} body={t("acc.noNoticesD")} icon={<Bell size={28} />} />
        ) : (
          <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
            {list.map((n) => {
              const body = (
                <div className="flex gap-4 p-6">
                  <span className={cx("mt-2 h-2 w-2 shrink-0 rounded-full", unreadIds.has(n.id) ? "bg-violet" : "bg-transparent")} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <p className="font-semibold">{p(n.title)}</p>
                      <time className="num text-[13px] text-graphite">{d(n.createdAt, true)}</time>
                    </div>
                    <p className="mt-1 text-[15px] text-graphite">{p(n.body)}</p>
                  </div>
                </div>
              );
              return (
                <li key={n.id}>
                  {n.orderId ? <Link href={`/account/orders/${n.orderId}`} className="block hover:bg-mist">{body}</Link> : body}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
