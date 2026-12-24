import type { L } from "./types";

export interface Demo {
  id: string;
  name: L;
  text: L;
  /** Opens on the phone screen even on a computer. */
  phone?: boolean;
}

/** Every interactive model, without its code: the pages that only list them stay light. */
export const DEMOS: Demo[] = [
  { id: "company", name: { ar: "موقع نوفكس", en: "NOVIX website" }, text: { ar: "تنقّل بين الصفحات، أرسل رسالة، وجرّب صفحة 404.", en: "Move between pages, send a message and find the 404 page." } },
  { id: "booking", name: { ar: "حجز موعد مع نوفكس", en: "Booking with NOVIX" }, text: { ar: "اختر الموضوع والوقت، وأكّد الموعد أو ألغه.", en: "Pick a topic and a time, then confirm the meeting or cancel it." } },
  { id: "shorts", name: { ar: "Dynamic Shorts", en: "Dynamic Shorts" }, text: { ar: "اربط مقطعك من TikTok أو YouTube برابط، وأدر المقاطع من لوحة التحكم.", en: "Link your own TikTok or YouTube video, then manage them all from a dashboard." } },
  { id: "assistant", name: { ar: "مساعد نوفكس الذكي", en: "NOVIX AI assistant" }, text: { ar: "اسأله عن خدماتنا وأسعارنا ومدة التسليم.", en: "Ask it about our services, prices and delivery times." }, phone: true },
  { id: "store", name: { ar: "متجر نوفكس", en: "NOVIX store" }, text: { ar: "تصفّح، أضف للسلة، جرّب كود خصم، وأكمل الطلب.", en: "Browse, fill a cart, try a discount code and finish an order." } },
  { id: "wallet", name: { ar: "محفظة نوفكس وبطاقتها", en: "NOVIX wallet and card" }, text: { ar: "اكتب اسمك على البطاقة، اشحن الرصيد، واشترِ منه.", en: "Put your name on the card, top it up and spend from it." } },
  { id: "docs", name: { ar: "بحث ذكي داخل الملفات", en: "Smart search inside files" }, text: { ar: "ارفع ملفك أو جرّب سياسات نوفكس، واسأل، ويطلع الجواب مع مصدره.", en: "Upload your file or use the NOVIX policies, ask, and get the answer with its source." } },
  { id: "chatbot", name: { ar: "روبوت خدمة عملاء نوفكس", en: "NOVIX customer service bot" }, text: { ar: "اختر اسمه وأسلوبه، وكلّمه كأنك عميل. يتذكر اسمك ورقم طلبك.", en: "Pick its name and tone, then talk to it as a customer. It remembers your name and order." } },
  { id: "extract", name: { ar: "استخراج المعلومات من مستند", en: "Pull details from a document" }, text: { ar: "ارفع فاتورة أو عقداً، وتطلع المبالغ والتواريخ والأرقام في جدول.", en: "Upload an invoice or contract and get its amounts, dates and numbers in a table." } },
  { id: "agent", name: { ar: "وكيل ينفذ المهام AI Agent", en: "AI agent that gets things done" }, text: { ar: "أعطه مهمة، وشوفه يخطط وينفذ خطوة خطوة، ويستأذنك قبل ما يرسل.", en: "Give it a task and watch it plan, work through the steps and ask you before it sends anything." } },
  { id: "flow-order", name: { ar: "طلب جديد من متجر نوفكس", en: "A new NOVIX store order" }, text: { ar: "من وصول الطلب إلى الفاتورة ورسالة العميل.", en: "From the order to its invoice and a message to the customer." } },
  { id: "flow-lead", name: { ar: "عميل مهتم من موقع نوفكس", en: "A new NOVIX enquiry" }, text: { ar: "اكتب رسالة العميل، وشوف كيف تتصنّف ويوصله الرد.", en: "Write the customer's message and watch it get sorted and answered." } },
  { id: "flow-bill", name: { ar: "فاتورة مورد لنوفكس", en: "A bill to NOVIX" }, text: { ar: "مسار يتوقف وينتظر موافقتك.", en: "A flow that stops and waits for your approval." } },
  { id: "app", name: { ar: "تطبيق نوفكس", en: "NOVIX app" }, text: { ar: "تطبيق ميزانية مشروعك، تضغط على كل شي فيه.", en: "A project budget app where everything can be pressed." }, phone: true },
  { id: "system", name: { ar: "نظام تصميم نوفكس", en: "NOVIX design system" }, text: { ar: "غيّر اللون والحواف والخط، وتتغير كل العناصر معاً.", en: "Change the colour, corners and text, and everything follows." } },
  { id: "brand-coffee", name: { ar: "هوية نوفكس الأساسية", en: "NOVIX main identity" }, text: { ar: "اكتب اسم مشروعك وشوفه على اللوحة والكيس والبطاقات.", en: "Type your own name and see it on the sign, bag and cards." } },
  { id: "brand-scent", name: { ar: "هوية نوفكس الفاتحة", en: "NOVIX light identity" }, text: { ar: "بدّل الرمز والألوان على كل التطبيقات.", en: "Swap the mark and colours on every item." } },
  { id: "brand-tech", name: { ar: "هوية نوفكس البنفسجية", en: "NOVIX violet identity" }, text: { ar: "شكل جريء للتطبيقات والإعلانات.", en: "A bold look for apps and ads." } },
  { id: "brand-motion", name: { ar: "موشن 3D للهوية", en: "3D identity motion" }, text: { ar: "اكتب اسم مشروعك وشوف هويتك تتحرك بمقطع ثلاثي الأبعاد.", en: "Type your name and watch your identity move in a 3D clip." } },
  { id: "motion-ad", name: { ar: "استوديو موشن نوفكس", en: "NOVIX motion studio" }, text: { ar: "اكتب جملك وشوفها تتحرك في إعلان، وقارن الأساسية بالاحترافية.", en: "Write your lines, watch them move in an ad, and compare Basic with Professional." } },
  { id: "landing-a", name: { ar: "صفحة إطلاق من نوفكس", en: "NOVIX launch page" }, text: { ar: "عدّاد ونموذج حجز وتتبع يسجّل كل ضغطة.", en: "A countdown, a form and tracking that records each press." } },
  { id: "landing-b", name: { ar: "صفحة نوفكس بنموذج مباشر", en: "NOVIX page that opens with the form" }, text: { ar: "نفس الخدمة بترتيب ثانٍ، عشان تختبر أيهم يبيع أكثر.", en: "The same service in another order, to test which one sells more." } },
  { id: "fix", name: { ar: "أصلح موقع نوفكس بنفسك", en: "Fix the NOVIX site yourself" }, text: { ar: "صفحة فيها أعطال حقيقية: افحصها، أصلحها، بعدها طوّرها.", en: "A page with real faults: check it, repair it, then add to it." } },
  { id: "care", name: { ar: "لوحة العناية بموقع نوفكس", en: "NOVIX site care dashboard" }, text: { ar: "افحص، حدّث، سرّع، وعطّل الموقع ثم استعده.", en: "Scan it, update it, speed it up, then break it and restore it." } },
];

const BY_SERVICE: Record<string, string[]> = {
  "website-development": ["company", "booking", "shorts", "assistant"],
  "ecommerce-development": ["store", "wallet", "shorts"],
  "salla-store": ["store"],
  "zid-store": ["store"],
  "shopify-store": ["store"],
  "ai-solutions": ["assistant", "chatbot", "extract", "docs", "agent"],
  "ai-automation": ["flow-order", "flow-lead", "flow-bill"],
  "ui-ux-design": ["app", "wallet", "store", "company", "chatbot", "system"],
  "brand-identity": ["brand-coffee", "brand-scent", "brand-tech", "brand-motion"],
  "motion-graphics": ["motion-ad"],
  "mobile-app-development": ["app", "wallet"],
  "landing-pages": ["landing-a", "landing-b"],
  "website-fixing": ["fix"],
  "website-maintenance": ["care"],
};

export const demosFor = (slug: string) => (BY_SERVICE[slug] ?? []).map((id) => DEMOS.find((d) => d.id === id)!);
