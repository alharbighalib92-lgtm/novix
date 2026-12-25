import { PAY_FREE_PACKAGE } from "./packages";
import { SALLA_PRO_PACKAGE } from "./salla";
import type { Addon, L, NeedAnswer, Order, Service } from "./types";

const l = (ar: string, en: string): L => ({ ar, en });

/** Setting up online payment on a website. The price is the owner's; it's edited with the other extras in the dashboard. */
export const PAY_ADDON: Addon = { id: "add-pay", name: l("تركيب الدفع الإلكتروني في موقعك", "Online payment setup on your site"), price: 100, days: 1 };

/** How to open an account the customer doesn't have yet. */
export interface Guide {
  title: L;
  about?: L;
  steps: L[];
  link?: { label: L; href: string };
}

export interface NeedOption {
  v: NeedAnswer;
  label: L;
  /** What happens next with this answer. */
  text: L;
  /** Asks for one line, such as the name of the gateway. Never for a key or a password. */
  ask?: { label: L; placeholder: L };
  guide?: Guide;
}

export interface Need {
  id: string;
  title: L;
  why: L;
  options: NeedOption[];
  /** The extra this need adds to the price, unless the customer answers that it's not needed. */
  addon?: string;
  /** Said in place of the extra's price where the package includes it. */
  free?: L;
}

export interface ServiceTerms {
  needs: Need[];
  terms: L[];
}

/* ---------------- how to open each account ---------------- */

/** From Tuwaiq Pay's own pages. It has no setup or monthly fee, but takes a fee from each successful payment, so that is said too. */
const TUWAIQ: Guide = {
  title: l("كيف تفتح حساب في طويق باي", "How to open a Tuwaiq Pay account"),
  about: l(
    "بدون رسوم تأسيس وبدون اشتراك شهري. طويق باي تأخذ رسوماً على العمليات الناجحة فقط، وتجدها في صفحة الأسعار عندهم.",
    "No setup fee and no monthly subscription. Tuwaiq Pay only charges for successful payments; the rates are on its pricing page.",
  ),
  steps: [
    l("ادخل موقع طويق باي أو حمّل التطبيق، وأنشئ حسابك. إذا ما عندك سجل تجاري اختر مسار الأفراد أو العمل الحر.", "Open the Tuwaiq Pay site or app and create your account. With no commercial registration, choose the individual or freelancer path."),
    l("اكتب بيانات نشاطك.", "Enter your business details."),
    l("ارفع المستندات: السجل التجاري أو وثيقة العمل الحر، والهوية، والعنوان الوطني، وخطاب الحساب البنكي.", "Upload your documents: commercial registration or freelance certificate, ID, national address and a bank letter."),
    l("انتظر المراجعة ثم وقّع العقد. يتفعّل الحساب عادةً خلال 24 ساعة من اكتمال المتطلبات.", "Wait for the review, then sign the contract. The account is usually active within 24 hours of completing the requirements."),
    l("بلّغنا في محادثة الطلب، ونوضح لك وين تلقى بيانات الربط (API) وكيف تسلّمها لنا بأمان.", "Tell us in your order chat, and we'll show you where the API details are and how to hand them over safely."),
  ],
  link: { label: l("افتح موقع طويق باي", "Open Tuwaiq Pay"), href: "https://tuwaiqpay.com.sa" },
};

const STORES: Guide = {
  title: l("كيف تفتح حسابات المطورين", "How to open the developer accounts"),
  steps: [
    l("Apple: ادخل صفحة Apple Developer Program وسجّل بحساب Apple مفعّل عليه التحقق بخطوتين. الأفراد يسجلون باسمهم النظامي، والشركات تحتاج رقم D-U-N-S.", "Apple: open the Apple Developer Program page and enrol with an Apple Account that has two-factor authentication. Individuals use their legal name; companies need a D-U-N-S Number."),
    l("Google: أنشئ حساب مطور في Google Play Console وأكمل التحقق من الهوية.", "Google: create a developer account in Google Play Console and complete the identity check."),
    l("حساب Google الشخصي الجديد يحتاج اختبار التطبيق مع 12 شخصاً لمدة 14 يوماً قبل النشر، ونرتب الاختبار معك.", "A new personal Google account needs a test with 12 people for 14 days before publishing. We'll arrange it with you."),
    l("بعد التفعيل أضفنا عضواً في الحسابين. ما نحتاج كلمة المرور أبداً.", "Once they're active, add us as a member of both. We never need your password."),
  ],
  link: { label: l("افتح صفحة تسجيل Apple", "Open Apple's enrolment page"), href: "https://developer.apple.com/programs/enroll/" },
};

