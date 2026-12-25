import type { L } from "@/lib/types";

/** One detail found in a document, and the line it came from. */
export interface Found { kind: Kind; label?: string; value: string; line: number }
export type Kind = "total" | "amount" | "date" | "party" | "ref" | "tax" | "iban" | "phone" | "email" | "link" | "pair";
export const KIND: Record<Kind, L> = {
  total: { ar: "الإجمالي", en: "Total" },
  amount: { ar: "مبلغ", en: "Amount" },
  date: { ar: "تاريخ", en: "Date" },
  party: { ar: "طرف", en: "Party" },
  ref: { ar: "رقم مرجعي", en: "Reference" },
  tax: { ar: "الرقم الضريبي", en: "VAT number" },
  iban: { ar: "آيبان", en: "IBAN" },
  phone: { ar: "جوال أو هاتف", en: "Phone" },
  email: { ar: "بريد إلكتروني", en: "Email" },
  link: { ar: "رابط", en: "Link" },
  pair: { ar: "معلومة", en: "Detail" },
};
const ORDER: Kind[] = ["total", "party", "ref", "date", "tax", "iban", "phone", "email", "amount", "link", "pair"];

const digits = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/٫/g, ".").replace(/٬/g, ",");
const MONTH = "يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر|محرم|صفر|ربيع الأول|ربيع الآخر|ربيع الثاني|جمادى الأولى|جمادى الآخرة|رجب|شعبان|رمضان|شوال|ذو القعدة|ذو الحجة|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const DATE = new RegExp(`(?<!\\d)(?:\\d{4}[/.-]\\d{1,2}[/.-]\\d{1,2}|\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{4}|\\d{1,2}\\s+(?:${MONTH})\\s+\\d{4}|(?:${MONTH})\\s+\\d{1,2},?\\s+\\d{4})(?!\\d)`, "gi");
const NUM = "\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?";
const CUR = "ر\\.\\s?س\\.?|ريال(?: سعودي)?|﷼|\u20c1|SAR|SR|USD|\\$|AED|درهم";
const MONEY = new RegExp(`(?:(?:${CUR})\\s*(?:${NUM})|(?:${NUM})\\s*(?:${CUR}))`, "gi");
const TOTAL = /(الإجمالي|الاجمالي|المجموع|الصافي|المبلغ المستحق|grand total|total due|amount due|\btotal\b)/i;
const SUB = /(قبل الضريبة|الفرعي|غير شامل|subtotal|sub-total|excl)/i;
const PARTY = /^(المورد|البائع|العميل|المشتري|السادة|إلى|من|الطرف الأول|الطرف الثاني|الاسم|اسم العميل|اسم الشركة|المؤجر|المستأجر|supplier|seller|vendor|customer|client|buyer|bill to|from|to|name|first party|second party|landlord|tenant)$/i;
const REF = /(رقم الفاتورة|رقم العقد|رقم الطلب|رقم المرجع|المرجع|السجل التجاري|invoice (?:no|number|#)|contract (?:no|number)|order (?:no|number)|reference|\bref\b)/i;

export function pull(lines: string[]): Found[] {
  const out: Found[] = [];
  const seen = new Set<string>();
  const add = (kind: Kind, value: string, line: number, label?: string) => {
    const v = value.trim().replace(/[،,.;؛]+$/, "");
    const key = v.replace(/\s/g, "").toLowerCase();
    if (!v || seen.has(key)) return;
    seen.add(key);
    out.push({ kind, value: v, line, label });
  };
  lines.forEach((raw, i) => {
    // A spaced number inside a right-to-left line is laid out back to front in a PDF.
    let s = digits(raw).replace(/(?<!\d)(\d{3,4}) (\d{3,4}) (05\d{1,2})(?!\d)/g, "$3 $2 $1");
    const take = (re: RegExp, kind: Kind) => { s = s.replace(re, (m) => { add(kind, m, i); return " "; }); };
    const found = s.match(/^\s*([^:：|]{2,34}?)\s*([:：]|\s\|\s)\s*(.{1,120})$/);
    // A table row counts when it holds a number, which leaves out its headings.
    const pair = found && (found[2].trim() !== "|" || /\d/.test(found[3])) ? [found[0], found[1], found[3]] : null;
    const [label, value] = pair && !/^https?$/i.test(pair[1].trim()) ? [pair[1].trim(), pair[2].trim()] : ["", ""];

    if (TOTAL.test(s) && !SUB.test(s)) {
      const nums = [...s.replace(/\d+(?:\.\d+)?\s*[%٪]/g, " ").matchAll(new RegExp(NUM, "g"))].map((x) => x[0]);
      if (nums.length) { add("total", s.match(MONEY)?.at(-1) ?? nums.at(-1)!, i, label || undefined); return; }
    }
    take(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "email");
    take(/(?:https?:\/\/|www\.)[^\s|،]+/gi, "link");
    take(/\bSA\s?\d{2}(?:\s?\d){20}(?!\d)/gi, "iban");
    take(/(?<!\d)3\d{13}3(?!\d)/g, "tax");
    if (label && REF.test(label)) return add("ref", value, i, label);
    if (label && PARTY.test(label) && !/^[\d\s/.-]+$/.test(value)) return add("party", value, i, label);
    const dates = s.match(DATE);
    dates?.forEach((d) => add("date", d, i, label || undefined));
    s = s.replace(DATE, " ");
    const phone = /(?<!\d)(?:(?:\+|00)966[\s-]?\d(?:[\s-]?\d){7,8}|05\d(?:[\s-]?\d){7}|01[1-7](?:[\s-]?\d){7}|(?:9200|800)(?:[\s-]?\d){5,6})(?!\d)/g;
    const money = s.match(MONEY);
    if (!money) take(phone, "phone");
    money?.forEach((x) => add("amount", x, i, label || undefined));
    if (label && !dates && !money && s.replace(/[^\p{L}\p{N}]/gu, "").length > label.replace(/[^\p{L}\p{N}]/gu, "").length) add("pair", value, i, label);
  });
  return out.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.line - b.line).slice(0, 40);
}

const TYPES: [RegExp, L][] = [
  [/(فاتورة|invoice)/i, { ar: "فاتورة", en: "Invoice" }],
  [/(عقد|اتفاقية|contract|agreement)/i, { ar: "عقد", en: "Contract" }],
  [/(السيرة الذاتية|الخبرات|curriculum|resume|work experience)/i, { ar: "سيرة ذاتية", en: "CV" }],
  [/(عرض سعر|quotation|quote)/i, { ar: "عرض سعر", en: "Quotation" }],
  [/(كشف حساب|statement)/i, { ar: "كشف حساب", en: "Statement" }],
  [/(تقرير|report)/i, { ar: "تقرير", en: "Report" }],
];
/** What the document looks like, judged from its first lines. */
export const docType = (lines: string[]): L => {
  const top = lines.slice(0, 12);
  for (const l of top) for (const [re, name] of TYPES) if (re.test(l)) return name;
  return { ar: "مستند", en: "Document" };
};
