import { PAY_ADDON } from "./requirements";
import { AI_COPY, AI_PACKAGE } from "./ai";
import { NEW_ADDONS, STORE_WALLET, WEB_PACKAGES } from "./packages";
import { BRAND_COPY, BRAND_PACKAGES } from "./brand";
import { FIX_SERVICE } from "./fixing";
import { MOTION_SERVICE } from "./motion-graphics";
import { APP_SERVICE } from "./mobile-app";
import { LANDING_COPY, LANDING_PACKAGES } from "./landing";
import { UX_COPY, UX_PACKAGES } from "./uiux";
import type { Addon, Coupon, Project, Service } from "./types";

const pkg = (
  id: string,
  en: string,
  ar: string,
  price: number,
  deliveryDays: number,
  revisions: number,
  fen: string[],
  far: string[],
  popular = false,
) => ({ id, name: { en, ar }, price, deliveryDays, revisions, features: { en: fen, ar: far }, popular });


/* ---------- Custom e-commerce: stores built from scratch on a platform ---------- */
const platformStore = (
  id: string,
  slug: string,
  platform: "salla" | "zid" | "shopify",
  sort: number,
  en: { name: string; tagline: string; description: string; highlights: string[] },
  ar: { name: string; tagline: string; description: string; highlights: string[] },
  prices: [number, number, number],
  extra: { en: string; ar: string },
): Service => ({
  id,
  slug,
  category: "commerce",
  platform,
  icon: "cart",
  sort,
  active: true,
  name: { en: en.name, ar: ar.name },
  tagline: { en: en.tagline, ar: ar.tagline },
  description: { en: en.description, ar: ar.description },
  highlights: { en: en.highlights, ar: ar.highlights },
  packages: [
    pkg(`${id}-s`, "Launch", "الانطلاق", prices[0], 7, 2,
      ["Store set up from scratch", "Theme styled to your brand", "Up to 30 products added", "Payments & shipping connected", "Arabic & English"],
      ["تأسيس المتجر من الصفر", "تنسيق القالب بهوية علامتك", "إضافة حتى 30 منتجاً", "ربط الدفع والشحن", "عربي وإنجليزي"]),
    pkg(`${id}-g`, "Growth", "النمو", prices[1], 14, 3,
      ["Everything in Launch", "Custom homepage design", "Up to 150 products", "Discount codes & bundles", extra.en, "Store analytics set up"],
      ["كل ما في الانطلاق", "تصميم صفحة رئيسية مخصصة", "حتى 150 منتجاً", "أكواد خصم وعروض مجمّعة", extra.ar, "تهيئة تحليلات المتجر"], true),
    pkg(`${id}-x`, "Pro", "الاحتراف", prices[2], 24, 5,
      ["Everything in Growth", "Fully custom store design", "Unlimited products", "Marketing pixels & SEO", "Automated customer messages", "60 days of support"],
      ["كل ما في النمو", "تصميم متجر مخصص بالكامل", "منتجات غير محدودة", "ربط بكسلات التسويق وتحسين الظهور", "رسائل تلقائية للعملاء", "دعم لمدة 60 يوماً"]),
  ],
});

