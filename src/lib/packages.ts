import type { Addon, L, Package } from "./types";

type Copy = Pick<Package, "name" | "about" | "features">;
const copy = (name: string, about: L, rows: [en: string, ar: string][]): Copy => ({
  name: { en: `NOVIX ${name}`, ar: `NOVIX ${name}` },
  about,
  features: { en: rows.map((r) => r[0]), ar: rows.map((r) => r[1]) },
});

/** Online payment is an extra on the website packages, and free with the top one. */
export const PAY_FREE_PACKAGE = "web-x";
export const PAY_FREE: L = { en: "Online payment setup, free", ar: "تركيب الدفع الإلكتروني مجاناً" };

/** The owner's price list for the two services whose wording was already in place. */
const tier = (name: string, price: number): Pick<Package, "name" | "price"> => ({ name: { en: `NOVIX ${name}`, ar: `NOVIX ${name}` }, price });
export const PRICE_LIST: Record<"svc-web" | "svc-shop", Record<string, Pick<Package, "name" | "price">>> = {
  "svc-web": { "web-s": tier("STARTER", 99), "web-g": tier("GROWTH", 199), "web-x": tier("ULTIMATE", 299) },
  "svc-shop": { "shop-s": tier("STARTER", 149), "shop-g": tier("GROWTH", 249), "shop-x": tier("ULTIMATE", 399) },
};

/** What the website packages say. Prices, delivery days and revisions are the owner's, set in the dashboard. */
export const WEB_PACKAGES: Record<"web-s" | "web-g" | "web-x", Copy> = {
  "web-s": copy(
    "STARTER",
    {
      en: "A professional website with a modern design and responsive code: it looks sharp, is easy to use and runs fast.",
      ar: "باقة احترافية لإنشاء موقع إلكتروني بتصميم عصري وبرمجة متجاوبة، تجمع بين المظهر الأنيق وسهولة الاستخدام والأداء الممتاز.",
    },
    [
      ["Distinctive, professional interface design", "تصميم واجهة احترافية ومميزة"],
      ["Built with HTML, CSS and JavaScript", "برمجة HTML / CSS / JavaScript"],
      ["Responsive on every screen", "تصميم متجاوب مع جميع الشاشات"],
      ["Your colours, fonts and identity", "تخصيص الألوان والخطوط والهوية البصرية"],
      ["CSS animations", "حركات CSS Animations"],
      ["Interactive hover effects", "تأثيرات Hover تفاعلية"],
      ["Smooth scrolling", "تمرير سلس Smooth Scrolling"],
      ["Smooth page transitions", "انتقالات سلسة بين الصفحات"],
      ["Professional hero section", "تصميم Hero Section احترافي"],
      ["Intro and service sections", "أقسام تعريفية وخدمية"],
      ["About us section", "قسم من نحن"],
      ["Our services section", "قسم خدماتنا"],
      ["Contact us section", "قسم تواصل معنا"],
      ["Contact form that sends messages", "نموذج تواصل وإرسال رسائل"],
      ["WhatsApp link", "ربط WhatsApp"],
      ["Social media links", "ربط وسائل التواصل الاجتماعي"],
      ["Professional icons", "أيقونات احترافية"],
      ["Basic SEO", "تحسين SEO الأساسي"],
      ["Faster page loading", "تحسين سرعة تحميل الموقع"],
      ["Clean, well-organised code", "تنظيم الكود وتحسين أدائه"],
      ["Professional footer", "تصميم Footer احترافي"],
      ["Custom 404 page", "صفحة 404 مخصصة"],
    ],
  ),
  "web-g": copy(
    "GROWTH",
    {
      en: "A more advanced experience that brings together custom design, dynamic interactions and tools to talk to your visitors.",
      ar: "تجربة أكثر تطوراً تجمع بين التصميم المخصص والتفاعلات الديناميكية وأدوات التواصل.",
    },
    [
      ["Everything in STARTER", "جميع مميزات STARTER"],
      ["Fully custom design", "تصميم مخصص بالكامل"],
      ["Advanced CSS animations", "حركات CSS متقدمة"],
      ["Dynamic animations", "حركات ديناميكية Dynamic Animations"],
      ["3D email design", "تصميم بريد إلكتروني 3D"],
      ["Dashboard to manage your content", "لوحة تحكم لإدارة المحتوى"],
      ["Live chat with your visitors", "نظام محادثة مباشر مع الزوار (Live Chat)"],
      ["Scroll animations", "حركات مع التمرير Scroll Animations"],
      ["Smooth transitions", "انتقالات سلسة Smooth Transitions"],
      ["Advanced visual effects", "مؤثرات بصرية متقدمة"],
      ["Custom interfaces and elements", "تخصيص الواجهات والعناصر"],
    ],
  ),
  "web-x": copy(
    "ULTIMATE",
    {
      en: "The highest level of development from NOVIX: an advanced digital experience with 3D, artificial intelligence and content you control.",
      ar: "أعلى مستويات التطوير من NOVIX، بتجربة رقمية متقدمة تجمع بين تقنيات 3D والذكاء الاصطناعي والتحكم الديناميكي بالمحتوى.",
    },
    [
      ["Everything in GROWTH", "جميع مميزات GROWTH"],
      ["Exclusive: Dynamic Shorts with TikTok and YouTube Shorts", "ميزة حصرية: Dynamic Shorts مع TikTok وYouTube Shorts"],
      [PAY_FREE.en, PAY_FREE.ar],
      ["Dynamic 3D animations", "حركات 3D ديناميكية"],
      ["Advanced 3D elements", "عناصر 3D متقدمة"],
      ["Interactive 3D experiences", "تجارب 3D تفاعلية"],
      ["AI auto-reply to visitor questions", "رد آلي ذكي على استفسارات الزوار (AI Auto-Reply)"],
      ["Advanced chat system", "نظام محادثة متقدم"],
      ["Advanced, custom dashboard", "لوحة تحكم متقدمة ومخصصة"],
      ["Advanced CSS customisation", "تخصيص CSS متقدم"],
      ["Parallax effects", "تأثيرات Parallax"],
      ["Interactive user experience", "تجربة مستخدم تفاعلية"],
    ],
  ),
};

