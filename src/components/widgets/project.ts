import type { L, Message, Order } from "@/lib/types";
import { STAGES } from "@/lib/types";
import { dayKey, type Bubble, type DayKind } from "./tiles";

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Whole days from `now` to `to`: 0 is today, negative is late. */
export const daysTo = (to: string | Date, now: Date) => Math.round((midnight(new Date(to)) - midnight(now)) / 86_400_000);

export function days(n: number): L {
  return {
    ar: n === 1 ? "يوم" : n === 2 ? "يومين" : n >= 3 && n <= 10 ? `${n} أيام` : `${n} يوماً`,
    en: n === 1 ? "1 day" : `${n} days`,
  };
}

export const progressOf = (o: Order) => STAGES.indexOf(o.stage) / (STAGES.length - 1);
/** Which of design, build and launch the order is in; 3 once it is delivered. */
export const stopOf = (o: Order) => (o.stage === "delivered" ? 3 : o.stage === "review" ? 2 : o.stage === "development" ? 1 : 0);

export function eta(o: Order, now: Date): L {
  if (o.stage === "delivered") return { ar: "وصل، وتم التسليم", en: "Arrived and delivered" };
  const n = daysTo(o.dueAt, now);
  if (n < 0) return { ar: "في اللمسات الأخيرة", en: "Final touches" };
  if (n === 0) return { ar: "يوصلك اليوم", en: "Arrives today" };
  return { ar: `يوصلك خلال ${days(n).ar}`, en: `Arrives in ${days(n).en}` };
}

export function bubbles(messages: Message[], pick: (l: L) => string, n = 2): Bubble[] {
  return messages.slice(-n).map((x) => ({
    id: x.id,
    mine: x.from === "client",
    text: (x.l ? pick(x.l) : x.text).trim() || x.files?.map((f) => f.name).join("، ") || "…",
  }));
}

/** Every day from the order to its delivery, for the calendar. */
export function span(from: string, to: string): Record<string, DayKind> {
  const a = new Date(midnight(new Date(from)));
  const z = midnight(new Date(to));
  const out: Record<string, DayKind> = {};
  for (let d = a, i = 0; d.getTime() < z && i < 400; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), i++) out[dayKey(d)] = "run";
  out[dayKey(a)] = "start";
  out[dayKey(new Date(z))] = "end";
  return out;
}