const commerceServices: Service[] = [
  platformStore("svc-salla", "salla-store", "salla", 9,
    {
      name: "Salla store from scratch",
      tagline: "A Salla store that looks like your brand and is ready to sell on day one.",
      description: "We set up your Salla store from an empty account to the first order: brand-styled theme, products and categories, mada, Apple Pay and Tabby payments, shipping companies, and the settings Saudi shoppers expect.",
      highlights: ["mada, Apple Pay, Tabby & Tamara", "Saudi shipping companies connected", "Brand-styled Salla theme", "Training for your team"],
    },
    {
      name: "متجر سلة من الصفر",
      tagline: "متجر على سلة بهوية علامتك، جاهز للبيع من أول يوم.",
      description: "نبني متجرك على سلة من حساب فارغ حتى أول طلب: قالب منسّق بهويتك، المنتجات والتصنيفات، الدفع عبر مدى وApple Pay وتابي، شركات الشحن، وكل الإعدادات التي يتوقعها المتسوق السعودي.",
      highlights: ["مدى وApple Pay وتابي وتمارا", "ربط شركات الشحن السعودية", "قالب سلة بهوية علامتك", "تدريب فريقك على الإدارة"],
    },
    [300, 450, 600],
    { en: "Salla apps installed & set up", ar: "تثبيت تطبيقات سلة وإعدادها" }),
  platformStore("svc-zid", "zid-store", "zid", 10,
    {
      name: "Zid store from scratch",
      tagline: "A Zid store built around how your customers buy.",
      description: "We build your Zid store end to end: design, product catalogue, payments, shipping, and loyalty and marketing tools, so you launch with a store that is fast, clear and simple to run.",
      highlights: ["Zid Pay, mada & Apple Pay", "Shipping & fulfilment connected", "Loyalty & discount tools", "Training for your team"],
    },
    {
      name: "متجر زد من الصفر",
      tagline: "متجر على زد مبني حول طريقة شراء عملائك.",
      description: "نبني متجرك على زد بالكامل: التصميم، كتالوج المنتجات، الدفع، الشحن، وأدوات الولاء والتسويق، لتنطلق بمتجر سريع وواضح وسهل الإدارة.",
      highlights: ["زد باي ومدى وApple Pay", "ربط الشحن والتوصيل", "أدوات الولاء والخصومات", "تدريب فريقك على الإدارة"],
    },
    [400, 600, 800],
    { en: "Zid apps installed & set up", ar: "تثبيت تطبيقات زد وإعدادها" }),
  platformStore("svc-shopify", "shopify-store", "shopify", 11,
    {
      name: "Shopify store from scratch",
      tagline: "A Shopify store ready to sell in Saudi Arabia and beyond.",
      description: "We build your Shopify store from a blank account: a theme designed for your brand, full Arabic and right-to-left support, local and international payments, shipping rates, and the apps that matter.",
      highlights: ["Full Arabic & RTL support", "Local & international payments", "Multi-currency & markets", "Training for your team"],
    },
    {
      name: "متجر شوبيفاي من الصفر",
      tagline: "متجر على شوبيفاي جاهز للبيع في السعودية وخارجها.",
      description: "نبني متجرك على شوبيفاي من حساب فارغ: قالب مصمم لعلامتك، دعم كامل للعربية والاتجاه من اليمين، دفع محلي ودولي، أسعار الشحن، وأهم التطبيقات.",
      highlights: ["دعم كامل للعربية", "دفع محلي ودولي", "عملات وأسواق متعددة", "تدريب فريقك على الإدارة"],
    },
    [500, 750, 950],
    { en: "Shopify apps installed & set up", ar: "تثبيت تطبيقات شوبيفاي وإعدادها" }),
];

