import type { L, Platform } from "./types";

/* The "how we build it" journeys: a short 3D film per kind of project, chapter by chapter. */

export type JourneyId = Platform | "brand" | "app" | "motion" | "store";

export const isPlatform = (id: JourneyId): id is Platform => id === "salla" || id === "zid" || id === "shopify";

export type ChapterKind = "brief" | "design" | "build" | "pay" | "test" | "launch" | "mood" | "sketch" | "mark" | "color" | "type" | "apply" | "guide"
  | "screens" | "code" | "connect" | "apptest" | "stores"
  | "spark" | "script" | "board" | "animate" | "sound" | "film"
  | "stock";

export type Chapter = { kind: ChapterKind; title: L; caption: L; tags: L[] };

export type Journey = {
  id: JourneyId;
  /** Short name for the chooser, e.g. "A store on Salla". */
  name: L;
  blurb: L;
  /** Film title card. */
  title: L;
  tagline: L;
  end: L;
  /** Service page the film ends on. */
  service: string;
  chapters: Chapter[];
};

const PLATFORM: Record<Platform, L> = {
  salla: { en: "Salla", ar: "سلة" },
  zid: { en: "Zid", ar: "زد" },
  shopify: { en: "Shopify", ar: "شوبيفاي" },
};

const BUILD: Record<Platform, { caption: L; tags: L[] }> = {
  salla: {
    caption: {
      en: "We set up the store theme on Salla, upload your products and categories, and configure the dashboard so you can run it yourself.",
      ar: "نجهّز قالب المتجر على سلة، ونرفع المنتجات والتصنيفات، ونضبط لوحة التحكم لتديرها بنفسك.",
    },
    tags: [
      { en: "Custom theme", ar: "قالب مخصص" },
      { en: "Products and categories", ar: "المنتجات والتصنيفات" },
      { en: "Salla dashboard", ar: "لوحة سلة" },
    ],
  },
  zid: {
    caption: {
      en: "We set up the store theme on Zid, upload your products and categories, and configure the dashboard so you can run it yourself.",
      ar: "نجهّز ثيم المتجر على زد، ونرفع المنتجات والتصنيفات، ونضبط لوحة التحكم لتديرها بنفسك.",
    },
    tags: [
      { en: "Custom theme", ar: "ثيم مخصص" },
      { en: "Products and categories", ar: "المنتجات والتصنيفات" },
      { en: "Zid dashboard", ar: "لوحة زد" },
    ],
  },
  shopify: {
    caption: {
      en: "We build a custom Shopify theme in Arabic and English, upload your products and set up the apps the store needs.",
      ar: "نبني ثيم شوبيفاي مخصصاً بالعربية والإنجليزية، ونرفع المنتجات ونضبط التطبيقات التي يحتاجها المتجر.",
    },
    tags: [
      { en: "Custom theme", ar: "ثيم مخصص" },
      { en: "Arabic and English", ar: "عربي وإنجليزي" },
      { en: "Store apps", ar: "التطبيقات" },
    ],
  },
};