const SALLA: Guide = {
  title: l("كيف تفتح متجرك في سلة", "How to open your Salla store"),
  steps: [
    l("ادخل موقع سلة واضغط إنشاء متجر، وسجّل ببياناتك ورقم جوالك.", "Open the Salla site, choose to create a store and sign up with your details and mobile number."),
    l("اختر باقتك واشترك فيها. الباقة المجانية ما تشمل بعض المزايا اللي نحتاجها، مثل إضافة موظفين والدفع الإلكتروني.", "Pick a plan and subscribe. The free one leaves out features we need, such as adding staff and online payment."),
    l("من إعدادات المتجر ثم «موظفي المتجر» اضغط إضافة موظف، وأرسل الدعوة لإيميلنا novix.ksa@gmail.com.", "In the store settings, open Store staff, add a staff member and send the invite to novix.ksa@gmail.com."),
  ],
  link: { label: l("افتح موقع سلة", "Open Salla"), href: "https://salla.com" },
};

/** With Salla Pro in the package, the customer opens a free store and we add the plan. */
const SALLA_FREE: Guide = {
  ...SALLA,
  steps: [
    SALLA.steps[0],
    l("اختر الباقة الأساسية المجانية ولا تدفع لأي باقة، اشتراك برو للشهر الأول علينا.", "Pick the free basic plan and don't pay for any other: the first month of Pro is on us."),
    l("بلّغنا في محادثة الطلب برابط متجرك، ونرتب معك تفعيل برو وإضافتنا موظفاً في المتجر.", "Send us your store's link in the order chat, and we'll arrange turning on Pro and adding us as staff."),
  ],
};

const ZID: Guide = {
  title: l("كيف تفتح متجرك في زد", "How to open your Zid store"),
  steps: [
    l("ادخل موقع زد واكتب إيميلك، ثم اضغط إنشاء متجرك.", "Open the Zid site, enter your email and choose to create your store."),
    l("أكمل بياناتك ورقم جوالك وجاوب على أسئلة المتجر.", "Fill in your details and mobile number, and answer the questions about your store."),
    l("اختر الباقة المناسبة. عدد الأشخاص اللي يقدرون يديرون المتجر يختلف حسب الباقة.", "Choose a plan. How many people can manage the store depends on it."),
    l("أضفنا لفريق العمل بصلاحية إدارة المتجر على إيميلنا novix.ksa@gmail.com.", "Add us to your team, with access to manage the store, at novix.ksa@gmail.com."),
  ],
  link: { label: l("افتح موقع زد", "Open Zid"), href: "https://zid.sa" },
};

const SHOPIFY: Guide = {
  title: l("كيف تفتح متجرك في Shopify", "How to open your Shopify store"),
  steps: [
    l("ادخل موقع Shopify وأنشئ متجرك بإيميلك.", "Open the Shopify site and create your store with your email."),
    l("اختر خطة الاشتراك عشان ينفتح المتجر للزوار وقت الإطلاق.", "Choose a plan, so the store can open to visitors at launch."),
    l("من Settings ثم Users ثم Security تلقى رمز طلب المتعاون (4 أرقام)، ونطلبه منك في محادثة الطلب عشان نرسل طلب الدخول.", "Under Settings, Users, Security you'll find the 4-digit collaborator request code. We'll ask for it in your order chat, then send an access request."),
  ],
  link: { label: l("افتح موقع Shopify", "Open Shopify"), href: "https://www.shopify.com" },
};

/* ---------------- what a service can need ---------------- */

