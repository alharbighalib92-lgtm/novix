import type { NeedAnswer, Order } from "./types";

/**
 * What the customer has filled in at checkout, so a reload doesn't lose half of it. It lives in this tab only and goes
 * when the order is placed or they sign out.
 */
export interface CheckoutDraft {
  link: string;
  serviceId: string;
  packageId?: string;
  keep: boolean;
  step: number;
  brief: Order["brief"];
  lang: Order["brief"]["language"] | null;
  addonIds: string[];
  answers: Record<string, { v: NeedAnswer; note?: string }>;
  agreed: boolean;
  coupon?: string;
  method: string | null;
}

const KEY = "novix-checkout";
/** Only the first checkout a page load shows can be the one that was reloaded; after that the visitor walked there. */
let shown = false;

export function readDraft(): CheckoutDraft | null {
  try {
    const d = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as CheckoutDraft | null;
    return d?.brief && Array.isArray(d.addonIds) && d.answers ? d : null;
  } catch {
    return null;
  }
}

export function saveDraft(d: CheckoutDraft) {
  shown = true;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(d));
  } catch {}
}

/** Forgets what was filled in: all of it, or only when it's for this service. */
export function dropDraft(serviceId?: string) {
  try {
    if (!serviceId || readDraft()?.serviceId === serviceId) sessionStorage.removeItem(KEY);
  } catch {}
}

/** Whether this checkout is here again after a reload, or after coming back to it from another site. */
export function reloaded() {
  if (shown) return false;
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (!nav || (nav.type !== "reload" && nav.type !== "back_forward")) return false;
  const at = new URL(nav.name);
  return at.pathname + at.search === window.location.pathname + window.location.search;
}
