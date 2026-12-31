import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { db, ensureSchema, getDoc, putDoc, tx } from "./db";
import { claimHeld, mailOpened, openHeld } from "./held";
import { assetBase } from "./mail";
import { mailPaid, mailPayCheck, mailTopUp, type PayProblem } from "./order-mail";
import type { Bill } from "./tuwaiq";
import { mailGate, userById } from "./util";
import { creditTopUp, markTopUp, type TopUp } from "./wallet";
import type { Notice, Order, Payment } from "@/lib/types";

export interface PaidBill {
  transactionId?: string;
  merchantTransactionId?: string;
  transactionType?: string;
  transactionStatus?: string;
  bill?: { id?: number | string; status?: string; amount?: number; currency?: { code?: string } };
}

export type NoticeResult = "paid" | "again" | "ignored" | "problem" | "secret" | "shape" | "error";
export interface GatewayNotice {
  at: string;
  result: NoticeResult;
  billId?: string;
}

/** Keeps the last notice from Tuwaiq Pay, so the owner can see in the dashboard whether confirmations arrive. */
export async function noteNotice(result: NoticeResult, billId?: number | string) {
  const value: GatewayNotice = { at: new Date().toISOString(), result, ...(billId ? { billId: String(billId).slice(0, 40) } : {}) };
  await ensureSchema();
  await db().query("insert into meta(key, value) values ('gatewaynotice', $1) on conflict (key) do update set value = excluded.value", [JSON.stringify(value)]);
}

export async function lastNotice(): Promise<GatewayNotice | null> {
  const r = await db().query("select value from meta where key = 'gatewaynotice'");
  return r.rows[0] ? (JSON.parse(r.rows[0].value) as GatewayNotice) : null;
}

const PAID = ["PENDING_SETTLEMENT", "SETTLED", "APPROVED"];

const sameTransaction = (t: PaidBill, bill: Bill) =>
  t.transactionId === bill.transactionId || (!!t.merchantTransactionId && t.merchantTransactionId === bill.merchantTransactionId);

/**
 * A notice about one of this site's bills that can't be taken as a payment: its secret is wrong, or it says something
 * unexpected. Nothing is marked paid, but the order shows and the owner is told, as Tuwaiq Pay won't send it again.
 */
export async function flagNotice(t: PaidBill | undefined, why: "secret" | "unclear") {
  if (!t?.bill?.id) return;
  await ensureSchema();
  const bill = await getDoc<Bill>(db(), "bill", String(t.bill.id));
  if (!bill || bill.paidAt || bill.problem || !sameTransaction(t, bill)) return;
  if (bill.topup) await markTopUp(bill.orderId, "claimed");
  else await claimHeld(bill.orderId);
  if (await mailGate(`paycheck:${bill.id}`, 7 * 1440))
    after(() => mailPayCheck({ orderId: bill.orderId, billId: bill.id, amount: bill.amount, why, topup: bill.topup, listed: !bill.topup, origin: assetBase() }));
}

/** Whether a payment taken on return is still unconfirmed, a little later: the webhook usually lands around the same time. */
async function stillByReturn(billId: string) {
  await new Promise((r) => setTimeout(r, 8_000));
  return !!(await getDoc<Bill>(db(), "bill", billId).catch(() => null))?.byReturn;
}

/**
 * The customer came back with the bill's own key. The owner chose to take that as paid at once, without waiting for the
 * webhook, so the order opens or the wallet is credited now. The bill stays marked until the webhook confirms it too.
 */
export const settleReturn = (bill: Bill) =>
  settleBill({ transactionId: bill.transactionId, transactionStatus: PAID[0], bill: { id: bill.id, status: "PAID", amount: bill.amount } }, true);

/** Settles payments that were accepted on return and still wait, for one customer or for all: nothing accepted is left hanging. */
export async function settleAccepted(userId?: string) {
  const r = await db().query(
    `select b.data from docs d
       join lateral (
         select data from docs where kind = 'bill' and data->>'orderId' = d.id and data->>'paidAt' is null and data->>'problem' is null order by created_at desc limit 1
       ) b on true
      where ($1::text is null or d.owner_id = $1)
        and ((d.kind = 'topup' and d.data->>'state' = 'accepted') or (d.kind = 'order' and d.data->>'hold' = 'accepted' and d.data->>'status' <> 'cancelled'))
      limit 20`,
    [userId ?? null],
  );
  for (const x of r.rows) await settleReturn(x.data as Bill).catch((err) => console.error("Accepted payment not settled", (x.data as Bill).id, (err as Error)?.name));
}

/**
 * Marks an order paid from Tuwaiq Pay's webhook, once its signature has been checked. The bill must be
 * one this site created, for the same transaction and amount. Hearing of the same payment again changes nothing.
 */