const payment = (optional?: L, addon?: string): Need => ({
  id: "payment",
  addon,
  title: l("بوابة دفع إلكتروني", "Payment gateway"),
  why: l("عشان عملاؤك يدفعون بمدى وApple Pay والبطاقات، والمبلغ يوصل حسابك أنت.", "So your customers can pay by mada, Apple Pay and card, straight into your own account."),
  options: [
    {
      v: "have",
      label: l("عندي بوابة دفع", "I have one"),
      text: l("ممتاز. اكتب اسمها فقط، ونطلب منك بيانات الربط (API) بعد الطلب بطريقة آمنة. لا تكتب أي مفتاح هنا.", "Great. Just write its name; after the order we'll ask for the API details in a safe way. Don't write any key here."),
      ask: { label: l("اسم البوابة", "Gateway name"), placeholder: l("مثال: طويق باي، ميسر، Tap", "e.g. Tuwaiq Pay, Moyasar, Tap") },
    },
    { v: "none", label: l("ما عندي", "I don't have one"), text: l("ولا يهمك، تقدر تكمل طلبك الآن وتفتح الحساب بعدين. الخطوات تلقاها أيضاً في صفحة طلبك.", "No problem: finish your order now and open the account later. The steps will also be on your order page."), guide: TUWAIQ },
    ...(optional ? [{ v: "skip" as const, label: l("ما أحتاج دفع", "Not needed"), text: optional }] : []),
  ],
});

const DOMAIN: Need = {
  id: "domain",
  title: l("اسم الموقع (الدومين)", "Domain name"),
  why: l("العنوان اللي يكتبه الناس عشان يدخلون موقعك.", "The address people type to reach your site."),
  options: [
    {
      v: "have",
      label: l("عندي دومين", "I have one"),
      text: l("اكتبه لنا، ونوضح لك بعدين كيف تربطه بالموقع بدون ما ترسل كلمة المرور.", "Write it here. Later we'll show you how to point it to the site without sharing a password."),
      ask: { label: l("الدومين", "Domain"), placeholder: l("example.com", "example.com") },
    },
    { v: "none", label: l("ما عندي", "I don't have one"), text: l("نساعدك تختار الاسم وتشتريه باسمك أنت، وتكلفته على مزود الدومين وليست ضمن سعر الباقة.", "We'll help you choose a name and buy it in your own name. The provider's cost isn't part of the package price.") },
  ],
};

const content = (title: L, why: L, have: L, none: L): Need => ({
  id: "content",
  title,
  why,
  options: [
    { v: "have", label: l("جاهز", "Ready"), text: have },
    { v: "none", label: l("مو جاهز", "Not yet"), text: none },
  ],
});

const LOGO: Need = {
  id: "logo",
  title: l("الشعار والهوية", "Logo and identity"),
  why: l("عشان يطلع العمل بألوانك وخطوطك.", "So the work uses your colours and fonts."),
  options: [
    { v: "have", label: l("عندي شعار", "I have a logo"), text: l("أرسله في محادثة الطلب، والأفضل ملف مفتوح (AI أو SVG أو PDF).", "Send it in your order chat, ideally as an open file (AI, SVG or PDF).") },
    { v: "none", label: l("ما عندي", "I don't have one"), text: l("نشتغل باسم مشروعك وألوان نتفق عليها. وتصميم الشعار خدمة مستقلة من «الهوية البصرية».", "We'll work with your project's name and colours we agree on. Logo design is a separate service, under Brand identity.") },
  ],
};

const SITE_ACCESS: Need = {
  id: "access",
  title: l("الدخول لموقعك الحالي", "Access to your current site"),
  why: l("نحتاج صلاحية على لوحة التحكم أو الاستضافة عشان نقدر نشتغل.", "We need access to its dashboard or hosting to do the work."),
  options: [
    {
      v: "have",
      label: l("عندي الدخول", "I have access"),
      text: l("اكتب رابط الموقع فقط. بعد الطلب تضيفنا بصلاحية مؤقتة، ولا تكتب كلمة المرور هنا.", "Just write the site's link. After the order you'll add us with temporary access; don't write a password here."),
      ask: { label: l("رابط الموقع", "Site link"), placeholder: l("example.com", "example.com") },
    },
    {
      v: "none",
      label: l("ما أعرف / ما عندي", "I don't know"),
      text: l("نساعدك تعرف من يملك الدخول وكيف تطلبه منه. ما نقدر نبدأ التنفيذ قبل ما نستلم الصلاحية.", "We'll help you find who has it and how to ask for it. We can't start before we get access."),
      ask: { label: l("رابط الموقع", "Site link"), placeholder: l("example.com", "example.com") },
    },
  ],
};