export const seedServices: Service[] = [
  {
    id: "svc-web",
    slug: "website-development",
    category: "build",
    icon: "globe",
    sort: 1,
    active: true,
    name: { en: "Website Development", ar: "تطوير المواقع" },
    tagline: {
      en: "Fast, responsive websites built to grow with you.",
      ar: "مواقع سريعة ومتجاوبة تنمو مع أعمالك.",
    },
    description: {
      en: "We design and build company websites from first sketch to launch: clear structure, fast pages, search-friendly code and a content system your team can update without us.",
      ar: "نصمم ونطوّر مواقع الشركات من أول فكرة حتى الإطلاق: هيكل واضح، صفحات سريعة، كود صديق لمحركات البحث، ونظام محتوى يستطيع فريقك تحديثه بسهولة.",
    },
    highlights: {
      en: ["Responsive on every screen", "SEO-ready structure", "Editable content (CMS)", "Analytics set up"],
      ar: ["متجاوب مع جميع الشاشات", "هيكل جاهز لمحركات البحث", "محتوى قابل للتعديل (CMS)", "ربط أدوات التحليل"],
    },
    packages: [
      { ...pkg("web-s", WEB_PACKAGES["web-s"].name.en, WEB_PACKAGES["web-s"].name.ar, 99, 10, 2, [], []), ...WEB_PACKAGES["web-s"] },
      { ...pkg("web-g", WEB_PACKAGES["web-g"].name.en, WEB_PACKAGES["web-g"].name.ar, 199, 18, 3, [], [], true), ...WEB_PACKAGES["web-g"] },
      { ...pkg("web-x", WEB_PACKAGES["web-x"].name.en, WEB_PACKAGES["web-x"].name.ar, 299, 30, 5, [], []), ...WEB_PACKAGES["web-x"] },
    ],
  },
  {
    id: "svc-shop",
    slug: "ecommerce-development",
    category: "build",
    icon: "cart",
    sort: 2,
    active: true,
    name: { en: "E-commerce Development", ar: "تطوير المتاجر الإلكترونية" },
    tagline: {
      en: "Online stores that make buying simple.",
      ar: "متاجر إلكترونية تجعل الشراء أسهل.",
    },
    description: {
      en: "From product catalog to checkout, we build stores that load fast and convert: local payment gateways, shipping, inventory and an admin your team will actually enjoy using.",
      ar: "من كتالوج المنتجات حتى إتمام الدفع، نبني متاجر سريعة وفعّالة: بوابات دفع محلية، شحن، إدارة مخزون، ولوحة تحكم سهلة لفريقك.",
    },
    highlights: {
      en: ["Local payment gateways", "Shipping integration", "Inventory & orders", "Discount engine"],
      ar: ["بوابات دفع محلية", "ربط شركات الشحن", "إدارة المخزون والطلبات", "نظام خصومات"],
    },
    packages: [
      pkg("shop-s", "NOVIX STARTER", "NOVIX STARTER", 149, 14, 2,
        ["Up to 50 products", "Payment gateway", "Order management", "Responsive store"],
        ["حتى 50 منتجاً", "بوابة دفع", "إدارة الطلبات", "متجر متجاوب"]),
      pkg("shop-g", "NOVIX GROWTH", "NOVIX GROWTH", 249, 25, 3,
        ["Up to 500 products", "Shipping integration", "Coupons & offers", "Customer accounts", "Arabic & English"],
        ["حتى 500 منتج", "ربط الشحن", "كوبونات وعروض", "حسابات العملاء", "عربي وإنجليزي"], true),
      pkg("shop-x", "NOVIX ULTIMATE", "NOVIX ULTIMATE", 399, 40, 5,
        ["Unlimited products", "ERP / POS integration", "Multi-currency", "Custom checkout", "6 months support", ...STORE_WALLET.en],
        ["منتجات غير محدودة", "ربط أنظمة ERP / POS", "تعدد العملات", "صفحة دفع مخصصة", "دعم لمدة 6 أشهر", ...STORE_WALLET.ar]),
    ],
  },
  {
    id: "svc-ai",
    slug: "ai-solutions",
    category: "intelligence",
    icon: "sparkles",
    sort: 3,
    active: true,
    name: { en: "AI Solutions", ar: "حلول الذكاء الاصطناعي" },
    ...AI_COPY,
    openPrice: true,
    packages: [
      { ...pkg("ai-s", "", "", 499, 14, 2, [], []), ...AI_PACKAGE },
    ],
  },
  {
    id: "svc-auto",
    slug: "ai-automation",
    category: "intelligence",
    icon: "workflow",
    sort: 4,
    active: true,
    name: { en: "AI Automation", ar: "أتمتة الأعمال بالذكاء الاصطناعي" },
    tagline: {
      en: "Hand the repetitive work to software.",
      ar: "اترك المهام المتكررة للأنظمة.",
    },
    description: {
      en: "We map how work moves through your business, then automate the busywork: lead follow-up, invoices, reports, approvals and data entry, connected across the tools you already use.",
      ar: "نرسم مسار العمل داخل شركتك ثم نؤتمت المهام الروتينية: متابعة العملاء المحتملين، الفواتير، التقارير، الموافقات وإدخال البيانات، مترابطة مع الأدوات التي تستخدمها.",
    },
    highlights: {
      en: ["Workflow mapping", "CRM & email automation", "Document processing", "Hours saved, measured"],
      ar: ["رسم مسارات العمل", "أتمتة CRM والبريد", "معالجة المستندات", "قياس الوقت الموفَّر"],
    },
    packages: [
      pkg("auto-s", "Starter", "الأساسية", 4900, 7, 2,
        ["2 automated workflows", "Connect up to 3 tools", "Error alerts", "Handover guide"],
        ["مساران مؤتمتان", "ربط حتى 3 أدوات", "تنبيهات الأخطاء", "دليل تسليم"]),
      pkg("auto-g", "Growth", "النمو", 9900, 14, 3,
        ["6 automated workflows", "AI document processing", "Reporting dashboard", "Team training"],
        ["6 مسارات مؤتمتة", "معالجة مستندات بالذكاء الاصطناعي", "لوحة تقارير", "تدريب الفريق"], true),
      pkg("auto-x", "Scale", "التوسع", 19900, 30, 5,
        ["Unlimited workflows", "Custom integrations", "Approval flows", "Monitoring", "3 months support"],
        ["مسارات غير محدودة", "تكاملات مخصصة", "مسارات موافقات", "مراقبة مستمرة", "دعم لمدة 3 أشهر"]),
    ],
  },
  {
    id: "svc-uiux",
    slug: "ui-ux-design",
    category: "brand",
    icon: "layout",
    sort: 5,
    active: true,
    name: { en: "UI/UX Design", ar: "تصميم واجهات وتجربة المستخدم" },
    ...UX_COPY,
    packages: [
      { id: "ux-s", deliveryDays: 7, ...UX_PACKAGES["ux-s"] },
      { id: "ux-g", deliveryDays: 15, popular: true, ...UX_PACKAGES["ux-g"] },
    ],
  },
  {
    id: "svc-brand",
    slug: "brand-identity",
    category: "brand",
    icon: "pen",
    sort: 6,
    active: true,
    ...BRAND_COPY,
    packages: [
      { id: "brand-s", deliveryDays: 7, ...BRAND_PACKAGES["brand-s"] },
      { id: "brand-g", deliveryDays: 14, popular: true, ...BRAND_PACKAGES["brand-g"] },
      { id: "brand-x", deliveryDays: 25, ...BRAND_PACKAGES["brand-x"] },
    ],
  },
  MOTION_SERVICE,
  APP_SERVICE,
  {
    id: "svc-landing",
    slug: "landing-pages",
    category: "build",
    icon: "rocket",
    sort: 7,
    active: true,
    ...LANDING_COPY,
    packages: [
      { id: "lp-s", deliveryDays: 5, ...LANDING_PACKAGES["lp-s"] },
      { id: "lp-g", deliveryDays: 8, popular: true, ...LANDING_PACKAGES["lp-g"] },
      { id: "lp-x", deliveryDays: 14, ...LANDING_PACKAGES["lp-x"] },
    ],
  },
  FIX_SERVICE,
  {
    id: "svc-care",
    slug: "website-maintenance",
    category: "build",
    icon: "wrench",
    sort: 9,
    active: true,
    name: { en: "Website Maintenance", ar: "صيانة المواقع" },
    tagline: {
      en: "We keep your site fast, safe and up to date.",
      ar: "نحافظ على موقعك سريعاً وآمناً ومحدّثاً.",
    },
    description: {
      en: "Monthly care for websites and stores: updates, backups, security monitoring, speed checks and a set number of content changes every month.",
      ar: "رعاية شهرية للمواقع والمتاجر: تحديثات، نسخ احتياطي، مراقبة أمنية، فحص السرعة، وعدد محدد من تعديلات المحتوى كل شهر.",
    },
    highlights: {
      en: ["Daily backups", "Security monitoring", "Speed optimization", "Monthly report"],
      ar: ["نسخ احتياطي يومي", "مراقبة أمنية", "تحسين السرعة", "تقرير شهري"],
    },
    packages: [
      pkg("care-s", "Basic", "أساسية", 690, 30, 0,
        ["Monthly updates", "Weekly backups", "Uptime monitoring", "2 content edits"],
        ["تحديثات شهرية", "نسخ احتياطي أسبوعي", "مراقبة التشغيل", "تعديلان على المحتوى"]),
      pkg("care-g", "Pro", "احترافية", 1490, 30, 0,
        ["Daily backups", "Security scans", "Speed checks", "8 content edits", "Priority support"],
        ["نسخ احتياطي يومي", "فحص أمني", "فحص السرعة", "8 تعديلات على المحتوى", "أولوية في الدعم"], true),
      pkg("care-x", "Business", "أعمال", 2990, 30, 0,
        ["Everything in Pro", "Unlimited small edits", "Monthly improvements", "Same-day response"],
        ["كل مزايا الاحترافية", "تعديلات صغيرة غير محدودة", "تحسينات شهرية", "استجابة في نفس اليوم"]),
    ],
  },
  ...commerceServices,
];

