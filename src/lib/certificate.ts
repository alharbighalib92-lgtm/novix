import type { L, Order, Payment } from "./types";

export type CertificateTier = "bronze" | "silver" | "gold";

export const TIER_NAME: Record<CertificateTier, L> = {
  bronze: { ar: "البرونزية", en: "Bronze" },
  silver: { ar: "الفضية", en: "Silver" },
  gold: { ar: "الذهبية", en: "Gold" },
};

/** Under 300 riyals bronze, 300 to 500 silver, over 500 gold: by what the customer paid. */
export const tierOf = (total: number): CertificateTier => (total < 300 ? "bronze" : total <= 500 ? "silver" : "gold");

/** The certificate an order has earned: only once the whole project is delivered, and not when its money went back. */
export function certificateFor(order: Order, payment?: Pick<Payment, "status"> | null): { tier: CertificateTier; at: string } | null {
  if (order.stage !== "delivered" || order.status !== "completed" || order.hold || payment?.status === "refunded" || payment?.status === "failed") return null;
  const at = [...order.history].reverse().find((h) => h.stage === "delivered")?.at;
  return at ? { tier: tierOf(order.total), at } : null;
}