const platform = (name: L, guide: Guide): Need => ({
  id: "platform",
  title: l(`حساب متجر في ${name.ar}`, `A ${name.en} store account`),
  why: l("المتجر يكون باسمك وملكك، ونشتغل عليه بصلاحية تعطينا إياها.", "The store is yours and in your name. We work on it with access you give us."),
  options: [
    {
      v: "have",
      label: l("عندي متجر", "I have one"),
      text: l("اكتب رابط المتجر، وبعد الطلب تضيفنا موظفاً بصلاحية. ما نحتاج كلمة المرور.", "Write the store's link; after the order you'll add us as staff. We don't need your password."),
      ask: { label: l("رابط المتجر", "Store link"), placeholder: l("رابط متجرك", "Your store's link") },
    },
    { v: "none", label: l("ما عندي", "I don't have one"), text: l("كمّل طلبك الآن وافتح الحساب بعدين. الخطوات تلقاها أيضاً في صفحة طلبك.", "Finish your order now and open the account later. The steps will also be on your order page."), guide },
  ],
});

const PRODUCTS = content(
  l("بيانات المنتجات", "Product details"),
  l("صور المنتجات وأسماؤها وأسعارها والكميات.", "Product photos, names, prices and stock."),
  l("أرسلها بعد الطلب في ملف Excel أو Drive، والصور بجودة واضحة.", "Send them after the order as an Excel file or a Drive folder, with clear photos."),
  l("نرسل لك نموذجاً جاهزاً تعبّيه. نقدر نبدأ بالتصميم، ونضيف المنتجات أول ما توصلنا.", "We'll send you a ready form to fill in. We can start on the design and add products once they arrive."),
);

const DOCS: Need = {
  id: "docs",
  title: l("سجل تجاري أو وثيقة عمل حر", "Commercial registration or freelance certificate"),
  why: l("بوابات الدفع في السعودية تطلب واحداً منها عشان تفعّل حسابك.", "Payment gateways in Saudi Arabia ask for one of these to activate your account."),
  options: [
    { v: "have", label: l("موجود", "I have one"), text: l("ممتاز. ترفعه أنت في حسابك مباشرة، وما نحتاج نسخة منه.", "Great. You upload it to your own account; we don't need a copy.") },
    { v: "none", label: l("ما عندي", "I don't have one"), text: l("تقدر تطلع وثيقة عمل حر من منصة العمل الحر إذا كان نشاطك ضمن المهن المتاحة. نجهز المتجر، ويتفعّل الدفع بعد ما تجهز الوثيقة.", "You can get a freelance certificate from the Freelance platform if your activity is on its list. We'll prepare the store, and payments go live once you have it.") },
  ],
};

/* ---------------- the conditions of each service ---------------- */

const OWN = l("كل الحسابات والاشتراكات الخارجية تكون باسمك وعلى حسابك.", "All outside accounts and subscriptions are in your name and at your cost.");
const START = l("مدة التنفيذ تبدأ بعد تأكيد الدفع واستلامنا للمحتوى والصلاحيات.", "Delivery time starts once payment is confirmed and we have the content and access.");
const RIGHTS = l("المحتوى والصور اللي ترسلها تملك حق استخدامها.", "You have the right to use the content and images you send.");
const EXTRA = l("أي شي خارج الباقة نتفق على سعره معك قبل ما نبدأ فيه.", "Anything outside the package is priced with you before we start on it.");

const store = (name: L, guide: Guide): ServiceTerms => ({
  needs: [platform(name, guide), PRODUCTS, DOCS],
  terms: [l(`اشتراك ${name.ar} ورسوم تطبيقاتها عليك، وليست ضمن سعر الباقة.`, `The ${name.en} plan and app fees are yours and aren't part of the package price.`), START, RIGHTS, EXTRA],
});

