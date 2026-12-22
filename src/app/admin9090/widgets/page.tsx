"use client";

import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { AdminHead } from "@/components/admin/shell";
import { BarsTile, CalendarTile, ChatTile, ClockTile, dayKey, LaunchTile, RoadTile, WalletTile, WidgetWall, type DayKind } from "@/components/widgets/tiles";
import { dashboardWidgets } from "@/components/widgets/dashboard";
import { PhoneSetup } from "@/components/widgets/phone-setup";

export default function AdminWidgets() {
  const { a, t, p, locale } = useT();
  const orders = useStore((s) => s.orders);
  const payments = useStore((s) => s.payments);
  const users = useStore((s) => s.users);
  const wallets = useStore((s) => s.wallets);
  const now = new Date();
  const w = dashboardWidgets({ orders, payments, users, wallets }, locale, now);
  const c = w.calendar;
  const due: Record<string, DayKind> = { [dayKey(now)]: "end" };
  for (const d of c.due) due[dayKey(new Date(c.year, c.month, d))] = "due";

  return (
    <div>
      <AdminHead title={a("widgets")} sub={a("widgetsLead")}>
        <PhoneSetup />
      </AdminHead>
      <WidgetWall label={a("widgets")}>
        <RoadTile i={0} href={w.next.href} title={w.next.title} sub={w.next.sub} at={w.next.at} stop={w.next.stop} />
        <WalletTile i={1} href={w.wallet.href} title={w.wallet.title} amount={w.wallet.amount} pill={<><span className="num">{w.wallet.count}</span>{w.wallet.label}</>} />
        <ChatTile i={2} href={w.chat.href} name={w.chat.name} sub={w.chat.sub} bubbles={w.chat.bubbles} unread={w.chat.unread} />
        <LaunchTile i={3} href={w.sales.href} title={w.sales.title} value={w.sales.amount} unit={w.sales.unit} share={w.sales.share} status={w.sales.status} pill={w.sales.pill} />
        <ClockTile i={4} />
        <BarsTile i={5} href={w.bars.href} value={w.bars.value} unit="%" share={w.bars.share} label={w.bars.label} />
        <CalendarTile
          i={6}
          href={c.href}
          title={{ ar: "مواعيد\nالتسليم", en: "Delivery\ndates" }}
          month={now}
          days={due}
          tags={{ [dayKey(now)]: p({ ar: "اليوم", en: "Today" }) }}
          summary={`${t("acc.due")}: ${c.due.length}`}
        />
      </WidgetWall>
    </div>
  );
}