export const seedAddons: Addon[] = [
  { id: "add-rush", name: { en: "Priority delivery (30% faster)", ar: "تسليم مستعجل (أسرع بـ 30٪)" }, price: 1500, days: 0 },
  { id: "add-copy", name: { en: "Professional copywriting", ar: "كتابة محتوى احترافية" }, price: 900, days: 2 },
  { id: "add-seo", name: { en: "Advanced SEO setup", ar: "تهيئة متقدمة لمحركات البحث" }, price: 1200, days: 2 },
  { id: "add-host", name: { en: "Hosting & domain setup (1 year)", ar: "استضافة ونطاق (سنة)" }, price: 750, days: 1 },
  { id: "add-train", name: { en: "Team training session", ar: "جلسة تدريب للفريق" }, price: 600, days: 1 },
  ...NEW_ADDONS,
  PAY_ADDON,
];

export const seedCoupons: Coupon[] = [
  {
    id: "cp-1",
    code: "NOVIX10",
    kind: "percent",
    value: 10,
    active: true,
    uses: 4,
    label: { en: "10% off your first project", ar: "خصم 10٪ على مشروعك الأول" },
    featured: true,
  },
  {
    id: "cp-2",
    code: "LAUNCH500",
    kind: "fixed",
    value: 500,
    active: true,
    maxUses: 50,
    minSubtotal: 5000,
    uses: 12,
    label: { en: "SAR 500 off orders above SAR 5,000", ar: "خصم 500 ريال على الطلبات فوق 5,000 ريال" },
  },
];