const sallaTerms = store(l("سلة", "Salla"), SALLA);
const [, ...SALLA_REST] = sallaTerms.needs;

/** The first two Salla packages: the customer has to have a plan of their own. */
const SALLA_OWN: ServiceTerms = {
  needs: [
    {
      id: "platform",
      title: l("اشتراك في سلة", "A Salla plan"),
      why: l("هذي الباقة تحتاج يكون عندك اشتراك في سلة باسمك، ونشتغل على متجرك بصلاحية تعطينا إياها.", "This package needs a Salla plan in your own name. We work on your store with access you give us."),
      options: [
        {
          v: "have",
          label: l("عندي اشتراك", "I have a plan"),
          text: l("اكتب رابط متجرك، وبعد الطلب تضيفنا موظفاً بصلاحية. ما نحتاج كلمة المرور.", "Write your store's link; after the order you'll add us as staff. We don't need your password."),
          ask: { label: l("رابط المتجر", "Store link"), placeholder: l("رابط متجرك", "Your store's link") },
        },
        {
          v: "none",
          label: l("ما عندي", "I don't have one"),
          text: l("لازم تشترك قبل ما نبدأ التنفيذ، وتلقى الخطوات أيضاً في صفحة طلبك. أو اختر باقة «الاحتراف»، ويجي معها اشتراك سلة برو لمدة شهر.", "You'll need to subscribe before we start; the steps will also be on your order page. Or choose the Pro package, which comes with one month of Salla Pro."),
          guide: SALLA,
        },
      ],
    },
    ...SALLA_REST,
  ],
  terms: [l("اشتراك سلة ورسوم تطبيقاتها عليك، وليست ضمن سعر الباقة.", "The Salla plan and app fees are yours and aren't part of the package price."), START, RIGHTS, EXTRA],
};

/** The top Salla package, with Salla Pro for one month. */
const SALLA_PRO: ServiceTerms = {
  needs: sallaTerms.needs.map((n) => (n.id === "platform" ? { ...n, options: n.options.map((o) => (o.guide ? { ...o, guide: SALLA_FREE } : o)) } : n)),
  terms: [
    l("السعر يشمل اشتراك سلة برو لمدة شهر واحد فقط. بعد الشهر، التجديد عليك وعلى حسابك في سلة.", "The price includes Salla Pro for one month only. After that, renewing it is up to you, from your own Salla account."),
    l("رسوم تطبيقات سلة المدفوعة عليك، وليست ضمن سعر الباقة.", "Fees for paid Salla apps are yours and aren't part of the package price."),
    START,
    RIGHTS,
    EXTRA,
  ],
};

const SITE_CONTENT = content(
  l("محتوى الموقع", "Site content"),
  l("النصوص والصور وبيانات التواصل اللي تظهر في الموقع.", "The text, images and contact details shown on the site."),
  l("أرسله بعد الطلب في المحادثة أو برابط Drive.", "Send it after the order in the chat or as a Drive link."),
  l("نرسل لك قائمة قصيرة باللي نحتاجه بالضبط، وتجهزه على راحتك.", "We'll send you a short list of exactly what we need."),
);

