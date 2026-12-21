import type { Addon, Coupon } from "./types";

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
