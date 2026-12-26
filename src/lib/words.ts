/** Folds a question so spelling differences don't matter: digits, hamza, taa marbuta, tashkeel and punctuation. */
export const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Words that point to each service, by slug, already folded the way the bots fold a question. */
export const SERVICE_WORDS: Record<string, string[]> = {
  "website-fixing": ["اصلاح", "تصليح", "اصلح", "تصلح", "خربان", "عطلان", "fix", "fixing", "repair"],
  "motion-graphics": ["موشن", "فيديو", "مقطع", "مقاطع", "انيميشن", "motion", "video", "animation"],
  "website-maintenance": ["صيانه", "maintenance"],
  "salla-store": ["سله", "salla"],
  "zid-store": ["زد", "zid"],
  "shopify-store": ["شوبيفاي", "شوبي", "shopify"],
  "ui-ux-design": ["واجهات", "واجهه", "ui", "ux"],
  "mobile-app-development": ["تطبيق", "app", "apps", "ios", "android", "اندرويد"],
  "ecommerce-development": ["متجر", "متاجر", "store", "shop", "ecommerce"],
  "website-development": ["موقع", "مواقع", "website", "site"],
  "ai-automation": ["اتمته", "automation", "automate", "workflow"],
  "ai-solutions": ["ذكاء", "شات بوت", "بوت", "مساعد", "ai", "chatbot", "assistant"],
  "brand-identity": ["هويه", "شعار", "لوقو", "logo", "brand"],
  "landing-pages": ["هبوط", "landing"],
};
export const hasWord = (q: string, words: string[]) => words.some((w) => (w.length <= 3 ? ` ${q} `.includes(` ${w} `) || (/[\u0600-\u06FF]/.test(w) && ` ${q} `.includes(` ال${w} `)) : q.includes(w)));

const EN = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
const AR = ["", "خدمة واحدة", "خدمتان", "ثلاث خدمات", "أربع خدمات", "خمس خدمات", "ست خدمات", "سبع خدمات", "ثماني خدمات", "تسع خدمات", "عشر خدمات", "إحدى عشرة خدمة", "اثنتا عشرة خدمة", "ثلاث عشرة خدمة", "أربع عشرة خدمة", "خمس عشرة خدمة", "ست عشرة خدمة", "سبع عشرة خدمة", "ثماني عشرة خدمة", "تسع عشرة خدمة", "عشرون خدمة"];

/** "Thirteen services", written out so that it reads as a headline. */
export const servicesInWords = (n: number, locale: "ar" | "en") =>
  locale === "ar" ? AR[n] || `${n} خدمة` : `${EN[n] || n} ${n === 1 ? "service" : "services"}`;