const BY_SLUG: Record<string, ServiceTerms> = {
  "website-development": {
    needs: [payment(l("تمام، نبني موقعك بدون دفع إلكتروني. وتقدر تضيفه بعدين.", "Fine, we'll build your site without online payment. You can add it later."), PAY_ADDON.id), DOMAIN, SITE_CONTENT],
    terms: [l("تركيب الدفع الإلكتروني إضافة على سعر الباقة، وتنحسب فقط إذا طلبتها.", "Setting up online payment is an extra on top of the package price, charged only if you ask for it."), OWN, START, RIGHTS],
  },
  "ecommerce-development": {
    needs: [payment(), DOMAIN, PRODUCTS],
    terms: [l("تفعيل الدفع يعتمد على موافقة بوابة الدفع على حسابك ومستنداتك.", "Taking payments depends on the gateway approving your account and documents."), OWN, START, RIGHTS],
  },
  "mobile-app-development": {
    needs: [
      {
        id: "stores",
        title: l("حسابات المطورين Apple وGoogle", "Apple and Google developer accounts"),
        why: l("التطبيق ينشر من حسابك أنت، ويظهر باسمك في المتاجر.", "The app is published from your own account and shows your name in the stores."),
        options: [
          { v: "have", label: l("عندي الحسابات", "I have them"), text: l("ممتاز. وقت النشر تضيفنا عضواً بصلاحية، وما نحتاج كلمة المرور.", "Great. When it's time to publish you'll add us as a member; we don't need your password.") },
          { v: "none", label: l("ما عندي", "I don't have them"), text: l("نقدر نبدأ التصميم والبرمجة الآن، وتجهزها قبل النشر.", "We can start designing and coding now; have them ready before publishing."), guide: STORES },
        ],
      },
      payment(l("تمام، نبني التطبيق بدون دفع إلكتروني.", "Fine, we'll build the app without online payment.")),
      LOGO,
    ],
    terms: [l("قبول التطبيق في المتاجر قرار Apple وGoogle، ونعدّل أي ملاحظة تخص عملنا.", "Accepting the app is up to Apple and Google; we fix any note about our work."), OWN, START, RIGHTS],
  },
  "ai-solutions": {
    needs: [
      {
        id: "ai",
        title: l("حساب عند مزود الذكاء الاصطناعي", "An account with an AI provider"),
        why: l("الحل يشتغل على نموذج ذكاء اصطناعي، والاستهلاك يُحسب على حسابك مباشرة.", "The solution runs on an AI model, and usage is billed to your own account."),
        options: [
          { v: "have", label: l("عندي حساب", "I have one"), text: l("اكتب اسم المزود فقط. المفتاح (API) نطلبه بعد الطلب بطريقة آمنة، ولا تكتبه هنا.", "Just write the provider's name. We'll ask for the API key safely after the order; don't write it here."), ask: { label: l("اسم المزود", "Provider name"), placeholder: l("اكتب اسم المزود", "Write the provider's name") } },
          { v: "none", label: l("ما عندي", "I don't have one"), text: l("نرشّح لك المزود المناسب بعد ما نراجع فكرتك، ونمشي معك خطوة بخطوة لفتح الحساب باسمك.", "Once we've reviewed your idea we'll suggest a provider and walk you through opening the account in your name.") },
        ],
      },
      content(
        l("معلومات نشاطك", "Your business information"),
        l("الأسئلة الشائعة والخدمات والملفات اللي يتعلم منها الحل.", "The FAQs, services and files the solution will learn from."),
        l("أرسلها في محادثة الطلب. احذف أي بيانات شخصية للعملاء قبل الإرسال.", "Send them in your order chat. Remove any customers' personal data first."),
        l("نرسل لك أسئلة بسيطة تجاوب عليها، ومنها نجهز المعلومات.", "We'll send you a few simple questions and prepare the information from your answers."),
      ),
    ],
    terms: [l("تكاليف API والاشتراكات الخارجية ما تدخل في سعر الخدمة.", "API costs and outside subscriptions aren't part of the service price."), l("ردود الذكاء الاصطناعي ممكن تخطئ، فراجع القرارات المهمة.", "AI answers can be wrong, so check important decisions."), START, RIGHTS],
  },
  "ai-automation": {
    needs: [
      {
        id: "tools",
        title: l("الأدوات اللي تبي تربطها", "The tools to connect"),
        why: l("مثل الإيميل، الجداول، واتساب، أو برنامج المبيعات عندك.", "Such as email, spreadsheets, WhatsApp or your sales software."),
        options: [
          { v: "have", label: l("أعرفها", "I know them"), text: l("اكتبها لنا، وبعد الطلب تعطينا صلاحية على كل أداة. لا تكتب كلمات مرور هنا.", "List them; after the order you'll give us access to each. Don't write passwords here."), ask: { label: l("الأدوات", "Tools"), placeholder: l("مثال: Gmail، Google Sheets", "e.g. Gmail, Google Sheets") } },
          { v: "none", label: l("محتاج مساعدة", "I need help"), text: l("اشرح لنا المهمة اللي تتكرر عليك، ونقترح لك الأدوات المناسبة.", "Tell us which task keeps repeating and we'll suggest the right tools.") },
        ],
      },
    ],
    terms: [OWN, l("إذا غيّرت أداة خارجية نظامها بعد التسليم، تعديل الربط يكون بطلب جديد.", "If an outside tool changes after delivery, updating the connection is a new request."), START],
  },
  "ui-ux-design": {
    needs: [
      LOGO,
      content(
        l("قائمة الشاشات", "The list of screens"),
        l("وش الشاشات أو الصفحات اللي تبي نصممها.", "Which screens or pages you want designed."),
        l("اكتبها في محادثة الطلب، مع أمثلة تعجبك إذا عندك.", "Write them in your order chat, with examples you like if you have any."),
        l("نرتبها معك في أول خطوة قبل ما نبدأ التصميم.", "We'll plan them with you before we start designing."),
      ),
    ],
    terms: [l("السعر للتصميم فقط، والبرمجة خدمة مستقلة.", "The price is for design only; coding is a separate service."), START, RIGHTS, EXTRA],
  },
  "brand-identity": {
    needs: [
      {
        id: "name",
        title: l("اسم العلامة", "Brand name"),
        why: l("الشعار يُبنى على الاسم، فلازم يكون نهائياً قبل التصميم.", "The logo is built on the name, so it has to be final before we design."),
        options: [
          { v: "have", label: l("الاسم جاهز", "It's final"), text: l("اكتبه بالضبط مثل ما تبيه يظهر، بالعربي والإنجليزي.", "Write it exactly as it should appear, in Arabic and English."), ask: { label: l("اسم العلامة", "Brand name"), placeholder: l("بالعربي والإنجليزي", "In Arabic and English") } },
          { v: "none", label: l("لسه محتار", "Not decided"), text: l("اختر الاسم أول وبلّغنا في المحادثة. ما نبدأ التصميم قبل اعتماده.", "Choose it first and tell us in the chat. We don't start designing before it's final.") },
        ],
      },
      content(
        l("الستايل اللي يعجبك", "The style you like"),
        l("شعارات أو ألوان تحبها، أو أشياء ما تبيها.", "Logos or colours you like, or things you don't want."),
        l("أرسل الأمثلة في محادثة الطلب.", "Send the examples in your order chat."),
        l("نسألك كم سؤال بسيط ونقترح لك الاتجاه.", "We'll ask a few simple questions and suggest a direction."),
      ),
    ],
    terms: [l("مقطع الموشن جرافيك المجاني مع باقة PREMIUM فقط، واحد لكل عميل ومرة واحدة فقط، ولا يُستبدل بمبلغ نقدي.", "The free motion graphics clip comes with PREMIUM only: one per customer, once only, and can't be exchanged for money."), l("تأكد أن الاسم غير مسجل لغيرك. تسجيل العلامة التجارية ما يدخل في الخدمة.", "Make sure nobody else has registered the name. Trademark registration isn't part of the service."), START, l("تغيير الاسم بعد بدء التصميم يُحسب عملاً إضافياً.", "Changing the name after design starts counts as extra work.")],
  },
  "motion-graphics": {
    needs: [
      LOGO,
      content(
        l("فكرة المقطع", "The idea of the video"),
        l("وش الرسالة، ولمين، ووين بتنشره.", "The message, who it's for and where you'll post it."),
        l("أرسل النص أو الفكرة ومقاطع تعجبك في محادثة الطلب.", "Send the script or idea and videos you like in your order chat."),
        l("نسألك كم سؤال ونبني الفكرة معك قبل التنفيذ.", "We'll ask a few questions and shape the idea with you first."),
      ),
    ],
    terms: [l("بعد اعتماد الفكرة والنص، تغييرهما يُحسب عملاً إضافياً.", "Once the idea and script are approved, changing them counts as extra work."), START, RIGHTS],
  },
  "landing-pages": {
    needs: [DOMAIN, content(
      l("محتوى الصفحة", "Page content"),
      l("العرض أو المنتج، والنصوص والصور، ورقم التواصل.", "The offer or product, the text and images, and a contact number."),
      l("أرسله بعد الطلب في المحادثة أو برابط Drive.", "Send it after the order in the chat or as a Drive link."),
      l("نرسل لك قائمة قصيرة باللي نحتاجه بالضبط، وتجهزه على راحتك.", "We'll send you a short list of exactly what we need."),
    ), LOGO],
    terms: [l("الخدمة صفحة هبوط واحدة وليست متجراً متكاملاً.", "The service is one landing page, not a full store."), OWN, START, RIGHTS],
  },
  "website-fixing": {
    needs: [SITE_ACCESS, {
      id: "backup",
      title: l("نسخة احتياطية من الموقع", "A backup of the site"),
      why: l("عشان نرجع للوضع السابق لو احتجنا.", "So we can go back to how it was if needed."),
      options: [
        { v: "have", label: l("عندي نسخة", "I have one"), text: l("ممتاز، احتفظ فيها عندك.", "Great, keep it with you.") },
        { v: "none", label: l("ما عندي", "I don't have one"), text: l("نأخذ نسخة قبل أي تعديل إذا كانت الاستضافة تسمح.", "We'll take one before any change if the hosting allows it.") },
      ],
    }],
    terms: [l("نفحص الموقع أولاً ونحدد العمل معك قبل التنفيذ.", "We check the site first and agree on the work with you."), l("السعر يشمل الأعمال الموضحة في الباقة.", "The price covers the work listed in the package."), START],
  },
  "website-maintenance": {
    needs: [SITE_ACCESS],
    terms: [l("الاشتراك شهري، ويشمل الأعمال الموضحة في الباقة.", "It's a monthly plan and covers the work listed in the package."), OWN, l("لا تعدّل على ملفات الموقع أثناء شغلنا بدون ما تبلغنا.", "Don't change the site's files while we work without telling us.")],
  },
  "salla-store": SALLA_OWN,
  "zid-store": store(l("زد", "Zid"), ZID),
  "shopify-store": store(l("Shopify", "Shopify"), SHOPIFY),
};

