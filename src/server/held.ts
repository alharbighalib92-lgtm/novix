import type { PoolClient } from "pg";
import { getDoc, putDoc, db } from "./db";
import { mailNewOrder } from "./order-mail";
import { userById } from "./util";
import { giftUsed } from "@/lib/brand";
import type { Coupon, Order, Payment, Service } from "@/lib/types";

/*
 * An order to be paid online is held until the money arrives: nobody sees it, no email goes out, and its coupon and
 * gift aren't used up. A payment that is refused or never finished simply leaves it held, and it's removed later.
 * Tuwaiq Pay only sends a customer back after a successful payment, so from then on the order shows ("accepted"),
 * and is settled as paid at once (see settleReturn): a confirmation that gets lost must never hold up a paid order.
 */

export const isShown = (o: Pick<Order, "hold">) => o.hold !== "paying";

/** Leaves out the orders still waiting for their online payment. */
export function shownOnly(orders: Order[], payments: Payment[]) {
  const hidden = new Set(orders.filter((o) => !isShown(o)).map((o) => o.id));
  return { orders: orders.filter(isShown), payments: payments.filter((p) => !hidden.has(p.orderId)) };
}

/** Turns a held order into a real one, dated now. The caller has locked it. */
export async function openHeld(q: PoolClient, o: Order): Promise<Order> {
  if (!o.hold) return o;
  const at = new Date().toISOString();
  const { hold: _, gift, ...rest } = o;
  void _;
  const next: Order = {
    ...rest,
    createdAt: at,
    dueAt: new Date(Date.now() + Date.parse(o.dueAt) - Date.parse(o.createdAt)).toISOString(),
    history: o.history.map((h) => (h.stage === "received" ? { ...h, at } : h)),
  };
  if (gift) {
    // The free clip is one per customer, also when two held orders are paid.
    await q.query("select pg_advisory_xact_lock(hashtext($1))", [`gift:${o.userId}`]);
    const mine = (await q.query("select data from docs where kind = 'order' and owner_id = $1 and id <> $2", [o.userId, o.id])).rows.map((r) => r.data as Order);
    if (!giftUsed(mine.filter(isShown), o.userId)) next.gift = true;
  }
  if (o.couponCode) {
    const r = await q.query("select id from docs where kind = 'coupon' and upper(data->>'code') = upper($1)", [o.couponCode]);
    const c = r.rows[0] && (await getDoc<Coupon>(q, "coupon", r.rows[0].id, true));
    if (c) await putDoc(q, "coupon", c.id, null, { ...c, uses: c.uses + 1 });
  }
  await putDoc(q, "order", o.id, o.userId, next);
  return next;
}

/** The new-order emails, for an order that was held until now. */
export async function mailOpened(order: Order, method: string, paid: boolean, origin: string) {
  const [service, customer] = await Promise.all([getDoc<Service>(db(), "service", order.serviceId), userById(order.userId)]);
  const pkg = service?.packages.find((k) => k.id === order.packageId);
  if (service && pkg && customer) await mailNewOrder({ order, service, pkg, customer, method, paid, origin });
}

/** The customer came back from paying, or a notice about their payment couldn't be accepted: the order shows from now on. */
export const claimHeld = (orderId: string) =>
  db().query("update docs set data = data || '{\"hold\": \"claimed\"}' where kind = 'order' and id = $1 and data->>'hold' = 'paying'", [orderId]);

export interface Unconfirmed {
  /** An order, or a wallet top-up when `topup` is set. */
  orderId: string;
  topup?: true;
  paymentId: string;
  name: string;
  customer: string;
  amount: number;
  /** Tuwaiq Pay's number for the last bill, to look it up there. */
  billId: string;
  at: string;
}

/** Orders whose payment page was opened with no confirmation since: all for the owner, or one customer's hidden ones from the last days. */
export async function unconfirmed(userId?: string): Promise<Unconfirmed[]> {
  const r = await db().query(
    `select o.id, o.data, u.name as customer, b.id as bill, b.created_at as opened
       from docs o
       join lateral (select id, created_at from docs where kind = 'bill' and data->>'orderId' = o.id order by created_at desc limit 1) b on true
       left join users u on u.id = o.owner_id
      where o.kind = 'order' and o.data->>'hold' is not null and o.data->>'status' <> 'cancelled'
        and ($1::text is null or (o.owner_id = $1 and o.data->>'hold' = 'paying' and b.created_at > now() - interval '3 days'))
      order by b.created_at desc limit 50`,
    [userId ?? null],
  );
  return r.rows.map((x) => {
    const o = x.data as Order;
    return { orderId: o.id, paymentId: o.paymentId, name: o.brief.projectName, customer: x.customer ?? "", amount: o.total, billId: x.bill, at: new Date(x.opened).toISOString() };
  });
}

/** Wallet top-ups with no confirmation: those the customer paid, and the ones opened in the last week. */
export async function unconfirmedTopUps(): Promise<Unconfirmed[]> {
  const r = await db().query(
    `select t.id, t.data, u.name as customer, b.id as bill, b.created_at as opened
       from docs t
       join lateral (select id, created_at from docs where kind = 'bill' and data->>'orderId' = t.id order by created_at desc limit 1) b on true
       left join users u on u.id = t.owner_id
      where t.kind = 'topup' and t.data->>'state' <> 'paid' and (t.data->>'state' <> 'open' or b.created_at > now() - interval '7 days')
      order by b.created_at desc limit 50`,
  );
  return r.rows.map((x) => ({ orderId: x.id, topup: true, paymentId: x.id, name: "", customer: x.customer ?? "", amount: x.data.amount, billId: x.bill, at: new Date(x.opened).toISOString() }));
}

/** Payments taken as paid on the customer's return that Tuwaiq Pay's webhook hasn't confirmed, for the owner to compare. */
export async function byReturn(): Promise<Unconfirmed[]> {
  const r = await db().query(
    `select b.id as bill, b.data as b, d.kind, d.data, u.name as customer
       from docs b
       join docs d on d.id = b.data->>'orderId' and d.kind in ('order', 'topup')
       left join users u on u.id = d.owner_id
      where b.kind = 'bill' and b.data->>'byReturn' = 'true' and b.created_at > now() - interval '30 days'
      order by b.created_at desc limit 50`,
  );
  return r.rows.map((x) => ({ orderId: x.data.id, ...(x.kind === "topup" ? { topup: true as const } : {}), paymentId: "", name: "", customer: x.customer ?? "", amount: x.b.amount, billId: x.bill, at: x.b.paidAt }));
}

/** Tuwaiq Pay sent the customer back with the bill's own key, so the payment went through. */
export const acceptHeld = (orderId: string) =>
  db().query("update docs set data = data || '{\"hold\": \"accepted\"}' where kind = 'order' and id = $1 and data->>'hold' in ('paying', 'claimed')", [orderId]);

/** Forgets orders nobody paid for: after a week, or a month when the payment page was opened. */
export const dropOldHeld = (q: PoolClient) =>
  q.query(
    `with old as (
       delete from docs o where o.kind = 'order' and o.data->>'hold' = 'paying'
         and o.created_at < now() - case when exists (select 1 from docs b where b.kind = 'bill' and b.data->>'orderId' = o.id) then interval '30 days' else interval '7 days' end
         and not exists (select 1 from docs p where p.kind = 'payment' and p.id = o.data->>'paymentId' and p.data->>'status' = 'paid')
       returning o.data->>'paymentId' as pid
     ) delete from docs where kind = 'payment' and id in (select pid from old)`,
  );
