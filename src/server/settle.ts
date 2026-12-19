import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { db, ensureSchema, getDoc, putDoc, tx } from "./db";
import { rowToUser } from "./auth";
import { assetBase } from "./mail";
import { mailPaid } from "./order-mail";
import { getTapCharge, type TapCharge } from "./tap";
import type { Notice, Order, Payment } from "@/lib/types";

/**
 * Marks an order paid from a Tap charge id. The charge is always re-read from Tap with the
 * secret key, so a forged redirect or webhook can't mark anything paid.
 */
export async function settleTapCharge(chargeId: string): Promise<{ status: "paid" | "failed" | "pending"; orderId?: string; message?: string }> {
  await ensureSchema();
  const charge = await getTapCharge(chargeId);
  if (!charge) return { status: "failed" };
  const orderId = charge.metadata?.order_id ?? charge.reference?.order;
  if (!orderId) return { status: "failed" };
  const order = await tx(async (q) => getDoc<Order>(q, "order", orderId));
  if (!order) return { status: "failed" };
  if (charge.currency !== "SAR" || Math.abs(charge.amount - order.total) > 0.005) return { status: "failed", orderId, message: "mismatch" };
  if (charge.status === "INITIATED" || charge.status === "IN_PROGRESS") return { status: "pending", orderId };
  if (charge.status !== "CAPTURED") return { status: "failed", orderId, message: charge.response?.message };

  const settled = await tx(async (q) => {
    const p = await getDoc<Payment>(q, "payment", order.paymentId, true);
    if (!p || p.status === "paid") return null;
    // One Tap charge can settle only one order.
    const used = await q.query("select 1 from docs where kind = 'payment' and data->>'gatewayId' = $1", [charge.id]);
    if (used.rowCount) return null;
    const at = new Date().toISOString();
    const paid: Payment = {
      ...p,
      status: "paid",
      paidAt: at,
      gatewayId: charge.id,
      reference: charge.id.toUpperCase(),
      last4: charge.card?.last_four || undefined,
      method: methodOf(charge),
    };
    await putDoc(q, "payment", p.id, p.userId, paid);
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
    return paid;
  });
  if (settled) {
    after(async () => {
      const r = await db().query("select * from users where id = $1", [settled.userId]);
      if (r.rows[0]) await mailPaid({ order, payment: settled, customer: rowToUser(r.rows[0]), origin: assetBase() });
    });
  }
  return { status: "paid", orderId };
}

const methodOf = (c: TapCharge): Payment["method"] =>
  /apple/i.test(`${c.source?.payment_method ?? ""}${c.source?.payment_type ?? ""}`) ? "applepay" : "card";
