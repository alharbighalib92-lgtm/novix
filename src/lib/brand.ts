import type { L, Package, ProductBadge, Service } from "./types";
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

export const MOTION_BADGE: ProductBadge = { text: l("موشن 3D حصري", "Exclusive 3D motion"), look: "violet", icon: "crown" };

/** The three packages as the owner priced them. Delivery days stay as set in the dashboard. */
export const BRAND_PACKAGES: Record<string, Pick<Package, "name" | "price" | "revisions" | "features" | "badge">> = {
  "brand-s": {
    name: l("NOVIX STARTER", "NOVIX STARTER"),
    price: 100,
    revisions: 2,
    features: list(
      ["تصميم شعار احترافي", "Professional logo design"],
      ["اختيار الألوان الأساسية", "Main brand colours"],
      ["اختيار الخطوط المناسبة", "Fonts that fit your brand"],
      ["تصميم هوية بصرية أساسية", "A basic visual identity"],
      ["توفير نسخ الشعار بجودة عالية", "High-quality logo files"],
      ["تسليم الملفات بصيغ PNG وJPG وPDF", "Files in PNG, JPG and PDF"],
      ["جولتان من التعديلات", "Two rounds of revisions"],
    ),
  },
  "brand-g": {
    name: l("NOVIX GROWTH", "NOVIX GROWTH"),
    price: 200,
    revisions: 3,
    features: list(
      ["جميع مميزات STARTER", "Everything in STARTER"],
      ["تصميم هوية بصرية متكاملة", "A complete visual identity"],
      ["تطوير لوحة ألوان احترافية", "A professional colour palette"],
      ["اختيار الخطوط الأساسية والثانوية", "Primary and secondary fonts"],
      ["تصميم أنماط وعناصر بصرية خاصة", "Your own patterns and visual elements"],
      ["تصميم بطاقة أعمال", "Business card design"],
      ["3 تصاميم لمنصات التواصل الاجتماعي", "3 social media designs"],
      ["دليل هوية بصرية مختصر", "A short brand guide"],
      ["تسليم ملفات الهوية بجودة عالية", "High-quality identity files"],
      ["3 جولات من التعديلات", "Three rounds of revisions"],
    ),
  },
  "brand-x": {
    name: l("NOVIX ULTIMATE", "NOVIX ULTIMATE"),
    price: 300,
    revisions: 5,
    badge: MOTION_BADGE,
    features: list(
      ["جميع مميزات GROWTH", "Everything in GROWTH"],
      ["مقطع موشن جرافيك واحد بتصميم 3D يعرض هويتك", "One 3D motion graphics clip of your identity"],
      ["تحريك الشعار والعناصر البصرية", "Animated logo and visual elements"],
      ["استخدام ألوان وخطوط الهوية في المقطع", "Your brand colours and fonts in the clip"],
      ["تسليم المقطع بصيغة MP4", "The clip delivered as MP4"],
      ["تصميم شعار احترافي مع نسخ متعددة", "Professional logo in several versions"],
      ["نظام هوية بصرية متكامل", "A full visual identity system"],
      ["تصميم أنماط وعناصر بصرية متقدمة", "Advanced patterns and visual elements"],
      ["تصميم بطاقة أعمال ومطبوعات", "Business card and stationery design"],
      ["6 تصاميم لمنصات التواصل الاجتماعي", "6 social media designs"],
      ["تصميم قوالب بصرية مخصصة للعلامة", "Custom visual templates for your brand"],
      ["دليل هوية Brand Guidelines متكامل", "Complete brand guidelines"],
      ["تنظيم ملفات الهوية للاستخدام الرقمي والمطبوع", "Files organised for digital and print"],
      ["تسليم الملفات بصيغ متعددة وعالية الجودة", "High-quality files in several formats"],
      ["5 جولات من التعديلات", "Five rounds of revisions"],
    ),
  },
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
