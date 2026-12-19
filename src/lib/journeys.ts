import type { L, Platform } from "./types";

/* The "how we build it" journeys: a short 3D film per kind of project, chapter by chapter. */

export type JourneyId = Platform | "brand";

export type ChapterKind = "brief" | "design" | "build" | "pay" | "test" | "launch" | "mood" | "sketch" | "mark" | "color" | "type" | "apply" | "guide";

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

export const JOURNEYS: Journey[] = [storeJourney("salla"), storeJourney("zid"), storeJourney("shopify"), brand];

/** Seconds: the title card, then each chapter. */
export const INTRO_S = 3.2;
export const CHAPTER_S = 7;
