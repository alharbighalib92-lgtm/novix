import type { Metadata } from "next";
import { FREELANCE_DOC, AUTHENTICATION } from "./business";
import { dayCount } from "./format";
import type { Service } from "./types";

/** Where the site lives. Set SITE_URL when it moves to its own domain. */
export const SITE = (process.env.SITE_URL || "https://novix-sa.vercel.app").replace(/\/$/, "");

/** A page's own title, description and address for search engines. The site opens in Arabic, so Arabic comes first. */
export const page = (path: string, ar: string, en: string, description: string): Metadata => ({
  title: `${ar} | ${en}`,
  description,
  alternates: { canonical: path },
});

/** A page whose title is written the way people search. */
export const searched = (path: string, title: string, description: string): Metadata => ({ title: { absolute: title }, description, alternates: { canonical: path } });

/** Search titles and descriptions of the services. Without a title, the service's own name is used. */
export const SERVICE_SEO: Record<string, { title?: string; description: string }> = {
  "website-development": { title: "تصميم وتطوير موقع إلكتروني للشركات | NOVIX", description: "موقع سريع يناسب الجوال بثلاث باقات، من التصميم حتى الإطلاق. اعرف وش يشمل كل باقة وسعرها ومدة تسليمها." },
  "ecommerce-development": { title: "تصميم متجر إلكتروني احترافي في السعودية | NOVIX", description: "متجر إلكتروني من عرض المنتجات حتى الدفع: بوابات دفع محلية وشحن ولوحة تحكم سهلة. ثلاث باقات بأسعار ومدد تسليم واضحة." },
  "salla-store": { title: "تصميم متجر سلة من الصفر وتجهيزه للبيع | NOVIX", description: "نبني متجرك على سلة من حساب فارغ حتى أول طلب: القالب بهويتك، والمنتجات، والدفع بمدى وApple Pay، والشحن." },
  "zid-store": { title: "تصميم متجر زد من الصفر وتجهيزه للبيع | NOVIX", description: "نبني متجرك على زد بالكامل: التصميم والمنتجات والدفع والشحن وأدوات التسويق، وتستلمه جاهز وسهل الإدارة." },
  "shopify-store": { description: "نبني متجرك على شوبيفاي من حساب فارغ: قالب مصمم لعلامتك، ودعم كامل للعربية، ودفع محلي ودولي، وأسعار الشحن، وأهم التطبيقات." },
  "brand-identity": { title: "تصميم شعار وهوية بصرية لمشروعك | NOVIX", description: "شعار وألوان وخطوط وعناصر بصرية متناسقة لمشروعك. اختر من باقتين واعرف السعر ومدة التسليم قبل ما تطلب." },
  "motion-graphics": { title: "تصميم فيديو موشن جرافيكس إعلاني | NOVIX", description: "مقطع موشن جرافيكس يشرح خدمتك أو منتجك، بنصوص متحركة وموسيقى ومؤثرات، وبمقاس يناسب المنصة اللي تنشر عليها." },
  "mobile-app-development": { description: "تصميم وبرمجة تطبيق جوال من الصفر يعمل على iOS وAndroid، بواجهة عصرية، مع ربط الخدمات والتقنيات اللازمة لتشغيله." },
  "ai-solutions": { description: "مساعدات ذكية وأنظمة محادثة وتحليل بيانات ووكلاء ذكيون، نصممها حسب احتياج مشروعك. السعر النهائي حسب المشروع." },
  "ui-ux-design": { description: "نصمم واجهات المواقع والتطبيقات والمتاجر الإلكترونية ولوحات التحكم، بتجربة استخدام سهلة وتصميم يناسب مشروعك." },
  "landing-pages": { description: "نصمم ونطور صفحة هبوط سريعة لمنتجك أو خدمتك أو حملتك الإعلانية، تناسب كل الأجهزة وتعكس هوية علامتك." },
  "website-fixing": { description: "نصلح أخطاء موقعك البرمجية ومشاكل التصميم، ونضيف له خصائص جديدة، مع الحفاظ على هويته ووظائفه الأساسية." },
};

