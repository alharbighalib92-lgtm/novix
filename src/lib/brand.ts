import type { L, Order, Package, ProductBadge, Service } from "./types";
import type { DesignRow } from "./uiux";

const l = (ar: string, en: string): L => ({ ar, en });
const list = (...rows: [ar: string, en: string][]) => ({ ar: rows.map((r) => r[0]), en: rows.map((r) => r[1]) });

/** The wording of the Brand Identity Design page. */
export const BRAND_COPY: Pick<Service, "name" | "tagline" | "description" | "highlights"> = {
  name: l("تصميم الهوية البصرية", "Brand Identity Design"),
  tagline: l("اصنع علامة تجارية لا تُنسى.", "Build a brand people remember."),
  description: l(
    "في NOVIX، نصمم هويات بصرية تمنح علامتك التجارية شخصية مميزة وحضوراً احترافياً. نحول أفكارك ورؤيتك إلى هوية متكاملة تعكس قيم مشروعك وتترك انطباعاً مميزاً لدى عملائك.\n\nنبدأ من تصميم الشعار، مروراً باختيار الألوان والخطوط، وصولاً إلى بناء العناصر والأنماط البصرية التي تمنح علامتك التجارية مظهراً متناسقاً في جميع منصاتها واستخداماتها.\n\nلا نقدم مجرد شعار، بل نبني هوية بصرية متكاملة تساعد مشروعك على التميز وتعزز حضوره الرقمي والتجاري.",
    "At NOVIX, we design identities that give your brand its own character and a professional presence. We turn your ideas and vision into a complete identity that shows what your business stands for and stays with your customers.\n\nWe start with the logo, move on to colours and fonts, then build the elements and patterns that keep your brand consistent everywhere it appears.\n\nIt's more than a logo: it's a full visual identity that helps your business stand out, online and off.",
  ),
  highlights: list(
    ["شعار احترافي وفريد", "A professional, original logo"],
    ["ألوان وخطوط تعكس علامتك", "Colours and fonts that fit your brand"],
    ["مطبوعات وتصاميم للتواصل الاجتماعي", "Stationery and social media designs"],
    ["دليل استخدام الهوية البصرية", "Brand guidelines"],
  ),
};

/** The launch gift: one motion graphics clip of the logo with PREMIUM, once per customer. */
export const GIFT_PACKAGE = "brand-p";
export const GIFT_CLIP = l("مقطع موشن جرافيك لشعارك", "Motion graphics clip of your logo");
export const GIFT_BADGE: ProductBadge = { text: l("مقطع موشن جرافكس مجاناً", "Free motion graphics clip"), look: "violet", icon: "sparkle" };

/** An order that was cancelled gives the gift back. */
export const giftUsed = (orders: Pick<Order, "gift" | "status" | "userId">[], userId?: string) =>
  orders.some((o) => o.gift && o.status !== "cancelled" && o.userId === userId);

/** The two packages as the owner wrote and priced them. */
export const BRAND_PACKAGES: Record<string, Pick<Package, "name" | "price" | "revisions" | "features" | "badge">> = {
  "brand-s": {
    name: l("NOVIX STARTER", "NOVIX STARTER"),
    price: 100,
    revisions: 2,
    features: list(
      ["تصميم شعار احترافي", "Professional logo design"],
      ["اختيار ألوان العلامة التجارية", "Your brand colours"],
      ["تحديد الخطوط المناسبة", "Fonts that fit your brand"],
      ["تحديد النمط البصري", "A visual style for your brand"],
      ["تسليم ملفات الشعار بجودة عالية", "High-quality logo files"],
      ["تعديلان على التصميم", "Two revisions"],
    ),
  },
  "brand-p": {
    name: l("NOVIX PREMIUM", "NOVIX PREMIUM"),
    price: 399,
    revisions: 5,
    badge: GIFT_BADGE,
    features: list(
      ["تصميم شعار احترافي ومميز", "A distinctive, professional logo"],
      ["نظام ألوان وخطوط متكامل", "A complete colour and font system"],
      ["بناء الهوية البصرية بالكامل", "Your full visual identity"],
      ["تصميم بطاقة أعمال", "Business card design"],
      ["6 تصاميم لمنصات التواصل الاجتماعي", "6 social media designs"],
      ["تصميم المطبوعات", "Stationery design"],
      ["دليل الهوية البصرية (Brand Guidelines)", "Brand guidelines"],
      ["قوالب جاهزة للاستخدام", "Ready-to-use templates"],
      ["5 تعديلات على التصميم", "Five revisions"],
    ),
  },
};

/** Packages that are no longer sold, so orders made for them keep their name. */
export const PAST_PACKAGES: Record<string, L> = {
  "brand-g": l("NOVIX GROWTH", "NOVIX GROWTH"),
  "brand-x": l("NOVIX ULTIMATE", "NOVIX ULTIMATE"),
};

export const BRAND_SERVICES: DesignRow[] = [
  { name: "Logo Design", text: l("تصميم شعارات احترافية وفريدة.", "Professional, original logos."), demo: "brand-coffee" },
  { name: "Visual Identity", text: l("بناء هوية بصرية متناسقة.", "An identity that looks the same everywhere."), demo: "brand-tech" },
  { name: "Color Palette", text: l("اختيار لوحة ألوان تعكس شخصية العلامة.", "Colours that match your brand's character."), demo: "brand-scent" },
  { name: "Typography", text: l("اختيار الخطوط المناسبة.", "The right fonts for your brand.") },
  { name: "Brand Patterns", text: l("تصميم الأنماط والعناصر البصرية.", "Patterns and visual elements.") },
  { name: "Business Stationery", text: l("تصميم بطاقات الأعمال والمطبوعات.", "Business cards and printed items.") },
  { name: "Social Media Design", text: l("تصاميم مخصصة لمنصات التواصل الاجتماعي.", "Designs made for your social accounts.") },
  { name: "Brand Guidelines", text: l("إعداد دليل استخدام الهوية البصرية.", "A guide to using your identity.") },
];
