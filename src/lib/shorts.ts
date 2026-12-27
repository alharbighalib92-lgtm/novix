import type { L } from "./types";

export interface Short {
  id: string;
  title: L;
  caption: L;
  tags: string[];
  /** Where "Order this" takes the viewer. */
  href: string;
}

/** NOVIX's own vertical videos, served from /public/shorts/{id}.mp4 with a {id}.jpg poster. */
export const SHORTS: Short[] = [
  {
    id: "store-ad",
    title: { ar: "متجرك جاهز مع NOVIX", en: "Your store, ready with NOVIX" },
    caption: { ar: "ليش تتعب نفسك؟ اختر الباقة اللي تناسبك، وأرسل متطلباتك، والباقي على نوفكس.", en: "Why do it all yourself? Pick your package, send what you need, and leave the rest to NOVIX." },
    tags: ["متجر_إلكتروني", "تجارة_إلكترونية", "نوفكس"],
    href: "/services/ecommerce-development",
  },
  {
    id: "launch",
    title: { ar: "الإطلاق الرسمي", en: "The official launch" },
    caption: { ar: "انتظرتم البداية… NOVIX أصبحت هنا، وموقعنا جاهز لاستقبال طلباتكم.", en: "The wait is over. NOVIX is here and ready to take your orders." },
    tags: ["نوفكس", "إطلاق", "تصميم_مواقع"],
    href: "/checkout",
  },
  {
    id: "coding",
    title: { ar: "نبرمجه سطر بسطر", en: "Coded line by line" },
    caption: { ar: "اكتب وش تبي، واختر لونك، واطلب. ونوفكس تصممه وتبرمجه وتفحصه لين ينطلق.", en: "Type what you need, pick your color and order. NOVIX designs it, codes it and tests it until it launches." },
    tags: ["برمجة", "متجر_إلكتروني", "نوفكس"],
    href: "/services/ecommerce-development",
  },
  {
    id: "jewelry",
    title: { ar: "أنت توصف، ونحن ننفّذ", en: "You describe it, we build it" },
    caption: { ar: "اكتب فكرة موقعك، وفريق نوفكس يحوّلها لموقع يتحرّك بتصميم 3D. الموقع في المقطع نموذج من تصميمنا.", en: "Write your idea and the NOVIX team turns it into a moving 3D website. The site in the video is a sample we designed." },
    tags: ["تصميم_مواقع", "3D", "نوفكس"],
    href: "/services/website-development",
  },
  {
    id: "timetoupgrade",
    title: { ar: "حان وقت التطوير", en: "Time to upgrade" },
    caption: { ar: "من موقع قديم إلى واجهة احترافية تليق بمشروعك. خصم 30% على خدماتنا.", en: "From a dated site to a front your business deserves. 30% off our services." },
    tags: ["تطوير_مواقع", "سلة", "زد", "شوبيفاي"],
    href: "/services",
  },
  {
    id: "ourworks",
    title: { ar: "أعمالنا وإنجازاتنا", en: "Our work" },
    caption: { ar: "من وقّاد إلى سايبر سكان: رحلة كل مشروع من الفكرة حتى التسليم.", en: "From Waqqad to CyberScan: every project from idea to delivery." },
    tags: ["أعمالنا", "برمجة", "تصميم"],
    href: "/work",
  },
  {
    id: "chatstory",
    title: { ar: "قصة عميل مع NOVIX", en: "A client's story" },
    caption: { ar: "محادثة واحدة، وفكرة صارت مشروع حقيقي. هكذا نشتغل مع عملائنا.", en: "One chat, and an idea became a real product. This is how we work." },
    tags: ["قصة_نجاح", "نوفكس"],
    href: "/checkout",
  },
  {
    id: "v1-discount",
    title: { ar: "خصم 30%", en: "30% off" },
    caption: { ar: "العرض على كل الخدمات: مواقع، متاجر، هوية، وذكاء اصطناعي.", en: "On every service: websites, stores, branding and AI." },
    tags: ["عرض", "خصم"],
    href: "/pricing",
  },
  {
    id: "v2-whynovix",
    title: { ar: "ليش NOVIX؟", en: "Why NOVIX?" },
    caption: { ar: "تصميم يميّزك، تنفيذ سريع، وتتابع مشروعك لحظة بلحظة.", en: "Design that stands out, fast delivery, and live tracking of your project." },
    tags: ["نوفكس", "لماذا_نحن"],
    href: "/about",
  },
  {
    id: "v3-email",
    title: { ar: "إيميل احترافي لمشروعك", en: "A professional email" },
    caption: { ar: "نصمّم ونربط بريد مشروعك باسم نطاقك، بشكل يليق بعلامتك.", en: "We design and connect email on your own domain, on-brand." },
    tags: ["إيميل", "هوية"],
    href: "/services",
  },
  {
    id: "v4-promovideos",
    title: { ar: "فيديوهات إعلانية 3D", en: "3D promo videos" },
    caption: { ar: "فيديوهات بتصميم ثلاثي الأبعاد وصوت احترافي، جاهزة للنشر.", en: "3D promo videos with a professional voice, ready to post." },
    tags: ["فيديو", "موشن_جرافيك"],
    href: "/contact",
  },
];