const fromPrice = (s: Service) => Math.min(...s.packages.map((k) => k.price));
const monthly = (s: Service) => s.slug === "website-maintenance";

/** Structured data, safe inside a script tag. */
export const jsonLd = (data: object) => ({ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") });

/** Who NOVIX is, for search engines and assistants: the same facts as on the contact page. */
export const BUSINESS_LD = {
  "@type": "ProfessionalService",
  "@id": `${SITE}/#business`,
  name: "NOVIX",
  alternateName: "نوفكس",
  url: SITE,
  image: `${SITE}/icon.png`,
  description: "استوديو رقمي سعودي للمواقع والمتاجر الإلكترونية والتطبيقات والهوية البصرية والموشن جرافيكس وحلول الذكاء الاصطناعي.",
  telephone: "+966535119090",
  email: "novix.ksa@gmail.com",
  address: { "@type": "PostalAddress", addressLocality: "الرياض", addressCountry: "SA" },
  areaServed: { "@type": "Country", name: "Saudi Arabia" },
  openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "00:00", closes: "23:59" },
};

/** A service with today's packages and prices. */
export const serviceLd = (s: Service) => ({
  "@type": "Service",
  name: s.name.ar,
  alternateName: s.name.en,
  url: `${SITE}/services/${s.slug}`,
  description: s.tagline.ar,
  provider: { "@id": BUSINESS_LD["@id"] },
  areaServed: BUSINESS_LD.areaServed,
  offers: s.packages.map((k) => ({
    "@type": "Offer",
    name: k.name.ar,
    url: `${SITE}/services/${s.slug}`,
    ...(s.openPrice
      ? { priceSpecification: { "@type": "PriceSpecification", minPrice: k.price, priceCurrency: "SAR" } }
      : monthly(s)
        ? { priceSpecification: { "@type": "UnitPriceSpecification", price: k.price, priceCurrency: "SAR", unitText: "MONTH" } }
        : { price: k.price, priceCurrency: "SAR" }),
  })),
});

function line(s: Service) {
  if (!s.packages.length) return `- [${s.name.ar}](${SITE}/services/${s.slug}): ${s.tagline.ar}`;
  const one = s.packages.length === 1 && !s.openPrice;
  const days = Math.min(...s.packages.map((k) => k.deliveryDays));
  const price = `${one ? "السعر" : "يبدأ من"} ${fromPrice(s).toLocaleString("en-US")} ريال`;
  const rest = s.openPrice ? "السعر النهائي حسب المشروع" : monthly(s) ? "شهرياً" : days > 0 ? `${one ? "التسليم خلال" : "أقل مدة تسليم"} ${dayCount(days, "ar")}` : "";
  return `- [${s.name.ar}](${SITE}/services/${s.slug}): ${[price, rest].filter(Boolean).join("، ")}`;
}

/** /llms.txt: a short plain introduction for AI assistants, with today's services and prices. */
export const llmsText = (services: Service[]) => `# NOVIX (نوفكس)

> استوديو رقمي سعودي يصمم ويطور المواقع والمتاجر الإلكترونية والتطبيقات والهويات البصرية والموشن جرافيكس وحلول الذكاء الاصطناعي. الموقع بالعربية والإنجليزية، والطلب والدفع والمتابعة أونلاين.
${services.length ? `\n## الخدمات (الأسعار بالريال السعودي، شاملة الضريبة)\n\n${services.map(line).join("\n")}\n` : ""}
## صفحات مهمة

- [الخدمات](${SITE}/services)
- [الأسعار](${SITE}/pricing)
- [أعمالنا](${SITE}/work)
- [كيف نبني مشروعك](${SITE}/journey)
- [الشروط](${SITE}/terms)
- [سياسة الاسترجاع](${SITE}/refund)

## التواصل

- الجوال: 053 511 9090
- الإيميل: ${BUSINESS_LD.email}
- الدوام: 24 ساعة، كل أيام الأسبوع، الرياض
- وثيقة العمل الحر: ${FREELANCE_DOC}
- توثيق التجارة الإلكترونية: ${AUTHENTICATION.number}
`;
