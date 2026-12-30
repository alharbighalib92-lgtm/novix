import type { Locale } from "./types";

/** The Saudi riyal symbol. Only our own pages can draw it (the font is in app/layout.tsx); elsewhere use `plainMoney`. */
export const RIYAL = "\u20c1";

/** The symbol always sits to the left of the number, in Arabic too, so the pair keeps its own direction. */
export const riyal = (num: string | number, sign = "") => `\u2066${sign}${RIYAL}\u00a0${num}\u2069`;

export function money(n: number, locale: Locale, sign = n < 0 ? "−" : "") {
  const num = new Intl.NumberFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-US", {
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(Math.abs(n));
  return riyal(num, sign);
}

/** The same amounts in letters, for emails, tooltips and screen readers, which have no riyal symbol yet. */
export const plainMoney = (text: string, locale: Locale) =>
  text.replace(/\u2066([+−]?)\u20c1\u00a0([\d.,]+)\u2069/g, (_, sign, num) => (locale === "ar" ? `${sign}${num} ر.س` : `${sign}SAR ${num}`)).replaceAll(RIYAL, locale === "ar" ? "ر.س" : "SAR");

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

export const minuteCount = (n: number, locale: Locale) => {
  if (locale === "ar") return n === 1 ? "دقيقة" : n === 2 ? "دقيقتين" : `${n} ${n >= 3 && n <= 10 ? "دقائق" : "دقيقة"}`;
  return `${n} ${n === 1 ? "minute" : "minutes"}`;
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