function storeJourney(id: Platform): Journey {
  const pf = PLATFORM[id];
  return {
    id,
    name: { en: `A store on ${pf.en}`, ar: `متجر على ${pf.ar}` },
    blurb: {
      en: `From the first call to the first order, on ${pf.en}.`,
      ar: `من أول اجتماع إلى أول طلب، على منصة ${pf.ar}.`,
    },
    title: { en: `Building your store on ${pf.en}`, ar: `رحلة بناء متجرك على ${pf.ar}` },
    tagline: { en: "Six stages, from the first idea to the first order.", ar: "ست مراحل، من أول فكرة إلى أول طلب." },
    end: { en: "Your store is ready for orders.", ar: "متجرك جاهز لاستقبال الطلبات." },
    service: `${id}-store`,
    chapters: [
      {
        kind: "brief",
        title: { en: "We get to know your business", ar: "نفهم مشروعك" },
        caption: {
          en: "A short session where we hear about your products, your customers and what the store needs to achieve.",
          ar: "جلسة قصيرة نسمع فيها عن منتجاتك وعملائك، وما تريد أن يحققه المتجر.",
        },
        tags: [
          { en: "Your products", ar: "منتجاتك" },
          { en: "Your customers", ar: "عملاؤك" },
          { en: "Your goals", ar: "أهدافك" },
        ],
      },
      {
        kind: "design",
        title: { en: "We design the storefront", ar: "نصمم الواجهة" },
        caption: {
          en: "We draw every page in your brand, starting with the phone, because most orders come from it.",
          ar: "نرسم صفحات المتجر بهوية علامتك، ونبدأ بالجوال لأن أغلب الطلبات تأتي منه.",
        },
        tags: [
          { en: "Your brand", ar: "هوية علامتك" },
          { en: "Phone first", ar: "الجوال أولاً" },
          { en: "Product page", ar: "صفحة المنتج" },
        ],
      },
      {
        kind: "build",
        title: { en: `We build it on ${pf.en}`, ar: `نبني متجرك على ${pf.ar}` },
        ...BUILD[id],
      },
      {
        kind: "pay",
        title: { en: "We connect payment and shipping", ar: "نربط الدفع والشحن" },
        caption:
          id === "shopify"
            ? {
                en: "We connect a payment gateway that takes mada and Apple Pay, and set up shipping inside and outside Saudi Arabia.",
                ar: "نربط بوابة دفع تقبل مدى وApple Pay، ونجهّز الشحن داخل المملكة وخارجها.",
              }
            : {
                en: "We turn on mada, Apple Pay and cards, and connect shipping companies so orders reach customers without hassle.",
                ar: "نفعّل مدى وApple Pay والبطاقات، ونربط شركات الشحن لتصل الطلبات بلا تعقيد.",
              },
        tags: [
          { en: "mada and Apple Pay", ar: "مدى وApple Pay" },
          { en: "Shipping companies", ar: "شركات الشحن" },
          { en: "Tracking", ar: "تتبع الشحنة" },
        ],
      },
      {
        kind: "test",
        title: { en: "We test every step", ar: "نختبر كل خطوة" },
        caption: {
          en: "We go through the whole purchase on phone and desktop, from adding a product to the order confirmation.",
          ar: "نجرب رحلة الشراء كاملة على الجوال والكمبيوتر، من إضافة المنتج حتى وصول تأكيد الطلب.",
        },
        tags: [
          { en: "The full purchase", ar: "رحلة الشراء" },
          { en: "Loading speed", ar: "سرعة التحميل" },
          { en: "Every device", ar: "كل الأجهزة" },
        ],
      },
      {
        kind: "launch",
        title: { en: "We launch your store", ar: "نطلق متجرك" },
        caption: {
          en: "We open the store to customers, hand it over with a walkthrough, and stay with you through the 30-day warranty.",
          ar: "نفتح المتجر للعملاء، ونسلّمك إياه مع شرح لإدارته، ونبقى معك طوال ضمان الثلاثين يوماً.",
        },
        tags: [
          { en: "First order", ar: "أول طلب" },
          { en: "Sales reports", ar: "تقارير المبيعات" },
          { en: "30-day warranty", ar: "ضمان 30 يوماً" },
        ],
      },
    ],
  };
}