export async function settleBill(t: PaidBill, byReturn = false): Promise<"paid" | "again" | "ignored" | "problem"> {
  const b = t.bill;
  if (!b?.id || (b.status && b.status !== "PAID") || !PAID.includes(t.transactionStatus ?? "") || (t.transactionType && t.transactionType !== "DB")) {
    console.error("Tuwaiq Pay webhook not a payment", b?.id, b?.status, t.transactionStatus, t.transactionType);
    await flagNotice(t, "unclear");
    return "ignored";
  }
  await ensureSchema();
  const r = await tx(async (q) => {
    const bill = await getDoc<Bill>(q, "bill", String(b.id), true);
    if (!bill) return null;
    const same = sameTransaction(t, bill) && Math.abs(Number(b.amount) - bill.amount) <= 0.005;
    if (bill.paidAt && bill.byReturn && !byReturn && same) {
      const { byReturn: _, ...confirmed } = bill;
      void _;
      await putDoc(q, "bill", bill.id, null, confirmed);
    }
    if (bill.paidAt || bill.problem) return { again: true as const };
    const settled: Bill = { ...bill, paidAt: new Date().toISOString(), ...(byReturn ? { byReturn: true as const } : {}) };
    const topup = bill.topup ? await getDoc<TopUp>(q, "topup", bill.orderId, true) : null;
    const order = bill.topup ? null : await getDoc<Order>(q, "order", bill.orderId, true);
    const p = order && (await getDoc<Payment>(q, "payment", order.paymentId, true));
    const at = new Date().toISOString();
    const stop = async (problem: PayProblem) => {
      await putDoc(q, "bill", bill.id, null, { ...bill, problem });
      return { problem, bill, order };
    };
    if (!same || (b.currency?.code ?? "SAR") !== "SAR") return stop("mismatch");
    if (bill.topup) {
      if (!topup) return stop("gone");
      if (topup.state === "paid") return stop("twice");
      if (Math.abs(topup.amount - bill.amount) > 0.005) return stop("mismatch");
      await putDoc(q, "bill", bill.id, null, settled);
      return { credited: await creditTopUp(q, topup, bill.id), billId: bill.id };
    }
    if (!order || !p) return stop("gone");
    if (p.status === "paid" || p.status === "refunded") return stop("twice");
    if (Math.abs(order.total - bill.amount) > 0.005) return stop("mismatch");

    await putDoc(q, "bill", bill.id, null, settled);
    const paid: Payment = { ...p, status: "paid", paidAt: at, gatewayId: bill.transactionId, reference: `TWQ-${bill.id}`, last4: undefined, method: p.method === "applepay" ? "applepay" : "card" };
    await putDoc(q, "payment", p.id, p.userId, paid);
    // The money for a cancelled order did arrive, but no work starts: the owner decides.
    if (order.status === "cancelled") return { problem: "cancelled" as const, bill, order };
    const n: Notice = {
      id: "n-" + randomBytes(6).toString("hex"),
      userId: p.userId,
      orderId: order.id,
      title: { en: "Payment confirmed", ar: "تم تأكيد الدفع" },
      body: { en: `We've confirmed your payment for ${order.id}. Work starts now.`, ar: `تم تأكيد دفعتك للطلب ${order.id}. بدأنا العمل الآن.` },
      createdAt: at,
      readBy: [],
    };
    await putDoc(q, "notice", n.id, p.userId, n);
    return { paid, order: await openHeld(q, order), fresh: !!order.hold };
  });
  if (!r) {
    console.error("Tuwaiq Pay webhook for a bill this site didn't create", b.id);
    return "ignored";
  }
  if ("again" in r) return "again";
  if ("problem" in r) {
    if (!r.bill.topup) await claimHeld(r.bill.orderId);
    console.error("Tuwaiq Pay payment needs a look", r.bill.id, r.bill.orderId, r.problem);
    after(() => mailPayCheck({ orderId: r.bill.orderId, billId: r.bill.id, amount: Number(b.amount) || r.bill.amount, why: r.problem, topup: r.bill.topup, listed: !!r.order, origin: assetBase() }));
    return "problem";
  }
  if (r.credited) {
    after(async () => {
      const customer = await userById(r.credited.userId);
      if (customer) await mailTopUp({ ...r.credited, billId: r.billId, customer, check: byReturn && (await stillByReturn(r.billId)), origin: assetBase() });
    });
    return "paid";
  }
  after(async () => {
    if (r.fresh) await mailOpened(r.order, r.paid.method, true, assetBase());
    const customer = await userById(r.paid.userId);
    if (customer) await mailPaid({ order: r.order, payment: r.paid, customer, check: byReturn && (await stillByReturn(String(b.id))), origin: assetBase() });
  });
  return "paid";
}
