"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, CircleCheckBig, Clock3, Loader, Plus, Tag, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { cx, plainMoney } from "@/lib/format";
import { stageKey, type DictKey } from "@/lib/i18n";
import { Panel } from "@/components/admin/shell";
import { Glass, Stagger } from "@/components/admin/glass";
import { Odometer } from "@/components/admin/odometer";
import { VisitorsCard } from "@/components/admin/visitors";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { OrderStatusBadge, OrderTotal } from "@/components/account/status";
import { awaitingPrice } from "@/lib/pricing";
import { RevealWords } from "@/components/motion/reveal";
import { ServiceIcon } from "@/components/ui/icon";
import type { ServiceCategory } from "@/lib/types";

const DAY = 86_400_000;
const AVATARS = [
  "bg-[#e3d8ff] text-ink",
  "bg-violet text-paper",
  "bg-ink text-paper",
  "bg-[#f1ecff] text-violet-deep",
  "bg-[linear-gradient(135deg,#8b5cf6,#4c14d0)] text-paper",
  "bg-[#ece9f3] text-ink",
];
const CAT_COLOR: Record<ServiceCategory, string> = { build: "#000000", commerce: "#4c14d0", intelligence: "#8b5cf6", brand: "#cdb8ff" };

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

export default function AdminHome() {
  const { a, t, m, p, d, locale } = useT();
  const orders = useStore((s) => s.orders);
  const payments = useStore((s) => s.payments);
  const users = useStore((s) => s.users);
  const services = useStore((s) => s.services);
  const inquiries = useStore((s) => s.inquiries);
  const notices = useStore((s) => s.notices);
  const coupons = useStore((s) => s.coupons);

  const now = new Date();
  const nowMs = now.getTime();
  const intl = locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB";
  const userName = (id: string) => users.find((u) => u.id === id)?.name ?? "—";
  const svcOf = (id: string) => services.find((s) => s.id === id);

  /* ---- money ---- */
  const paid = payments.filter((x) => x.status === "paid");
  const pending = payments.filter((x) => x.status === "pending" && !awaitingPrice(orders.find((o) => o.id === x.orderId)));
  const paidAt = (x: (typeof paid)[number]) => new Date(x.paidAt ?? x.createdAt).getTime();
  const totalPaid = paid.reduce((n, x) => n + x.amount, 0);
  const last30 = paid.filter((x) => nowMs - paidAt(x) <= 30 * DAY).reduce((n, x) => n + x.amount, 0);
  const prev30 = paid.filter((x) => nowMs - paidAt(x) > 30 * DAY && nowMs - paidAt(x) <= 60 * DAY).reduce((n, x) => n + x.amount, 0);
  const pendingSum = pending.reduce((n, x) => n + x.amount, 0);

  const byCat: Record<ServiceCategory, number> = { build: 0, commerce: 0, intelligence: 0, brand: 0 };
  for (const x of paid) {
    const o = orders.find((o) => o.id === x.orderId);
    const c = o && svcOf(o.serviceId)?.category;
    if (c) byCat[c] += x.amount;
  }
  const catTotal = Object.values(byCat).reduce((n, v) => n + v, 0) || 1;

  const months = Array.from({ length: 6 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1));
  const fmtMonth = new Intl.DateTimeFormat(intl, { month: "short" });
  const chart = months.map((mo) => ({
    label: fmtMonth.format(mo),
    value: paid
      .filter((x) => {
        const dt = new Date(x.paidAt ?? x.createdAt);
        return dt.getFullYear() === mo.getFullYear() && dt.getMonth() === mo.getMonth();
      })
      .reduce((n, x) => n + x.amount, 0),
  }));

  /* ---- people ---- */
  const clients = users.filter((u) => u.role === "client");
  const people = [
    ...clients.map((u) => ({ id: u.id, name: u.name, tag: a("client"), live: orders.some((o) => o.userId === u.id && o.status === "active") })),
    ...inquiries
      .filter((i, idx, all) => all.findIndex((j) => j.name === i.name) === idx && !clients.some((u) => u.name === i.name))
      .map((i) => ({ id: i.id, name: i.name, tag: a("lead"), live: false })),
  ].slice(0, 6);

  /* ---- work ---- */
  const newOrders = orders.filter((o) => o.stage === "received" && o.status === "active").length;
  const active = orders.filter((o) => o.status === "active" && o.stage !== "delivered");
  const delivered = orders.filter((o) => o.stage === "delivered").length;
  const deadlines = active.filter((o) => new Date(o.dueAt).getTime() >= nowMs - DAY).sort((x, y) => x.dueAt.localeCompare(y.dueAt));
  const featured = coupons.find((c) => c.featured && c.active);

  const hour = now.getHours();
  const greet = a(hour < 12 ? "greetMorning" : hour < 17 ? "greetAfternoon" : "greetEvening");

  return (
    <Stagger className="grid gap-4 xl:grid-cols-12">
      {/* ---------- main column ---------- */}
      <div className="grid min-w-0 content-start gap-4 xl:col-span-8">
        <Glass dark className="overflow-hidden p-6 md:p-8">
          <div className="pointer-events-none absolute -end-24 -top-28 h-72 w-72 rounded-full bg-violet/35 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-[680px]">
              <RevealWords as="h1" text={`${greet}. ${a("studioToday")}`} className="display text-[clamp(26px,3vw,38px)] font-semibold leading-[1.1]" />
              <p className="mt-3 text-[14.5px] text-paper/70">{a("bannerSub").replace("{n}", String(newOrders)).replace("{k}", String(pending.length))}</p>
              <Link href="/admin9090/orders" className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-violet px-5 text-[14px] font-medium text-paper transition hover:bg-[#7c3cff] hover:shadow-[0_0_30px_rgba(139,92,246,.6)]">
                <Plus size={16} /> {a("reviewNew")}
              </Link>
            </div>
            <div className="flex flex-col items-end gap-3">
              <div className="flex -space-x-2.5 rtl:space-x-reverse">
                {people.slice(0, 4).map((pp, i) => (
                  <motion.span
                    key={pp.id}
                    initial={{ opacity: 0, scale: 0.4 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 + i * 0.08, type: "spring", stiffness: 380, damping: 20 }}
                    className={cx("grid h-10 w-10 place-items-center rounded-full text-[12.5px] font-semibold ring-2 ring-ink", AVATARS[i % AVATARS.length])}
                    title={pp.name}
                  >
                    {initials(pp.name)}
                  </motion.span>
                ))}
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-paper/10 px-3 py-1 text-[12.5px] text-paper/80">
                <span className="relative flex h-2 w-2"><span className="absolute inset-0 animate-ping rounded-full bg-[#9df2c8]/70" /><span className="relative h-2 w-2 rounded-full bg-[#9df2c8]" /></span>
                <span className="num">{active.length}</span> {a("inProgress")}
              </span>
            </div>
          </div>
        </Glass>

        <VisitorsCard />

        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-[1.1fr_1fr_0.8fr]">
          {/* people */}
          <Glass className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-[15.5px] font-semibold">{a("people")} <span className="num rounded-full bg-lav px-2 text-[12px] font-medium text-violet-deep">{people.length}</span></h2>
              <Link href="/admin9090/customers" className="grid h-8 w-8 place-items-center rounded-full text-graphite transition hover:bg-ink hover:text-paper" aria-label={a("customers")}>
                <ArrowUpRight size={16} className="flip-rtl" />
              </Link>
            </div>
            <ul className="grid grid-cols-3 gap-x-2 gap-y-4">
              {people.map((pp, i) => (
                <li key={pp.id} className="flex flex-col items-center text-center">
                  <motion.span whileHover={{ scale: 1.08, rotate: -4 }} className={cx("relative grid h-14 w-14 place-items-center rounded-full text-[15px] font-semibold", AVATARS[i % AVATARS.length])}>
                    {initials(pp.name)}
                    {pp.live && <span className="absolute bottom-0.5 end-0.5 h-3 w-3 rounded-full bg-[#1fb57a] ring-2 ring-paper" />}
                  </motion.span>
                  <span className="mt-2 line-clamp-1 text-[12.5px] font-medium">{pp.name.split(" ")[0]}</span>
                  <span className="text-[11.5px] text-graphite">{pp.tag}</span>
                </li>
              ))}
            </ul>
          </Glass>

          {/* revenue split */}
          <Glass className="flex flex-col p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[13.5px] text-graphite">{a("kRevenue")}</h2>
              <Link href="/admin9090/payments" className="grid h-8 w-8 place-items-center rounded-full text-graphite transition hover:bg-ink hover:text-paper" aria-label={a("payments")}>
                <ArrowUpRight size={16} className="flip-rtl" />
              </Link>
            </div>
            <p className="display mt-2 whitespace-nowrap text-[clamp(26px,2.4vw,36px)] font-medium leading-none">
              <Odometer value={m(totalPaid)} delay={0.3} />
            </p>
            <p className="mt-auto pt-6 text-[12px] text-graphite">{a("revenueSplit")}</p>
            <div className="mt-2 flex h-2.5 gap-[3px]">
              {(Object.keys(byCat) as ServiceCategory[]).filter((c) => byCat[c] > 0).map((c, i) => (
                <motion.span
                  key={c}
                  className="h-full rounded-full"
                  style={{ background: CAT_COLOR[c] }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(byCat[c] / catTotal) * 100}%` }}
                  transition={{ delay: 0.4 + i * 0.12, duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
                />
              ))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
              {(Object.keys(byCat) as ServiceCategory[]).map((c) => (
                <li key={c} className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: CAT_COLOR[c] }} />
                  {t(`cat.${c}` as DictKey)} <span className="num text-graphite">{Math.round((byCat[c] / catTotal) * 100)}%</span>
                </li>
              ))}
            </ul>
          </Glass>

          {/* momentum */}
          <Momentum prev={prev30} cur={last30} pending={pendingSum} className="md:col-span-2 2xl:col-span-1" />
        </div>

        <div className="grid items-start gap-4 md:grid-cols-[1.25fr_1fr]">
          <Statistics nowMs={nowMs} />
          <div className="grid content-start gap-4">
            <NextDeadline list={deadlines.map((o) => ({ id: o.id, name: o.brief.projectName || (svcOf(o.serviceId) ? p(svcOf(o.serviceId)!.name) : o.id), due: d(o.dueAt) }))} />
            <Glass className="overflow-hidden p-5">
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,#efe8ff_0%,rgba(255,255,255,0)_60%)]" aria-hidden="true" />
              <div className="relative">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-paper"><Tag size={16} /></span>
                  <span className="text-[12px] text-graphite">{a("featuredOffer")}</span>
                </div>
                {featured ? (
                  <>
                    <p className="display mt-4 text-[24px] font-semibold tracking-tight"><span dir="ltr">{featured.code}</span></p>
                    <ul className="mt-3 flex flex-col gap-1.5 text-[13px]">
                      {[
                        featured.kind === "percent" ? a("offPercent").replace("{v}", String(featured.value)) : a("offFixed").replace("{v}", m(featured.value)),
                        a("usedTimes").replace("{n}", String(featured.uses)),
                        featured.expiresAt ? a("expiresOn").replace("{d}", d(featured.expiresAt)) : a("noExpiry"),
                      ].map((x) => (
                        <li key={x} className="flex items-center gap-2"><Check size={14} className="text-violet" /> {x}</li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <>
                    <p className="mt-4 text-[15px] font-semibold">{a("noOffer")}</p>
                    <p className="mt-1 text-[13px] text-graphite">{a("noOfferD")}</p>
                  </>
                )}
                <Link href="/admin9090/offers" className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-[#e3d8ff] px-4 text-[13.5px] font-medium text-ink transition hover:bg-ink hover:text-paper">
                  {a("manageOffers")} <ArrowUpRight size={15} className="flip-rtl" />
                </Link>
              </div>
            </Glass>
          </div>
        </div>

        <Glass lift={false} className="p-6">
          <h2 className="mb-2 text-[16px] font-semibold">{a("revenueByMonth")}</h2>
          <RevenueChart data={chart} />
        </Glass>
      </div>

      {/* ---------- side column ---------- */}
      <div className="grid min-w-0 content-start gap-4 xl:col-span-4">
        <WeekCalendar orders={orders.map((o) => ({ id: o.id, due: o.dueAt, name: o.brief.projectName }))} intl={intl} />

        <Glass lift={false} className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[15.5px] font-semibold">{a("latestOrders")}</h2>
            <Link href="/admin9090/orders" className="text-[13px] text-graphite hover:text-ink">{a("viewAll")}</Link>
          </div>
          <ul className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1">
            {orders.slice(0, 5).map((o, i) => {
              const svc = svcOf(o.serviceId);
              return (
                <li key={o.id} className="w-[168px] shrink-0 snap-start">
                  <Link href={`/admin9090/orders/${o.id}`} className="group block rounded-[20px] bg-paper p-2 ring-1 ring-line transition hover:-translate-y-1 hover:shadow-[0_18px_30px_-18px_rgba(40,16,110,.35)]">
                    <div className="relative grid h-[92px] place-items-center overflow-hidden rounded-[14px] bg-[radial-gradient(circle_at_30%_20%,#f6f2ff,#e3d8ff)]">
                      <motion.span animate={{ y: [0, -5, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut", delay: i * 0.4 }} className="grid h-12 w-12 place-items-center rounded-2xl bg-paper text-violet shadow-[0_12px_24px_-12px_rgba(76,20,208,.5)] transition group-hover:rotate-6">
                        {svc && <ServiceIcon name={svc.icon} size={22} />}
                      </motion.span>
                      <span className="absolute bottom-1.5 end-1.5 rounded-full bg-ink px-2 py-0.5 text-[10.5px] text-paper">{t(stageKey(o.stage))}</span>
                    </div>
                    <p className="mt-2 line-clamp-2 px-1 text-[13px] font-medium leading-snug">{o.brief.projectName || (svc && p(svc.name))}</p>
                    <p className="mt-1 px-1 text-[11.5px] text-graphite"><span className="num" dir="ltr">{o.id}</span></p>
                    <p className="px-1 pb-1 text-[11.5px] text-graphite">{d(o.createdAt)}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Glass>

        <Activity
          items={[
            ...notices.map((n) => ({ id: n.id, kind: "orders" as const, who: n.orderId ? userName(orders.find((o) => o.id === n.orderId)?.userId ?? "") : "NOVIX", title: p(n.title), at: n.createdAt, href: n.orderId ? `/admin9090/orders/${n.orderId}` : "/admin9090/notifications" })),
            ...inquiries.map((i) => ({ id: i.id, kind: "inquiries" as const, who: i.name, title: i.topic, at: i.createdAt, href: "/admin9090/inquiries" })),
          ].sort((x, y) => y.at.localeCompare(x.at))}
        />
      </div>

      {/* ---------- recent orders ---------- */}
      <Panel title={a("recentOrders")} action={<Link href="/admin9090/orders" className="text-[13px] text-graphite hover:text-ink">{a("viewAll")}</Link>} className="xl:col-span-12">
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
                const svc = svcOf(o.serviceId);
                return (
                  <tr key={o.id} className="border-b border-line transition-colors last:border-0 hover:bg-lav/60">
                    <td className="px-6 py-3"><Link href={`/admin9090/orders/${o.id}`} className="num font-medium hover:text-violet" dir="ltr">{o.id}</Link></td>
                    <td className="px-6 py-3">{userName(o.userId)}</td>
                    <td className="px-6 py-3 text-graphite">{svc ? p(svc.name) : "—"}</td>
                    <td className="px-6 py-3">{t(stageKey(o.stage))}</td>
                    <td className="num px-6 py-3"><OrderTotal order={o} /></td>
                    <td className="px-6 py-3"><OrderStatusBadge order={o} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </Stagger>
  );
}

/* ---------------------------------------------------------------- */

function Momentum({ prev, cur, pending, className }: { prev: number; cur: number; pending: number; className?: string }) {
  const { a, m, locale } = useT();
  const max = Math.max(prev, cur, pending, 1);
  const change = prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null;
  const badge = change === null ? (cur > 0 ? a("newBadge") : "0%") : `${change > 0 ? "+" : ""}${change}%`;
  const bars = [
    { k: a("lastMonth"), v: prev, tone: "soft" },
    { k: a("thisMonth"), v: cur, tone: "main" },
    { k: a("pendingShort"), v: pending, tone: "soft" },
  ] as const;
  return (
    <Glass className={cx("flex flex-col p-5", className)}>
      <h2 className="text-[13.5px] text-graphite">{a("momentum")}</h2>
      <ul className="mt-4 flex flex-1 items-end justify-center gap-3">
        {bars.map((b, i) => (
          <li key={b.k} className="flex h-full min-h-[160px] flex-1 flex-col items-center justify-end" title={`${b.k}: ${plainMoney(m(b.v), locale)}`}>
            <div className="relative flex h-[130px] w-full max-w-[44px] items-end">
              <span className="absolute inset-0 rounded-full bg-ink/[0.04]" aria-hidden="true" />
              <motion.span
                className="relative block w-full rounded-full"
                style={{ background: b.tone === "main" ? "linear-gradient(180deg,#8b5cf6,#4c14d0)" : "#e3d8ff" }}
                initial={{ height: 10 }}
                animate={{ height: Math.max(10, (b.v / max) * 130) }}
                transition={{ delay: 0.3 + i * 0.1, duration: 1, ease: [0.2, 0.8, 0.2, 1] }}
              >
                {b.tone === "main" && (
                  <motion.span initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }} className="num absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-2 py-0.5 text-[11px] text-paper">
                    {badge}
                  </motion.span>
                )}
              </motion.span>
            </div>
            <span className="mt-2 text-center text-[11px] leading-tight text-graphite">{b.k}</span>
          </li>
        ))}
      </ul>
    </Glass>
  );
}

function Statistics({ nowMs }: { nowMs: number }) {
  const { a, t } = useT();
  const orders = useStore((s) => s.orders);
  const [period, setPeriod] = useState<"weekly" | "monthly">("monthly");
  const span = (period === "weekly" ? 7 : 30) * DAY;
  const placed = orders.filter((o) => nowMs - new Date(o.createdAt).getTime() <= span).length;
  const delivered = orders.filter((o) => o.stage === "delivered").length;
  const inProgress = orders.filter((o) => o.status === "active" && o.stage !== "delivered").length;
  const rate = orders.length ? Math.round((delivered / orders.length) * 100) : 0;

  return (
    <Glass className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15.5px] font-semibold">{a("statistics")}</h2>
        <div className="flex rounded-full bg-ink/[0.05] p-1" role="group" aria-label={a("statistics")}>
          {(["weekly", "monthly"] as const).map((k) => (
            <button key={k} type="button" onClick={() => setPeriod(k)} aria-pressed={period === k} className={cx("relative rounded-full px-3 py-1 text-[12.5px] transition-colors", period === k ? "text-paper" : "text-graphite hover:text-ink")}>
              {period === k && <motion.span layoutId="stat-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative">{a(k)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5 flex items-end gap-3">
        <p className="display text-[44px] font-medium leading-none"><Odometer key={period} value={String(placed).padStart(2, "0")} /></p>
        <p className="pb-1 text-[13px] text-graphite">{a("ordersPlaced")}</p>
      </div>
      <div className="mt-5">
        <div className="mb-1.5 flex justify-between text-[12px] text-graphite">
          <span>{a("completion")}</span>
          <span className="num">{rate}%</span>
        </div>
        <div className="relative h-4 text-ink/10">
          <span className="ticks absolute inset-0" />
          <motion.span className="ticks absolute inset-y-0 start-0 text-violet" initial={{ width: 0 }} animate={{ width: `${rate}%` }} transition={{ delay: 0.4, duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }} />
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {[
          { icon: CircleCheckBig, v: delivered, k: t("stage.delivered") },
          { icon: Loader, v: inProgress, k: a("inProgress") },
        ].map(({ icon: I, v, k }) => (
          <div key={k} className="rounded-[18px] bg-ink/[0.035] p-4">
            <I size={20} strokeWidth={1.6} className="text-violet" />
            <p className="display mt-3 text-[26px] font-medium leading-none"><Odometer value={String(v).padStart(2, "0")} delay={0.2} /></p>
            <p className="mt-1 text-[12.5px] text-graphite">{k}</p>
          </div>
        ))}
      </div>
    </Glass>
  );
}

function NextDeadline({ list }: { list: { id: string; name: string; due: string }[] }) {
  const { a } = useT();
  const [skip, setSkip] = useState(0);
  const item = list[skip];
  return (
    <Glass dark className="overflow-hidden p-5">
      <div className="pointer-events-none absolute -bottom-16 -start-10 h-40 w-40 rounded-full bg-violet/30 blur-2xl" aria-hidden="true" />
      <h2 className="relative flex items-center gap-2 text-[13.5px] text-paper/70"><Clock3 size={15} /> {a("nextUp")}</h2>
      <div className="relative mt-4 min-h-[62px]">
        <AnimatePresence mode="popLayout" initial={false}>
          {item ? (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 340, damping: 28 }}
              className="flex items-center gap-3 rounded-[18px] bg-paper p-3 text-ink"
            >
              <Link href={`/admin9090/orders/${item.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lav text-violet"><Clock3 size={17} /></span>
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-semibold">{item.name}</span>
                  <span className="block text-[12px] text-graphite">{a("dueOn").replace("{d}", item.due)}<span className="num mx-1.5" dir="ltr">{item.id}</span></span>
                </span>
              </Link>
              <button type="button" onClick={() => setSkip((s) => s + 1)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full ring-1 ring-line transition hover:bg-ink hover:text-paper" aria-label={a("dismiss")}>
                <X size={15} />
              </button>
            </motion.div>
          ) : (
            <motion.p key="clear" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-[18px] bg-paper/10 p-4 text-[13.5px] text-paper/80">
              {a("allClear")}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </Glass>
  );
}

function WeekCalendar({ orders, intl }: { orders: { id: string; due: string; name: string }[]; intl: string }) {
  const { a } = useT();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [offset, setOffset] = useState(0);
  const [picked, setPicked] = useState(dayKey(today));
  const start = new Date(today);
  start.setDate(today.getDate() - today.getDay() + offset * 7);
  const days = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(start);
    dt.setDate(start.getDate() + i);
    return dt;
  });
  const due = (dt: Date) => orders.filter((o) => dayKey(new Date(o.due)) === dayKey(dt));
  const mid = days[3];
  const title = new Intl.DateTimeFormat(intl, { month: "long", year: "numeric" }).format(mid);
  const wd = new Intl.DateTimeFormat(intl, { weekday: "short" });
  const pickedDay = days.find((x) => dayKey(x) === picked);
  const pickedDue = pickedDay ? due(pickedDay) : [];

  return (
    <Glass lift={false} className="p-5">
      <div className="flex items-center justify-between">
        <h2 className="display text-[19px] font-semibold">{title}</h2>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => setOffset((o) => o - 1)} className="grid h-8 w-8 place-items-center rounded-full bg-paper ring-1 ring-line transition hover:bg-ink hover:text-paper" aria-label={a("prevWeek")}><ChevronLeft size={16} className="flip-rtl" /></button>
          <button type="button" onClick={() => setOffset((o) => o + 1)} className="grid h-8 w-8 place-items-center rounded-full bg-paper ring-1 ring-line transition hover:bg-ink hover:text-paper" aria-label={a("nextWeek")}><ChevronRight size={16} className="flip-rtl" /></button>
        </div>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.ul key={offset} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }} className="mt-4 grid grid-cols-7 gap-1">
          {days.map((dt) => {
            const k = dayKey(dt);
            const on = k === picked;
            const isToday = k === dayKey(today);
            const n = due(dt).length;
            return (
              <li key={k}>
                <button type="button" onClick={() => setPicked(k)} aria-pressed={on} className={cx("relative flex w-full flex-col items-center rounded-2xl py-2.5 transition-colors", on ? "text-paper" : "hover:bg-ink/[0.05]")}>
                  {on && <motion.span layoutId="cal-pick" className="absolute inset-0 rounded-2xl bg-ink shadow-[0_10px_20px_-10px_rgba(0,0,0,.6)]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <span className={cx("relative text-[11px]", on ? "text-paper/70" : "text-graphite")}>{wd.format(dt)}</span>
                  <span className={cx("num relative mt-1 text-[16px] font-medium", isToday && !on && "text-violet")}>{dt.getDate()}</span>
                  <span className="relative mt-1 flex h-1.5 gap-0.5">
                    {Array.from({ length: Math.min(n, 3) }, (_, i) => <span key={i} className={cx("h-1.5 w-1.5 rounded-full", on ? "bg-[#cdb8ff]" : "bg-violet")} />)}
                  </span>
                </button>
              </li>
            );
          })}
        </motion.ul>
      </AnimatePresence>
      <div className="mt-3 min-h-[44px] border-t border-line pt-3 text-[13px]">
        {pickedDue.length ? (
          <ul className="flex flex-col gap-1.5">
            {pickedDue.map((o) => (
              <li key={o.id}><Link href={`/admin9090/orders/${o.id}`} className="flex items-center justify-between gap-3 rounded-xl px-2 py-1.5 hover:bg-lav"><span className="truncate font-medium">{o.name}</span><span className="num text-graphite" dir="ltr">{o.id}</span></Link></li>
            ))}
          </ul>
        ) : (
          <p className="px-2 py-1.5 text-graphite">{a("dueNone")}</p>
        )}
      </div>
    </Glass>
  );
}

function Activity({ items }: { items: { id: string; kind: "orders" | "inquiries"; who: string; title: string; at: string; href: string }[] }) {
  const { a, d } = useT();
  const [tab, setTab] = useState<"all" | "orders" | "inquiries">("all");
  const list = items.filter((x) => tab === "all" || x.kind === tab).slice(0, 5);
  return (
    <Glass lift={false} className="p-5">
      <h2 className="text-[15.5px] font-semibold">{a("activity")}</h2>
      <div className="mt-3 flex gap-4 border-b border-line text-[13px]" role="group" aria-label={a("activity")}>
        {(["all", "orders", "inquiries"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setTab(k)} aria-pressed={tab === k} className={cx("relative pb-2.5 transition-colors", tab === k ? "font-medium text-ink" : "text-graphite hover:text-ink")}>
            {a(k)}
            {tab === k && <motion.span layoutId="act-tab" className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-ink" />}
          </button>
        ))}
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((x, i) => (
            <motion.li key={x.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25, delay: i * 0.03 }}>
              <Link href={x.href} className="group flex items-center gap-3 rounded-[16px] bg-paper p-2.5 ring-1 ring-line transition hover:ring-violet/40">
                <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-full text-[12px] font-semibold", AVATARS[(x.who.length + i) % AVATARS.length])}>{initials(x.who)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{x.title}</span>
                  <span className="block text-[11.5px] text-graphite">{x.who} <span className="mx-0.5">·</span> {d(x.at)}</span>
                </span>
                <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] text-paper transition group-hover:bg-violet">{a("open")}</span>
              </Link>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </Glass>
  );
}