const brand: Journey = {
  id: "brand",
  name: { en: "A brand identity", ar: "هوية بصرية" },
  blurb: { en: "From your story to a complete brand guide.", ar: "من قصة علامتك إلى دليل هوية كامل." },
  title: { en: "Building your brand identity", ar: "رحلة بناء هويتك البصرية" },
  tagline: { en: "Seven stages, from your story to a complete guide.", ar: "سبع مراحل، من قصة علامتك إلى دليل كامل." },
  end: { en: "Your identity is ready to launch with.", ar: "هويتك جاهزة لتنطلق بها." },
  service: "brand-identity",
  chapters: [
    {
      kind: "mood",
      title: { en: "We hear your story", ar: "نسمع قصتك" },
      caption: {
        en: "We learn about your brand, your audience and your competitors, and gather a mood board that sets the direction.",
        ar: "نتعرف على علامتك وجمهورك ومنافسيك، ونجمع لوحة إلهام تحدد الاتجاه.",
      },
      tags: [
        { en: "Your story", ar: "قصة علامتك" },
        { en: "Competitors", ar: "المنافسون" },
        { en: "Mood board", ar: "لوحة الإلهام" },
      ],
    },
    {
      kind: "sketch",
      title: { en: "We sketch the ideas", ar: "نرسم الأفكار" },
      caption: {
        en: "Dozens of ideas drawn by hand before any screen, then we pick the strongest to develop.",
        ar: "نرسم عشرات الأفكار باليد قبل الحاسوب، ثم نختار أقواها لنطورها.",
      },
      tags: [
        { en: "Dozens of ideas", ar: "عشرات الأفكار" },
        { en: "The best three", ar: "أفضل ثلاثة" },
      ],
    },
    {
      kind: "mark",
      title: { en: "We build the logo", ar: "نبني الشعار" },
      caption: {
        en: "The logo is built on a precise geometric grid, so it stays clear at its smallest size and its largest.",
        ar: "نبني الشعار على شبكة هندسية دقيقة، ليبقى واضحاً في أصغر مقاس وأكبره.",
      },
      tags: [
        { en: "Construction grid", ar: "شبكة البناء" },
        { en: "The logo", ar: "الشعار" },
      ],
    },
    {
      kind: "color",
      title: { en: "We choose the colours", ar: "نختار الألوان" },
      caption: {
        en: "A primary and supporting palette with exact values for print and screen.",
        ar: "نحدد لوحة ألوان أساسية ومساندة بقيم دقيقة للطباعة والشاشة.",
      },
      tags: [
        { en: "Primary colour", ar: "اللون الأساسي" },
        { en: "Supporting colours", ar: "الألوان المساندة" },
        { en: "Print and screen", ar: "للطباعة والشاشة" },
      ],
    },
    {
      kind: "type",
      title: { en: "We choose the typefaces", ar: "نختار الخطوط" },
      caption: {
        en: "One typeface for headings and one for text, in Arabic and English, made to sit well together.",
        ar: "نختار خطاً للعناوين وآخر للنصوص، بالعربية والإنجليزية، متناسقين معاً.",
      },
      tags: [
        { en: "Headings", ar: "خط العناوين" },
        { en: "Body text", ar: "خط النصوص" },
      ],
    },
    {
      kind: "apply",
      title: { en: "We apply the identity", ar: "نطبّق الهوية" },
      caption: {
        en: "We try the identity on a business card, packaging, social accounts and an app icon.",
        ar: "نجرب الهوية على بطاقة العمل والتغليف وحسابات التواصل وأيقونة التطبيق.",
      },
      tags: [
        { en: "Business card", ar: "بطاقة العمل" },
        { en: "Packaging", ar: "التغليف" },
        { en: "App icon", ar: "أيقونة التطبيق" },
      ],
    },
    {
      kind: "guide",
      title: { en: "We hand over the guide", ar: "نسلّمك الدليل" },
      caption: {
        en: "You get the brand guide and every source file, for you and any designer after us.",
        ar: "نسلّمك دليل الهوية وجميع الملفات المصدرية، لتستخدمها أنت وأي مصمم بعدنا.",
      },
      tags: [
        { en: "Brand guide", ar: "دليل الهوية" },
        { en: "Source files", ar: "الملفات المصدرية" },
      ],
    },
  ],
};

const l = (ar: string, en: string): L => ({ ar, en });

const app: Journey = {
  id: "app",
  name: l("بناء تطبيق جوال احترافي", "Professional Mobile App"),
  blurb: l("من فكرتك إلى تطبيق على iOS وAndroid.", "From your idea to an app on iOS and Android."),
  title: l("رحلة بناء تطبيقك", "Building your mobile app"),
  tagline: l("ست مراحل، من أول فكرة إلى تطبيق جاهز للنشر.", "Six stages, from the first idea to an app ready to publish."),
  end: l("تطبيقك جاهز للنشر.", "Your app is ready to publish."),
  service: "mobile-app-development",
  chapters: [
    {
      kind: "brief",
      title: l("نفهم فكرتك", "We learn your idea"),
      caption: l("نتفق معك على وظائف التطبيق وشاشاته، ومن سيستخدمه.", "We agree with you on what the app does, its screens and who will use it."),
      tags: [l("وظائف التطبيق", "What the app does"), l("فكرتك", "Your idea"), l("المستخدمون", "Who it's for")],
    },
    {
      kind: "screens",
      title: l("نصمم الواجهات", "We design the screens"),
      caption: l("نرسم كل شاشة وكيف ينتقل المستخدم بينها، وتعتمد التصميم قبل أن نبدأ البرمجة.", "We draw every screen and how people move between them. You approve the design before we start coding."),
      tags: [l("شاشات التطبيق", "The app's screens"), l("تنقّل المستخدم", "How people move"), l("اعتمادك", "Your approval")],
    },
    {
      kind: "code",
      title: l("نبرمج التطبيق", "We code the app"),
      caption: l("نبرمج تطبيقك من الصفر ليعمل على أجهزة iPhone وAndroid.", "We code your app from scratch, so it runs on both iPhone and Android."),
      tags: [l("برمجة من الصفر", "Coded from scratch"), l("iOS", "iOS"), l("Android", "Android")],
    },
    {
      kind: "connect",
      title: l("نربط الخدمات", "We connect it all"),
      caption: l("نربط الحسابات وقاعدة البيانات ولوحة التحكم والإشعارات، مع خدمات Google وApple.", "We connect accounts, the database, your dashboard and notifications, along with Google and Apple services."),
      tags: [l("قاعدة البيانات", "Database"), l("لوحة التحكم", "Your dashboard"), l("الإشعارات", "Notifications")],
    },
    {
      kind: "apptest",
      title: l("نختبر التطبيق", "We test the app"),
      caption: l("نجرب التطبيق على iOS وAndroid، ونصلح ما يظهر قبل التسليم.", "We try the app on iOS and Android, and fix what we find before delivery."),
      tags: [l("على iOS", "On iOS"), l("على Android", "On Android"), l("نصلح قبل التسليم", "Fixed before delivery")],
    },
    {
      kind: "stores",
      title: l("نجهزه للنشر", "Ready to publish"),
      caption: l("تستلم تطبيقك، ونساعدك في تجهيزه لمتجري App Store وGoogle Play.", "You receive your app, and we help you prepare it for the App Store and Google Play."),
      tags: [l("تطبيقك", "Your app"), l("App Store", "App Store"), l("Google Play", "Google Play")],
    },
  ],
};