export const seedProjects: Project[] = [
  {
    id: "p-waqqad",
    slug: "waqqad",
    client: "WAQQAD",
    title: { en: "WAQQAD, smart fire detection", ar: "وقّاد، منظومة ذكية لرصد الحرائق" },
    summary: {
      en: "An interactive 3D website for a Saudi fire-detection project: a fixed-wing surveillance drone and a smart tower, a thermal-vision simulation and scenario films, in Arabic and English, installable as an app.",
      ar: "موقع تفاعلي ثلاثي الأبعاد لمشروع سعودي لرصد الحرائق: طائرة استطلاع ثابتة الجناح وبرج ذكي، ومحاكاة للرؤية الحرارية وأفلام لسيناريوهات الاستجابة، بالعربية والإنجليزية، ويمكن تثبيته كتطبيق.",
    },
    serviceSlugs: ["website-development", "ui-ux-design", "brand-identity"],
    year: 2026,
    kind: "site",
    colors: { bg: "#1d3428", fg: "#f3ecd6", accent: "#d8d24a", soft: "#2c4a3b" },
    stage: "ink",
    live: "https://alharbighalib92-lgtm.github.io/waqqad/",
    frameable: true,
    shots: { desktop: "/work/waqqad/desktop.jpg", mobile: "/work/waqqad/mobile.jpg" },
    logo: "/work/waqqad/mark.png",
    highlights: [
      { en: "3D drone and tower", ar: "طائرة وبرج ثلاثي الأبعاد" },
      { en: "Thermal-vision simulation", ar: "محاكاة الرؤية الحرارية" },
      { en: "Arabic and English", ar: "عربي وإنجليزي" },
      { en: "Installable app", ar: "قابل للتثبيت كتطبيق" },
    ],
  },
  {
    id: "p-cyberscan",
    slug: "cyberscan",
    client: "CyberScan",
    title: { en: "CyberScan, a file and link scanner in plain words", ar: "سايبر سكان، فاحص للملفات والروابط بلغة واضحة" },
    summary: {
      en: "A security app that inspects files, links and text without ever running them. It checks each one against thousands of open threat rules and more than 1.5 million known-malware fingerprints, explains every finding in plain language, and repairs a clean copy when something doesn't belong. On the web, Windows and Android, in 30 languages.",
      ar: "تطبيق أمني يفحص الملفات والروابط والنصوص دون أن يشغّلها أبداً. يطابق كل ملف مع آلاف قواعد التهديد المفتوحة وأكثر من 1.5 مليون بصمة لبرمجيات خبيثة معروفة، ويشرح كل نتيجة بلغة بسيطة، ويُصلح نسخة نظيفة إذا وجد ما لا ينتمي للملف. على الويب وويندوز وأندرويد، وبثلاثين لغة.",
    },
    serviceSlugs: ["website-development", "ui-ux-design", "ai-solutions"],
    year: 2026,
    kind: "site",
    colors: { bg: "#0c0a1d", fg: "#ffffff", accent: "#9b5cff", soft: "#2a1752" },
    stage: "ink",
    live: "https://ainex-ai.xyz/",
    frameable: false,
    shots: {
      desktop: "/work/cyberscan/desktop.jpg",
      mobile: "/work/cyberscan/mobile.jpg",
      full: "/work/cyberscan/full.jpg",
      fullMobile: "/work/cyberscan/full-mobile.jpg",
    },
    logo: "/work/cyberscan/mark.png",
    highlights: [
      { en: "Static analysis, nothing is ever run", ar: "تحليل ثابت، لا يُشغَّل أي ملف" },
      { en: "1.5 million malware fingerprints", ar: "1.5 مليون بصمة لبرمجيات خبيثة" },
      { en: "Repairs a clean copy", ar: "يُصلح نسخة نظيفة من الملف" },
      { en: "Web, Windows and Android, 30 languages", ar: "ويب وويندوز وأندرويد، 30 لغة" },
    ],
  },
];