/** Added to the top e-commerce package. */
export const STORE_WALLET = {
  en: ["Digital wallet: a balance and full history for every customer", "Dynamic wallet card in the customer's name that updates itself"],
  ar: ["المحفظة الرقمية: رصيد وسجل عمليات كامل لكل عميل", "البطاقة الرقمية الديناميكية باسم كل عميل ورصيده المحدّث تلقائياً"],
};

export const NEW_ADDONS: Addon[] = [
  { id: "add-3d-anim", name: { en: "Extra 3D animation", ar: "3D Animation إضافي" }, price: 49, days: 0 },
  { id: "add-page", name: { en: "Extra page design", ar: "تصميم صفحة إضافية" }, price: 29, days: 0 },
  { id: "add-section", name: { en: "Extra section", ar: "قسم إضافي" }, price: 19, days: 0 },
  { id: "add-css-fx", name: { en: "Dynamic CSS effects", ar: "Dynamic CSS Effects" }, price: 39, days: 0 },
  { id: "add-custom", name: { en: "Custom feature (from)", ar: "تطوير ميزة مخصصة (يبدأ من)" }, price: 49, days: 0 },
  { id: "add-3d-email", name: { en: "Extra 3D email design", ar: "تصميم 3D إضافي للبريد" }, price: 49, days: 0 },
];

type Cell = boolean | L;
const basic: L = { en: "Basic", ar: "أساسي" };
const extra: L = { en: "Extra", ar: "إضافة" };
const advanced: L = { en: "Advanced", ar: "متقدم" };

/** The side-by-side table on the website service, in the order STARTER, GROWTH, ULTIMATE. */
export const WEB_COMPARE: { ids: (keyof typeof WEB_PACKAGES)[]; rows: { name: L; cells: [Cell, Cell, Cell] }[] } = {
  ids: ["web-s", "web-g", "web-x"],
  rows: [
    { name: { en: "HTML / CSS / JS", ar: "HTML / CSS / JS" }, cells: [true, true, true] },
    { name: { en: "Responsive design", ar: "تصميم متجاوب" }, cells: [true, true, true] },
    { name: { en: "CSS animations", ar: "حركات CSS" }, cells: [basic, advanced, advanced] },
    { name: { en: "3D email", ar: "بريد إلكتروني 3D" }, cells: [false, true, true] },
    { name: { en: "Dashboard", ar: "لوحة تحكم" }, cells: [false, true, { en: "Advanced", ar: "متقدمة" }] },
    { name: { en: "Live chat", ar: "محادثة مباشرة" }, cells: [false, true, true] },
    { name: { en: "Online payment setup", ar: "تركيب الدفع الإلكتروني" }, cells: [extra, extra, { en: "Free", ar: "مجاناً" }] },
    { name: { en: "Dynamic 3D", ar: "3D ديناميكي" }, cells: [false, false, true] },
    { name: { en: "AI auto-reply", ar: "رد آلي ذكي" }, cells: [false, false, true] },
    { name: { en: "Advanced chat", ar: "محادثة متقدمة" }, cells: [false, false, true] },
    { name: { en: "Dynamic Shorts", ar: "Dynamic Shorts" }, cells: [false, false, true] },
    { name: { en: "TikTok videos", ar: "مقاطع TikTok" }, cells: [false, false, true] },
    { name: { en: "YouTube Shorts", ar: "مقاطع YouTube Shorts" }, cells: [false, false, true] },
    { name: { en: "Parallax effects", ar: "تأثيرات Parallax" }, cells: [false, false, true] },
  ],
};

/** What Dynamic Shorts does, for the block on the website service. */
export const SHORTS_FEATURE: L[] = [
  { en: "Add videos from the dashboard", ar: "إضافة مقاطع الفيديو من لوحة التحكم" },
  { en: "TikTok videos", ar: "دعم TikTok" },
  { en: "YouTube Shorts", ar: "دعم YouTube Shorts" },
  { en: "Edit and delete any video", ar: "تعديل وحذف المقاطع" },
  { en: "Choose the order they play in", ar: "التحكم بترتيب الفيديوهات" },
  { en: "Moves smoothly from one to the next", ar: "عرض ديناميكي للمقاطع" },
  { en: "Fits every device", ar: "تصميم متجاوب مع جميع الأجهزة" },
  { en: "Update videos without touching the code", ar: "تحديث الفيديوهات دون تعديل كود الموقع" },
];