/** The Professional package's steps: Basic starts from the client's own finished text. */
const motion: Journey = {
  id: "motion",
  name: l("موشن جرافيكس", "Motion Graphics"),
  blurb: l("من الفكرة إلى مقطع جاهز للنشر.", "From the idea to a video ready to post."),
  title: l("رحلة صناعة مقطعك", "Making your motion graphics video"),
  tagline: l("ست مراحل في الباقة الاحترافية، من الفكرة إلى الإخراج النهائي.", "Six stages in the Professional package, from the idea to the final film."),
  end: l("مقطعك جاهز للنشر.", "Your video is ready to post."),
  service: "motion-graphics",
  chapters: [
    {
      kind: "spark",
      title: l("نبدأ من الفكرة", "We start with the idea"),
      caption: l("نفهم مشروعك وجمهورك، ونتفق على رسالة الإعلان.", "We learn your project and your audience, then agree on the message."),
      tags: [l("مشروعك", "Your project"), l("جمهورك", "Your audience"), l("رسالة الإعلان", "The message")],
    },
    {
      kind: "script",
      title: l("نكتب السيناريو", "We write the script"),
      caption: l("نكتب النص الإعلاني كاملاً، وتعتمده قبل أن نكمل.", "We write the full ad script, and you approve it before we go on."),
      tags: [l("السيناريو", "The script"), l("اعتمادك", "Your approval")],
    },
    {
      kind: "board",
      title: l("نرسم الستوري بورد", "We draw the storyboard"),
      caption: l("تشاهد كل لقطة مرسومة قبل أن نبدأ التحريك.", "You see every shot drawn before we animate it."),
      tags: [l("كل لقطة مرسومة", "Every shot drawn"), l("قبل التحريك", "Before we animate")],
    },
    {
      kind: "animate",
      title: l("نصمم ونحرّك", "We design and animate"),
      caption: l("نصمم المشاهد ونحرّك النصوص والعناصر، ونضيف عناصر ثلاثية الأبعاد إذا احتاجها المشروع.", "We design the scenes and set text and visuals moving, with 3D where the project needs it."),
      tags: [l("الحركة", "Movement"), l("3D عند الحاجة", "3D where it's needed"), l("التوقيت", "Timing")],
    },
    {
      kind: "sound",
      title: l("نركّب الصوت", "We add the sound"),
      caption: l("موسيقى ومؤثرات مرخصة، وتعليق صوتي متزامن مع الحركة إذا رغبت.", "Licensed music and effects, plus a voice-over timed to the motion if you want one."),
      tags: [l("تعليق صوتي اختياري", "Optional voice-over"), l("موسيقى ومؤثرات", "Music and effects"), l("متزامن مع الحركة", "Timed to the motion")],
    },
    {
      kind: "film",
      title: l("نخرج المقطع النهائي", "We deliver the final film"),
      caption: l("نسلّمك نسخة بجودة 4K بمقاسين، ونسخة بدون موسيقى.", "You get a 4K version in two sizes, and one without music."),
      tags: [l("جودة 4K", "4K quality"), l("مقاسان للنشر", "Two sizes"), l("نسخة بدون موسيقى", "A version without music")],
    },
  ],
};

