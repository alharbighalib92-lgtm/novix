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
export const dayWord = (n: number, locale: Locale) => (locale === "ar" ? (n >= 3 && n <= 10 ? "أيام" : "يوماً") : n === 1 ? "day" : "days");

export function cx(...a: (string | false | null | undefined)[]) {
  return a.filter(Boolean).join(" ");
}
