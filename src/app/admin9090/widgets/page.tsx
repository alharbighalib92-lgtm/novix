"use client";

import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { unreadCount } from "@/lib/chat";
import { AdminHead } from "@/components/admin/shell";
import { BarsTile, CalendarTile, ChatTile, ClockTile, dayKey, LaunchTile, RoadTile, WalletTile, WidgetWall, type DayKind } from "@/components/widgets/tiles";
import { bubbles, days, daysTo, progressOf, stopOf } from "@/components/widgets/project";

export default function AdminWidgets() {
  const { a, t, p, m, locale } = useT();
  const orders = useStore((s) => s.orders);
  const payments = useStore((s) => s.payments);
  const users = useStore((s) => s.users);
  const wallets = useStore((s) => s.wallets);
  const now = new Date();
  const nameOf = (id: string) => users.find((x) => x.id === id)?.name ?? "—";
  const hrefOf = (id: string) => `/admin9090/orders/${encodeURIComponent(id)}`;

  /* work */
  const active = orders.filter((o) => o.status === "active" && o.stage !== "delivered").sort((x, y) => x.dueAt.localeCompare(y.dueAt));
  const next = active[0];
  const left = next ? daysTo(next.dueAt, now) : 0;
  const fresh = active.filter((o) => o.stage === "received").length;
  const average = active.length ? active.reduce((n, o) => n + progressOf(o), 0) / active.length : 0;
  const due: Record<string, DayKind> = {};
  const tags: Record<string, string> = { [dayKey(now)]: p({ ar: "اليوم", en: "Today" }) };
  for (const o of active) due[dayKey(new Date(o.dueAt))] = "due";
  if (!due[dayKey(now)]) due[dayKey(now)] = "end";
  const dueNow = active.filter((o) => new Date(o.dueAt).getMonth() === now.getMonth() && new Date(o.dueAt).getFullYear() === now.getFullYear()).length;

  /* money */
  const live = new Set(orders.filter((o) => o.status !== "cancelled").map((o) => o.id));
  const collected = payments
    .filter((x) => x.status === "paid")
    .filter((x) => { const dt = new Date(x.paidAt ?? x.createdAt); return dt.getMonth() === now.getMonth() && dt.getFullYear() === now.getFullYear(); })
    .reduce((n, x) => n + x.amount, 0);
  const pending = payments.filter((x) => x.status === "pending" && live.has(x.orderId)).reduce((n, x) => n + x.amount, 0);
  const month = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", { month: "long" }).format(now);
  const held = wallets.reduce((n, w) => n + w.balance, 0);
  const holders = wallets.filter((w) => w.balance > 0).length;

  /* chat: a conversation waiting for an answer first, then the newest one */
  const lastAt = (o: (typeof orders)[number]) => o.messages.at(-1)?.at ?? "";
  const talk = orders
    .filter((o) => o.messages.some((x) => x.from === "client"))
    .sort((x, y) => Number(unreadCount(y, "team") > 0) - Number(unreadCount(x, "team") > 0) || lastAt(y).localeCompare(lastAt(x)))[0];

  return (
    <div>
      <AdminHead title={a("widgets")} sub={a("widgetsLead")} />
      <WidgetWall label={a("widgets")}>
        <RoadTile
          i={0}
          href={next ? hrefOf(next.id) : "/admin9090/orders"}
          title={next ? next.brief.projectName : p({ ar: "كل المشاريع مسلّمة", en: "Everything is delivered" })}
          sub={next ? `\u2068${nameOf(next.userId)}\u2069${p({ ar: "،", en: "," })} ${p(left < 0 ? { ar: `متأخر ${days(-left).ar}`, en: `${days(-left).en} late` } : left === 0 ? { ar: "التسليم اليوم", en: "due today" } : { ar: `باقي ${days(left).ar}`, en: `${days(left).en} left` })}` : p({ ar: "لا يوجد تسليم قريب", en: "Nothing due soon" })}
          at={next ? progressOf(next) : 1}
          stop={next ? stopOf(next) : 3}
        />
        <WalletTile
          i={1}
          href="/admin9090/wallets"
          title={a("wallets")}
          amount={held}
          pill={<><span className="num">{holders}</span>{p({ ar: holders >= 3 && holders <= 10 ? "عملاء برصيد" : "عميل برصيد", en: holders === 1 ? "with balance" : "with balance" })}</>}
        />
        <ChatTile
          i={2}
          href={talk ? hrefOf(talk.id) : "/admin9090/orders"}
          name={talk ? nameOf(talk.userId) : p({ ar: "الرسائل", en: "Messages" })}
          sub={talk ? talk.brief.projectName : p({ ar: "محادثات العملاء", en: "Customer chats" })}
          bubbles={talk ? bubbles(talk.messages, p) : [{ id: "none", mine: false, text: p({ ar: "لا توجد رسائل من العملاء بعد.", en: "No messages from customers yet." }) }]}
          unread={talk ? unreadCount(talk, "team") : 0}
        />
        <LaunchTile
          i={3}
          href="/admin9090/payments"
          title={p({ ar: `مبيعات ${month}`, en: `${month} sales` })}
          value={collected}
          unit={p({ ar: "ر.س", en: "SAR" })}
          share={collected + pending > 0 ? collected / (collected + pending) : 0}
          status={pending > 0 ? p({ ar: `بانتظار الدفع ${m(pending)}`, en: `${m(pending)} awaiting payment` }) : p({ ar: "لا توجد مبالغ معلّقة", en: "Nothing awaiting payment" })}
          pill={fresh > 0 ? p({ ar: fresh === 1 ? "طلب جديد" : fresh === 2 ? "طلبان جديدان" : `${fresh} ${fresh <= 10 ? "طلبات جديدة" : "طلباً جديداً"}`, en: fresh === 1 ? "1 new order" : `${fresh} new orders` }) : undefined}
        />
        <ClockTile i={4} />
        <BarsTile
          i={5}
          href="/admin9090/orders"
          value={Math.round(average * 100)}
          unit="%"
          share={average}
          label={p(active.length === 0 ? { ar: "لا مشاريع نشطة", en: "No active projects" } : { ar: active.length === 1 ? "إنجاز مشروع واحد" : active.length === 2 ? "إنجاز مشروعين" : `إنجاز ${active.length} ${active.length <= 10 ? "مشاريع" : "مشروعاً"}`, en: active.length === 1 ? "1 active project" : `${active.length} active projects` })}
        />
        <CalendarTile
          i={6}
          href="/admin9090/orders"
          title={{ ar: "مواعيد\nالتسليم", en: "Delivery\ndates" }}
          month={now}
          days={due}
          tags={tags}
          summary={`${t("acc.due")}: ${dueNow}`}
        />
      </WidgetWall>
    </div>
  );
}
