import type { Addon, Coupon, Order } from "./types";

export const VAT_RATE = 0.15;

const r2 = (n: number) => Math.round(n * 100) / 100;

export function couponError(c: Coupon, subtotal: number): "inactive" | "expired" | "limit" | "minimum" | null {
  if (!c.active) return "inactive";
  if (c.expiresAt && new Date(c.expiresAt).getTime() < Date.now()) return "expired";
  if (c.maxUses != null && c.uses >= c.maxUses) return "limit";
  if (c.minSubtotal != null && subtotal < c.minSubtotal) return "minimum";
  return null;
}

export function computeTotals(packagePrice: number, addons: Addon[], coupon: Coupon | null) {
  const subtotal = packagePrice + addons.reduce((n, a) => n + a.price, 0);
  let discount = 0;
  if (coupon) {
    discount = coupon.kind === "percent" ? (subtotal * coupon.value) / 100 : coupon.value;
    discount = Math.min(discount, subtotal);
  }
  // Prices already include VAT: the total is what the customer sees, and the VAT is the share inside it.
  const total = r2(subtotal - discount);
  const vat = r2(total - total / (1 + VAT_RATE));
  return { subtotal: r2(subtotal), discount: r2(discount), vat, total };
}

/** Still waiting for the owner to set the final price; it can't be paid before that. */
export const awaitingPrice = (o: Pick<Order, "quote"> | undefined) => !!o?.quote && !o.quote.set;

/** The totals of an open-price order at a new project price, keeping its extras and its discount. */
export function quoteTotals(o: Pick<Order, "quote" | "subtotal" | "discount">, price: number, coupon: Coupon | null) {
  const base = price + o.subtotal - (o.quote?.price ?? 0);
  const off = coupon ?? { kind: "fixed", value: o.discount };
  return computeTotals(base, [], off as Coupon);
}

/** What a price goes back to when the launch offer ends: 99 at 30% off is 141. For display; orders never use it. */
export const regularPrice = (price: number, off: number) => Math.round(price / (1 - off / 100));
