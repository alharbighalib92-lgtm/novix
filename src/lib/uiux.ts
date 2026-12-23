import type { L, Package, Service } from "./types";

const l = (ar: string, en: string): L => ({ ar, en });
const list = (...rows: [ar: string, en: string][]) => ({ ar: rows.map((r) => r[0]), en: rows.map((r) => r[1]) });

/** The wording of the UI/UX Design page. */
export const UX_COPY: Pick<Service, "tagline" | "description" | "highlights"> = {
  tagline: l("نصمم التجربة قبل أن نبرمجها.", "We design the experience before we code it."),
  description: l(
    "في NOVIX، نحول أفكارك إلى تجارب رقمية متكاملة تجمع بين التصميم الإبداعي وسهولة الاستخدام. نصمم واجهات المواقع والتطبيقات والمتاجر الإلكترونية، مع الاهتمام بكل تفصيلة تمنح المستخدم تجربة سلسة واحترافية.\n\nلا نكتفي بالتصاميم التقليدية؛ بل نقدم تصورات لمنتجات رقمية متطورة تشمل المحافظ الإلكترونية، وتجارب ثلاثية الأبعاد، والبريد الإلكتروني التفاعلي، ولوحات التحكم، وأنظمة الدفع والخدمات الذكية.",
    "At NOVIX, we turn your ideas into complete digital experiences that are creative and easy to use. We design websites, apps and online stores, down to every detail that makes them smooth and professional.\n\nWe go past the usual screens too: digital wallets, 3D experiences, interactive email, dashboards, payment flows and smart services.",
  ),
  highlights: list(
    ["واجهات تطبيقات ومواقع ومتاجر", "Apps, websites and online stores"],
    ["محافظ ولوحات تحكم وواجهات دفع", "Wallets, dashboards and payment screens"],
    ["نماذج تفاعلية قبل البرمجة", "Interactive prototypes before any code"],
    ["أنظمة تصميم متكاملة", "Complete design systems"],
  ),
};

/** The two packages as the owner priced them. Delivery days stay as set in the dashboard. */
export const UX_PACKAGES: Record<string, Pick<Package, "name" | "price" | "revisions" | "features">> = {
  "ux-s": {
    name: l("NOVIX STARTER", "NOVIX STARTER"),
    price: 200,
    revisions: 2,
    features: list(
      ["تصميم حتى 5 شاشات", "Up to 5 screens"],
      ["واجهات UI احترافية", "Professional UI"],
      ["تجربة UX منظمة", "Well-organised UX"],
      ["اختيار الألوان والخطوط", "Colours and fonts chosen for you"],
      ["تصميم الأزرار والأيقونات", "Button and icon design"],
      ["تصميم متوافق مع هوية المشروع", "Matched to your project's identity"],
      ["جولتان من التعديلات", "Two rounds of revisions"],
      ["تسليم ملفات التصميم", "Design files handed over"],
    ),
  },
  "ux-g": {
    name: l("NOVIX PRO", "NOVIX PRO"),
    price: 450,
    revisions: 3,
    features: list(
      ["تصميم حتى 12 شاشة", "Up to 12 screens"],
      ["جميع مميزات STARTER", "Everything in STARTER"],
      ["تجربة مستخدم متكاملة", "A complete user experience"],
      ["نموذج تفاعلي Interactive Prototype", "Interactive prototype"],
      ["نظام تصميم Design System مخصص", "Your own design system"],
      ["تصميم حالات العناصر التفاعلية", "Every state of the interactive elements"],
      ["تنظيم مسارات التنقل بين الشاشات", "Clear paths between screens"],
      ["3 جولات من التعديلات", "Three rounds of revisions"],
      ["تسليم ملفات التصميم المنظمة", "Organised design files handed over"],
    ),
  },
};

/** One thing we design, with the working model that shows it when there is one. */
export interface DesignRow { name: string; text: L; demo?: string }
export const UX_SERVICES: DesignRow[] = [
  { name: "Mobile App Design", text: l("تصميم واجهات تطبيقات الجوال.", "Screens for mobile apps."), demo: "app" },
  { name: "Website UI/UX", text: l("تصميم واجهات المواقع.", "Screens for websites."), demo: "company" },
  { name: "E-commerce Design", text: l("تصميم واجهات المتاجر الإلكترونية.", "Screens for online stores."), demo: "store" },
  { name: "Digital Wallet Design", text: l("تصميم المحافظ الإلكترونية والأرصدة والمعاملات.", "Digital wallets, balances and transactions."), demo: "wallet" },
  { name: "3D Email Design", text: l("تصميم رسائل بريد إلكتروني بتجارب ثلاثية الأبعاد.", "Email messages with a 3D look.") },
  { name: "Dashboard Design", text: l("تصميم لوحات التحكم والإدارة.", "Dashboards and admin panels.") },
  { name: "Payment UI", text: l("تصميم واجهات الدفع وإتمام العمليات.", "Payment and checkout screens.") },
  { name: "AI Interface Design", text: l("تصميم واجهات الأنظمة والمساعدات الذكية.", "Screens for smart systems and assistants."), demo: "chatbot" },
  { name: "Interactive Prototypes", text: l("نماذج تفاعلية تحاكي المنتج قبل برمجته.", "Prototypes that act like the product before it's coded.") },
  { name: "Design Systems", text: l("بناء أنظمة تصميم متكاملة.", "Complete design systems."), demo: "system" },
];
