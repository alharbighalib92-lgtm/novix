import type { L, Service } from "./types";

const l = (ar: string, en: string): L => ({ ar, en });
const list = (...rows: [ar: string, en: string][]) => ({ ar: rows.map((r) => r[0]), en: rows.map((r) => r[1]) });

/** Mobile apps for iOS and Android, one complete package. Description, features and price are the owner's. */
export const APP_SERVICE: Service = {
  id: "svc-app",
  slug: "mobile-app-development",
  category: "build",
  icon: "phone",
  sort: 2.7,
  active: true,
  name: l("بناء تطبيق جوال احترافي", "Professional Mobile App"),
  tagline: l("تطبيقك على iOS وAndroid، من الفكرة إلى المتجر.", "Your app on iOS and Android, from the idea to the store."),
  description: l(
    "تصميم وبرمجة تطبيق جوال احترافي من الصفر، يعمل على أنظمة iOS وAndroid، بواجهة عصرية وتجربة مستخدم متكاملة، مع ربط الخدمات والتقنيات اللازمة لتشغيل التطبيق.",
    "A professional mobile app designed and coded from scratch for iOS and Android, with a modern interface and a complete user experience, connected to the services and technology it needs to run.",
  ),
  highlights: list(
    ["يعمل على iOS وAndroid", "Works on iOS and Android"],
    ["تصميم وبرمجة من الصفر", "Designed and coded from scratch"],
    ["لوحة تحكم إدارية وإشعارات", "Admin dashboard and notifications"],
    ["مساعدة في النشر على المتاجر", "Help with publishing to the stores"],
  ),
  packages: [
    {
      id: "app-g",
      name: l("الاحترافية", "Professional"),
      about: l("كل ما يحتاجه تطبيقك في باقة واحدة: التصميم والبرمجة والربط والاختبار.", "Everything your app needs in one package: design, code, integrations and testing."),
      price: 5000,
      deliveryDays: 45,
      revisions: 3,
      features: list(
        ["تصميم واجهات UI/UX احترافية", "Professional UI/UX design"],
        ["برمجة التطبيق من الصفر", "App coded from scratch"],
        ["دعم iOS وAndroid", "iOS and Android support"],
        ["ربط خدمات Google", "Google services connected"],
        ["ربط خدمات Apple", "Apple services connected"],
        ["نظام تسجيل وإنشاء حسابات", "Sign-up and user accounts"],
        ["قاعدة بيانات وإدارة المعلومات", "Database and data management"],
        ["لوحة تحكم إدارية", "Admin dashboard"],
        ["الإشعارات والتنبيهات", "Notifications and alerts"],
        ["ربط واجهات API", "API integrations"],
        ["اختبار التطبيق قبل التسليم", "App tested before delivery"],
        ["المساعدة في تجهيز التطبيق للنشر على المتاجر", "Help preparing the app for the stores"],
      ),
    },
  ],
};

/** How an app is made, in order. */
export const APP_STEPS: { name: L; text: L }[] = [
  { name: l("نفهم فكرتك", "We learn your idea"), text: l("نتفق على وظائف التطبيق وشاشاته ومين يستخدمه.", "We agree on what the app does, its screens and who it's for.") },
  { name: l("نصمم الواجهات", "We design the screens"), text: l("تشوف التصميم وتعتمده قبل ما نبدأ البرمجة.", "You see the design and approve it before we start coding.") },
  { name: l("نبرمج ونربط", "We build and connect"), text: l("الحسابات وقاعدة البيانات ولوحة التحكم والإشعارات، وخدمات Google وApple.", "Accounts, database, dashboard and notifications, plus Google and Apple services.") },
  { name: l("نختبر", "We test"), text: l("نجرب التطبيق على iOS وAndroid ونصلح ما يظهر قبل التسليم.", "We try the app on iOS and Android and fix what we find before delivery.") },
  { name: l("نجهزه للنشر", "We get it ready to publish"), text: l("تستلم تطبيقك، ونساعدك في تجهيزه لمتجري App Store وGoogle Play.", "You receive your app, and we help you prepare it for the App Store and Google Play.") },
];
