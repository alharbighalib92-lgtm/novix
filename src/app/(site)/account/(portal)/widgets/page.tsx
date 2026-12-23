"use client";

import { useState } from "react";
import { useStore, useSessionUser } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import { stageKey, type DictKey } from "@/lib/i18n";
import { unreadCount } from "@/lib/chat";
import { BarsTile, CalendarTile, ChatTile, ClockTile, dayKey, LaunchTile, RoadTile, WalletTile, WidgetWall } from "@/components/widgets/tiles";
import { awaitingPrice } from "@/lib/pricing";
import { bubbles, days, daysTo, eta, progressOf, span, stopOf } from "@/components/widgets/project";
import type { Order } from "@/lib/types";

export default function AccountWidgets() {
  const { t } = useT();
  const user = useSessionUser()!;
  const all = useStore((s) => s.orders);
  // The projects still running first, then the finished ones, newest on top.
  const orders = all
    .filter((o) => o.userId === user.id && o.status !== "cancelled")
    .sort((x, y) => Number(y.status === "active") - Number(x.status === "active") || y.createdAt.localeCompare(x.createdAt));
  const [picked, setPicked] = useState<string | null>(null);
  const order = orders.find((o) => o.id === picked) ?? orders[0];

  return (
    <div>
      <h1 className="display text-[clamp(32px,4vw,48px)] font-semibold">{t("acc.widgets")}</h1>
      <p className="mt-2 max-w-xl text-graphite">{t("wid.lead")}</p>
      {orders.length > 1 && (
        <div className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label={t("acc.orders")}>
          {orders.slice(0, 8).map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={o.id === order.id}
              onClick={() => setPicked(o.id)}
              className={cx("h-11 max-w-[240px] shrink-0 truncate rounded-full border px-5 text-[14.5px] transition-colors", o.id === order.id ? "border-ink bg-ink text-paper" : "border-line text-graphite hover:border-ink hover:text-ink")}
            >
              {o.brief.projectName}
            </button>
          ))}
        </div>
      )}
      <div className="mt-6"><Wall order={order} /></div>
    </div>
  );
}

function Wall({ order: o }: { order?: Order }) {
  const { t, p, d, m } = useT();
  const user = useSessionUser()!;
  const wallet = useStore((s) => s.wallets.find((w) => w.userId === user.id));
  const now = new Date();
  const gift = wallet?.txs.find((x) => x.amount > 0);
  const href = o ? `/account/orders/${encodeURIComponent(o.id)}` : "/services";
  const at = o ? progressOf(o) : 0;
  const done = o?.stage === "delivered";
  const left = o ? Math.max(0, daysTo(o.dueAt, now)) : 0;
  const late = !!o && !done && daysTo(o.dueAt, now) < 0;
  const length = o ? Math.max(1, daysTo(o.dueAt, new Date(o.createdAt))) : 1;
  const chat = o ? bubbles(o.messages, p) : [];
  const deliveredAt = o?.history.find((h) => h.stage === "delivered")?.at;
  const end = o ? (done && deliveredAt ? deliveredAt : o.dueAt) : "";
  const today = dayKey(now);

  return (
    <WidgetWall label={t("acc.widgets")}>
      <RoadTile
        i={0}
        href={href}
        title={p(done ? { ar: "مشروعك جاهز", en: "Project ready" } : o ? { ar: "مشروعك في الطريق", en: "On its way" } : { ar: "رحلتك تبدأ هنا", en: "Starts here" })}
        sub={o ? p(eta(o, now)) : p({ ar: "اختر خدمتك الأولى", en: "Pick your first service" })}
        at={at}
        stop={o ? stopOf(o) : -1}
      />
      <WalletTile
        i={1}
        href="/account/wallet"
        title={t("acc.wallet")}
        amount={wallet?.balance ?? 0}
        pill={gift ? <><span dir="ltr" className="num">+{Math.round(gift.amount).toLocaleString("en")}</span>{t(`wal.k.${gift.kind}` as DictKey)}</> : p({ ar: "أضف رصيد", en: "Add money" })}
      />
      <ChatTile
        i={2}
        href={o ? href : "/contact"}
        name={t("acc.team")}
        sub={p({ ar: "محادثة مشروعك", en: "Your project chat" })}
        bubbles={chat.length ? chat : [{ id: "hi", mine: false, text: p({ ar: "عندك سؤال؟ اكتب لنا هنا.", en: "Got a question? Write to us here." }) }]}
        unread={o ? unreadCount(o, "client") : 0}
      />
      <LaunchTile
        i={3}
        href={href}
        title={o?.brief.projectName ?? p({ ar: "مشروعك الجديد", en: "Your new project" })}
        value={Math.round(at * 100)}
        unit="%"
        share={at}
        status={o ? t(stageKey(o.stage)) : p({ ar: "ابدأ مشروعك الأول", en: "Start your first project" })}
        pill={done ? p({ ar: "جاهز الآن", en: "Ready now" }) : undefined}
      />
      <ClockTile i={4} />
      <BarsTile
        i={5}
        href={href}
        value={done ? 100 : left}
        unit={done ? "%" : ""}
        share={done ? 1 : o ? Math.min(1, 1 - left / length) : 0}
        label={p(done ? { ar: "تم التسليم", en: "Delivered" } : !o ? { ar: "لا يوجد مشروع بعد", en: "No project yet" } : late ? { ar: "اللمسات الأخيرة", en: "Final touches" } : left === 0 ? { ar: "التسليم اليوم", en: "Due today" } : { ar: `${days(left).ar.replace(/^\d+ /, "")} للتسليم`, en: left === 1 ? "day to delivery" : "days to delivery" })}
      />
      <CalendarTile
        i={6}
        href={href}
        title={{ ar: "مواعيد\nمشروعك", en: "Your project\ndates" }}
        month={o && (done || now.getTime() > new Date(end).getTime()) ? new Date(end) : now}
        days={o ? span(o.createdAt, end) : { [today]: "start" }}
        tags={o ? { [dayKey(new Date(o.createdAt))]: t("acc.order"), [dayKey(new Date(end))]: p({ ar: "التسليم", en: "Due" }) } : { [today]: p({ ar: "اليوم", en: "Today" }) }}
        summary={o ? `${t("acc.placed")} ${d(o.createdAt)}. ${t("acc.due")} ${d(o.dueAt)}. ${awaitingPrice(o) ? `${t("open.starts")} ` : ""}${m(o.total)}` : d(now.toISOString())}
      />
    </WidgetWall>
  );
}