const store: Journey = {
  id: "store",
  name: l("تطوير المتاجر الإلكترونية", "E-commerce Development"),
  blurb: l("متجر نبرمجه لك، من أول فكرة إلى أول طلب.", "A store we code for you, from the first idea to the first order."),
  title: l("رحلة تطوير متجرك الإلكتروني", "Building your own online store"),
  tagline: l("سبع مراحل، من أول فكرة إلى أول طلب.", "Seven stages, from the first idea to the first order."),
  end: l("متجرك جاهز لاستقبال الطلبات.", "Your store is ready for orders."),
  service: "ecommerce-development",
  chapters: [
    {
      kind: "brief",
      title: l("نفهم تجارتك", "We learn your business"),
      caption: l("نسمع منك عن منتجاتك وعملائك، ونتفق على ما يحتاجه متجرك.", "You tell us about your products and customers, and we agree on what your store needs."),
      tags: [l("احتياج المتجر", "What the store needs"), l("عملاؤك", "Your customers"), l("أهدافك", "Your goals")],
    },
    {
      kind: "design",
      title: l("نصمم المتجر", "We design the store"),
      caption: l("نصمم صفحات المتجر بهوية علامتك، لتكون واضحة على الجوال والكمبيوتر.", "We design the store's pages in your brand, clear on phone and desktop."),
      tags: [l("هوية علامتك", "Your brand"), l("على الجوال", "On the phone"), l("صفحة المنتج", "Product page")],
    },
    {
      kind: "build",
      title: l("نبرمج متجرك", "We code your store"),
      caption: l("نبني لك متجراً خاصاً وسريعاً، من كتالوج المنتجات حتى إتمام الدفع.", "We build a fast store of your own, from the product catalogue to checkout."),
      tags: [l("كتالوج المنتجات", "Product catalogue"), l("متجر متجاوب", "Fits every screen"), l("برمجة خاصة", "Custom code")],
    },
    {
      kind: "stock",
      title: l("ننظم المنتجات", "We stock your store"),
      caption: l("نرتّب منتجاتك، ونجهّز لوحة تحكم سهلة تدير منها المخزون والطلبات والخصومات.", "We organise your products and set up an easy dashboard for stock, orders and discounts."),
      tags: [l("المنتجات", "Products"), l("المخزون والطلبات", "Stock and orders"), l("الخصومات", "Discounts")],
    },
    {
      kind: "pay",
      title: l("نربط الدفع والشحن", "We connect payments"),
      caption: l("نربط بوابة دفع محلية، ونجهّز الربط مع شركات الشحن حسب باقتك.", "We connect a local payment gateway, and shipping companies depending on your package."),
      tags: [l("بوابة دفع محلية", "Local payment gateway"), l("شركات الشحن", "Shipping companies"), l("توصيل الطلب", "Delivery")],
    },
    {
      kind: "test",
      title: l("نختبر كل خطوة", "We test every step"),
      caption: l("نجرب رحلة الشراء كاملة على الجوال والكمبيوتر، من إضافة المنتج حتى وصول تأكيد الطلب.", "We go through the whole purchase on phone and desktop, from adding a product to the order confirmation."),
      tags: [l("رحلة الشراء", "The full purchase"), l("سرعة التحميل", "Loading speed"), l("كل الأجهزة", "Every device")],
    },
    {
      kind: "launch",
      title: l("نطلق متجرك", "We launch your store"),
      caption: l("نفتح المتجر لعملائك، ونسلّمك إياه مع شرح لإدارته، ونبقى معك طوال ضمان الثلاثين يوماً.", "We open the store to your customers, hand it over with a walkthrough, and stay with you through the 30-day warranty."),
      tags: [l("أول طلب", "First order"), l("المبيعات", "Sales"), l("ضمان 30 يوماً", "30-day warranty")],
    },
  ],
};

export const JOURNEYS: Journey[] = [storeJourney("salla"), storeJourney("zid"), storeJourney("shopify"), brand, app, motion, store];

/** Seconds: the title card, then each chapter. */
export const INTRO_S = 3.2;
export const CHAPTER_S = 7;