/** The extras that the answers add to the price. */
export const needAddons = (terms: ServiceTerms, answer: (id: string) => NeedAnswer | undefined): string[] =>
  terms.needs.flatMap((n) => {
    const v = answer(n.id);
    return n.addon && v && v !== "skip" ? [n.addon] : [];
  });

/** For a service the owner adds later from the dashboard. */
const ANY: ServiceTerms = { needs: [LOGO, SITE_CONTENT], terms: [OWN, START, RIGHTS, EXTRA] };

const WEB = BY_SLUG["website-development"];
/** The top website package, with online payment set up for free. */
const WEB_TOP: ServiceTerms = {
  needs: WEB.needs.map((n) => (n.id === "payment" ? { ...n, addon: undefined, free: l("تركيب الدفع مجاناً مع باقتك.", "Payment setup is free with your package.") } : n)),
  terms: [l("تركيب الدفع الإلكتروني ضمن سعر باقتك.", "Setting up online payment is included in your package."), ...WEB.terms.slice(1)],
};

export const termsFor = (service?: Pick<Service, "slug">, packageId?: string): ServiceTerms =>
  service?.slug === "salla-store" && packageId === SALLA_PRO_PACKAGE ? SALLA_PRO : service?.slug === "website-development" && packageId === PAY_FREE_PACKAGE ? WEB_TOP : (service && BY_SLUG[service.slug]) || ANY;

export interface NeedRow {
  need: Need;
  option: NeedOption;
  note?: string;
}

/** What a customer answered, in words. Answers to a question that no longer exists are left out. */
export function needRows(service: Pick<Service, "slug"> | undefined, order: Pick<Order, "needs" | "packageId">): NeedRow[] {
  const all = termsFor(service, order.packageId).needs;
  return (order.needs ?? []).flatMap((a) => {
    const need = all.find((n) => n.id === a.id);
    const option = need?.options.find((o) => o.v === a.v);
    return need && option ? [{ need, option, note: a.note }] : [];
  });
}
