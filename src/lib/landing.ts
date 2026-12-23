import type { L, Package, Service } from "./types";
import type { DesignRow } from "./uiux";

const l = (ar: string, en: string): L => ({ ar, en });
const list = (...rows: [ar: string, en: string][]) => ({ ar: rows.map((r) => r[0]), en: rows.map((r) => r[1]) });

/** The wording of the Landing Page page. */
export const LANDING_COPY: Pick<Service, "name" | "tagline" | "description" | "highlights"> = {
  name: l("تصميم وتطوير صفحات الهبوط", "Landing Page Design & Development"),
  tagline: l("حوّل زياراتك إلى عملاء.", "Turn your visits into customers."),
  description: l(
    "في NOVIX، نصمم ونطور صفحات هبوط احترافية تساعد مشروعك على جذب العملاء وتحقيق أهدافك التسويقية. سواء كنت تطلق منتجاً جديداً، أو تقدم خدمة، أو تطلق حملة إعلانية، نبني لك صفحة مصممة لتوصيل رسالتك بوضوح وتحفيز الزوار على اتخاذ القرار.\n\nنجمع بين التصميم العصري، والبرمجة المتقدمة، وتجربة المستخدم المدروسة، لنقدم صفحات سريعة ومتجاوبة مع جميع الأجهزة، وتعكس هوية علامتك التجارية.\n\nمن صفحات التعريف بالخدمات إلى صفحات التسجيل والطلبات والعروض الترويجية، نحول فكرتك إلى تجربة رقمية تفاعلية.",
    "At NOVIX, we design and build professional landing pages that help your business win customers and reach its marketing goals. Whether you're launching a product, offering a service or running an ad campaign, we build a page that makes your message clear and moves visitors to decide.\n\nWe pair modern design with advanced code and a well-planned experience, so your page is fast, works on every device and looks like your brand.\n\nFrom service pages to sign-ups, orders and promotions, we turn your idea into an interactive experience.",
  ),
  highlights: list(
    ["صفحة مصممة لهدفك التسويقي", "A page built around your goal"],
    ["متجاوبة مع الجوال والكمبيوتر", "Works on phones and computers"],
    ["نماذج عملاء وربط بالواتساب", "Lead forms and WhatsApp"],
    ["حركات ومؤثرات تفاعلية", "Interactive motion and effects"],
  ),
};

/** The three packages as the owner priced them. SEO is in ULTIMATE only. Delivery days stay as set in the dashboard. */
export const LANDING_PACKAGES: Record<string, Pick<Package, "name" | "price" | "revisions" | "features">> = {
  "lp-s": {
    name: l("NOVIX STARTER", "NOVIX STARTER"),
    price: 99,
    revisions: 2,
    features: list(
      ["تصميم صفحة هبوط احترافية", "Professional landing page design"],
      ["تصميم متجاوب مع الجوال والكمبيوتر", "Works on phones and computers"],
      ["قسم رئيسي Hero Section", "Hero section"],
      ["قسم التعريف بالخدمة أو المنتج", "A section about your service or product"],
      ["قسم المميزات", "Features section"],
      ["أزرار التواصل وWhatsApp", "Contact and WhatsApp buttons"],
      ["نموذج تواصل أساسي", "A basic contact form"],
      ["حركات وانتقالات CSS بسيطة", "Simple CSS animations and transitions"],
      ["تحسين سرعة الصفحة", "Page speed tuning"],
      ["جولتان من التعديلات", "Two rounds of revisions"],
    ),
  },
  "lp-g": {
    name: l("NOVIX GROWTH", "NOVIX GROWTH"),
    price: 199,
    revisions: 3,
    features: list(
      ["جميع مميزات STARTER", "Everything in STARTER"],
      ["تصميم مخصص بالكامل", "Fully custom design"],
      ["أقسام إضافية حسب احتياجات المشروع", "Extra sections to fit your project"],
      ["حركات CSS متقدمة", "Advanced CSS animations"],
      ["حركات مع التمرير Scroll Animations", "Scroll animations"],
      ["عناصر واجهة تفاعلية", "Interactive UI elements"],
      ["نماذج جمع بيانات العملاء", "Lead generation forms"],
      ["ربط البريد الإلكتروني", "Email connected"],
      ["تصميم أقسام آراء العملاء", "Customer review sections"],
      ["أسئلة شائعة FAQ تفاعلية", "Interactive FAQ"],
      ["مؤثرات بصرية متقدمة", "Advanced visual effects"],
      ["تحسين تجربة المستخدم", "User experience improvements"],
      ["3 جولات من التعديلات", "Three rounds of revisions"],
    ),
  },
  "lp-x": {
    name: l("NOVIX ULTIMATE", "NOVIX ULTIMATE"),
    price: 299,
    revisions: 5,
    features: list(
      ["جميع مميزات GROWTH", "Everything in GROWTH"],
      ["تصميم Premium UI/UX", "Premium UI/UX design"],
      ["حركات 3D ديناميكية", "3D dynamic animations"],
      ["عناصر 3D متقدمة", "Advanced 3D elements"],
      ["تجارب 3D تفاعلية", "Interactive 3D experiences"],
      ["تمرير بعمق Parallax Scrolling", "Parallax scrolling"],
      ["مؤثرات تفاعلية متقدمة", "Advanced interactive effects"],
      ["رد تلقائي AI Auto-Reply حسب متطلبات المشروع", "AI auto-reply, as your project needs"],
      ["نماذج تواصل متقدمة", "Advanced contact forms"],
      ["تكاملات API حسب الحاجة", "API integrations as needed"],
      ["تحسينات SEO وتجربة المستخدم", "SEO and user experience improvements"],
      ["تصميم تجربة تسويقية متكاملة", "A complete marketing experience"],
      ["5 جولات من التعديلات", "Five rounds of revisions"],
    ),
  },
};

export const LANDING_SERVICES: DesignRow[] = [
  { name: "Custom Landing Page", text: l("تصميم صفحة هبوط مخصصة.", "A landing page made for you.") },
  { name: "Product Landing Page", text: l("صفحات تسويقية للمنتجات.", "Marketing pages for products.") },
  { name: "Service Landing Page", text: l("صفحات تعريفية بالخدمات.", "Pages that present a service."), demo: "landing-a" },
  { name: "Campaign Landing Page", text: l("صفحات الحملات الإعلانية.", "Pages for ad campaigns.") },
  { name: "Lead Generation Forms", text: l("نماذج جمع بيانات العملاء.", "Forms that collect customer details."), demo: "landing-b" },
  { name: "WhatsApp Integration", text: l("ربط مباشر بالواتساب.", "A direct link to WhatsApp.") },
  { name: "CTA Optimization", text: l("تصميم أزرار تحفيز اتخاذ الإجراء.", "Buttons that move visitors to act.") },
  { name: "Responsive Design", text: l("توافق مع الجوال والكمبيوتر.", "Works on phones and computers.") },
  { name: "SEO Optimization", text: l("تحسين محركات البحث، في باقة ULTIMATE فقط.", "Search engine optimisation, in ULTIMATE only.") },
  { name: "3D Animations", text: l("مؤثرات وحركات ثلاثية الأبعاد، في باقة ULTIMATE.", "3D effects and motion, in ULTIMATE.") },
];
