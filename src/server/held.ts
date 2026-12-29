import type { PoolClient } from "pg";
import { getDoc, putDoc, db } from "./db";
import { mailNewOrder } from "./order-mail";
import { userById } from "./util";
import { giftUsed } from "@/lib/brand";
import type { Coupon, Order, Payment, Service } from "@/lib/types";

/*
 * An order to be paid online is held until the money arrives: nobody sees it, no email goes out, and its coupon and
 * gift aren't used up. A payment that is refused or never finished simply leaves it held, and it's removed later.
 */

export const isShown = (o: Pick<Order, "hold">) => !o.hold;

/** Leaves out held orders. The owner still sees the payment of one that may have been paid, to check it. */
export function shownOnly(orders: Order[], payments: Payment[], owner: boolean) {
  const hidden = new Set(orders.filter((o) => o.hold && !(owner && o.hold === "claimed")).map((o) => o.id));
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
    if (!giftUsed(mine.filter((x) => !x.hold), o.userId)) next.gift = true;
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

/** Forgets orders nobody paid for: after a week, or a month when the owner was asked to check the payment. */
export const dropOldHeld = (q: PoolClient) =>
  q.query(
    `with old as (
       delete from docs o where o.kind = 'order' and o.data->>'hold' in ('paying', 'claimed')
         and o.created_at < now() - case when o.data->>'hold' = 'claimed' then interval '30 days' else interval '7 days' end
         and not exists (select 1 from docs p where p.kind = 'payment' and p.id = o.data->>'paymentId' and p.data->>'status' = 'paid')
       returning o.data->>'paymentId' as pid
     ) delete from docs where kind = 'payment' and id in (select pid from old)`,
  );
