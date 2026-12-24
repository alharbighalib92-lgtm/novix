import type { Locale } from "./types";

export function money(n: number, locale: Locale) {
  const num = new Intl.NumberFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-US", {
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n);
  return locale === "ar" ? `${num} ر.س` : `SAR ${num}`;
}

export function date(iso: string, locale: Locale, withTime = false) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

/** The word for days after a number: Arabic uses أيام from 3 to 10. */
/** "3 أيام", "12 يوماً"; one and two days have words of their own in Arabic. */
export const dayCount = (n: number, locale: Locale) => {
  if (locale === "ar") return n === 1 ? "يوم" : n === 2 ? "يومين" : `${n} ${n >= 3 && n <= 10 ? "أيام" : "يوماً"}`;
  return `${n} ${n === 1 ? "day" : "days"}`;
};

/** "Ordered 12 times", with the Arabic forms of مرة. */
export const timesOrdered = (n: number, locale: Locale) => {
  const x = new Intl.NumberFormat("en-US").format(n);
  if (locale === "en") return n === 1 ? "Ordered once" : `Ordered ${x} times`;
  if (n === 1) return "طُلبت مرة واحدة";
  if (n === 2) return "طُلبت مرتين";
  return `طُلبت ${x} ${n % 100 >= 3 && n % 100 <= 10 ? "مرات" : "مرة"}`;
};

export function cx(...a: (string | false | null | undefined)[]) {
  return a.filter(Boolean).join(" ");
}
