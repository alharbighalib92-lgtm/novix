import { cache } from "react";
import { db, listDocs } from "./db";
import { paidOrders } from "./stats";
import { couponError } from "@/lib/pricing";
import type { Coupon, Service } from "@/lib/types";

/** What every visitor may see, so that pages can arrive with the services and prices already in them. */
export interface PublicData {
  services: Service[];
  coupons: Coupon[];
}

/** With how often each service was ordered: paid orders here, and the ones the owner counted before the site. */
export const withSold = (services: Service[], paid: Record<string, number>): Service[] => services.map((s) => ({ ...s, sold: (paid[s.id] ?? 0) + (s.soldBefore ?? 0) }));

/** Public view of a coupon: how often it was used stays private. */
export const publicCoupon = (c: Coupon): Coupon => ({ ...c, uses: 0, maxUses: undefined });

/** The advertised offers. Other codes stay private. */
export const featured = (coupons: Coupon[]): Coupon[] => coupons.filter((c) => c.featured && !couponError(c, Infinity)).map(publicCoupon);

let last: PublicData | null = null;

/** Only reads, as pages are also made while the site is being built. When the database can't be reached, the last answer stands; without one, the page fills in once it opens. */
export const publicData = cache(async (): Promise<PublicData | null> => {
  try {
    const [services, paid, coupons] = await Promise.all([listDocs<Service>(db(), "service"), paidOrders(), listDocs<Coupon>(db(), "coupon")]);
    last = { services: withSold(services, paid).filter((s) => s.active).sort((a, b) => a.sort - b.sort), coupons: featured(coupons) };
  } catch (err) {
    console.error("Public data", (err as Error)?.name);
  }
  return last;
});
