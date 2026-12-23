import { dict, pick } from "@/lib/i18n";
import { adminDict } from "@/lib/i18n-admin";
import { money } from "@/lib/format";
import { unreadCount } from "@/lib/chat";
import { awaitingPrice } from "@/lib/pricing";
import type { L, Locale, Order, Payment, User, Wallet } from "@/lib/types";
import { bubbles, days, daysTo, progressOf, stopOf } from "./project";

export interface DashboardWidgets {
  next: { href: string; title: string; sub: string; at: number; stop: number };
  wallet: { href: string; title: string; amount: number; count: number; label: string };
  chat: { href: string; name: string; sub: string; unread: number; bubbles: { id: string; mine: boolean; text: string }[] };
  sales: { href: string; title: string; amount: number; unit: string; share: number; status: string; pill?: string };
  bars: { href: string; value: number; share: number; label: string };
  /** `due` holds the days of this month with a delivery; `soon` the next few deliveries. */
  calendar: { href: string; year: number; month: number; monthName: string; today: number; due: number[]; soon: { name: string; when: string }[] };
}

/**
 * What the dashboard's widgets say, for the page and for the iPhone.
 * `local` turns a stored time into a Date whose local fields are the owner's: the browser needs nothing, the server passes Riyadh time.
 */
export function dashboardWidgets(
  { orders, payments, users, wallets }: { orders: Order[]; payments: Payment[]; users: User[]; wallets: Wallet[] },
  locale: Locale,
  now: Date,
  local: (iso: string) => Date = (iso) => new Date(iso),
): DashboardWidgets {
  const p = (l: L) => pick(l, locale);
  const m = (n: number) => money(n, locale);
  const nameOf = (id: string) => users.find((x) => x.id === id)?.name ?? "—";
  const hrefOf = (id: string) => `/admin9090/orders/${encodeURIComponent(id)}`;
  const thisMonth = (d: Date) => d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  const monthName = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", { month: "long" }).format(now);
  const when = (left: number) =>
    p(left < 0 ? { ar: `متأخر ${days(-left).ar}`, en: `${days(-left).en} late` } : left === 0 ? { ar: "التسليم اليوم", en: "due today" } : { ar: `باقي ${days(left).ar}`, en: `${days(left).en} left` });

  /* work */
  const active = orders.filter((o) => o.status === "active" && o.stage !== "delivered").sort((x, y) => x.dueAt.localeCompare(y.dueAt));
  const next = active[0];
  const fresh = active.filter((o) => o.stage === "received").length;
  const average = active.length ? active.reduce((n, o) => n + progressOf(o), 0) / active.length : 0;

  /* money */
  const live = new Set(orders.filter((o) => o.status !== "cancelled" && !awaitingPrice(o)).map((o) => o.id));
  const collected = payments.filter((x) => x.status === "paid" && thisMonth(local(x.paidAt ?? x.createdAt))).reduce((n, x) => n + x.amount, 0);
  const pending = payments.filter((x) => x.status === "pending" && live.has(x.orderId)).reduce((n, x) => n + x.amount, 0);
  const holders = wallets.filter((w) => w.balance > 0).length;

  /* chat: a conversation waiting for an answer first, then the newest one */
  const lastAt = (o: Order) => o.messages.at(-1)?.at ?? "";
  const talk = orders
    .filter((o) => o.messages.some((x) => x.from === "client"))
    .sort((x, y) => Number(unreadCount(y, "team") > 0) - Number(unreadCount(x, "team") > 0) || lastAt(y).localeCompare(lastAt(x)))[0];

  return {
    next: {
      href: next ? hrefOf(next.id) : "/admin9090/orders",
      title: next ? next.brief.projectName : p({ ar: "كل المشاريع مسلّمة", en: "Everything is delivered" }),
      sub: next ? `\u2068${nameOf(next.userId)}\u2069${p({ ar: "،", en: "," })} ${when(daysTo(local(next.dueAt), now))}` : p({ ar: "لا يوجد تسليم قريب", en: "Nothing due soon" }),
      at: next ? progressOf(next) : 1,
      stop: next ? stopOf(next) : 3,
    },
    wallet: {
      href: "/admin9090/wallets",
      title: adminDict[locale].wallets,
      amount: wallets.reduce((n, w) => n + w.balance, 0),
      count: holders,
      label: p({ ar: holders >= 3 && holders <= 10 ? "عملاء برصيد" : "عميل برصيد", en: "with balance" }),
    },
    chat: {
      href: talk ? hrefOf(talk.id) : "/admin9090/orders",
      name: talk ? nameOf(talk.userId) : dict[locale]["acc.messages"],
      sub: talk ? talk.brief.projectName : p({ ar: "محادثات العملاء", en: "Customer chats" }),
      unread: talk ? unreadCount(talk, "team") : 0,
      bubbles: talk ? bubbles(talk.messages, p) : [{ id: "none", mine: false, text: p({ ar: "لا توجد رسائل من العملاء بعد.", en: "No messages from customers yet." }) }],
    },
    sales: {
      href: "/admin9090/payments",
      title: p({ ar: `مبيعات ${monthName}`, en: `${monthName} sales` }),
      amount: collected,
      unit: p({ ar: "ر.س", en: "SAR" }),
      share: collected + pending > 0 ? collected / (collected + pending) : 0,
      status: pending > 0 ? p({ ar: `بانتظار الدفع ${m(pending)}`, en: `${m(pending)} awaiting payment` }) : p({ ar: "لا توجد مبالغ معلّقة", en: "Nothing awaiting payment" }),
      pill: fresh > 0 ? p({ ar: fresh === 1 ? "طلب جديد" : fresh === 2 ? "طلبان جديدان" : `${fresh} ${fresh <= 10 ? "طلبات جديدة" : "طلباً جديداً"}`, en: fresh === 1 ? "1 new order" : `${fresh} new orders` }) : undefined,
    },
    bars: {
      href: "/admin9090/orders",
      value: Math.round(average * 100),
      share: average,
      label: p(active.length === 0 ? { ar: "لا مشاريع نشطة", en: "No active projects" } : { ar: active.length === 1 ? "إنجاز مشروع واحد" : active.length === 2 ? "إنجاز مشروعين" : `إنجاز ${active.length} ${active.length <= 10 ? "مشاريع" : "مشروعاً"}`, en: active.length === 1 ? "1 active project" : `${active.length} active projects` }),
    },
    calendar: {
      href: "/admin9090/orders",
      year: now.getFullYear(),
      month: now.getMonth(),
      monthName,
      today: now.getDate(),
      due: [...new Set(active.map((o) => local(o.dueAt)).filter(thisMonth).map((d) => d.getDate()))].sort((x, y) => x - y),
      soon: active.slice(0, 3).map((o) => ({ name: o.brief.projectName, when: when(daysTo(local(o.dueAt), now)) })),
    },
  };
}
