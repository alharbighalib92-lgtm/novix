import type { L, Service } from "./types";
import type { DesignRow } from "./uiux";

const l = (ar: string, en: string): L => ({ ar, en });
const list = (...rows: [ar: string, en: string][]) => ({ ar: rows.map((r) => r[0]), en: rows.map((r) => r[1]) });

/** Website Fixing & Development: one-off repairs, beside the monthly Website Maintenance. Wording and prices are the owner's. */
export const FIX_SERVICE: Service = {
  id: "svc-fix",
  slug: "website-fixing",
  category: "build",
  icon: "puzzle",
  sort: 8,
  active: true,
  name: l("إصلاح وتطوير المواقع الإلكترونية", "Website Fixing & Development"),
  tagline: l("موقعك يحتاج إصلاحاً؟ أو ترغب في تطويره إلى مستوى أفضل؟", "Does your website need fixing? Or do you want to take it further?"),
  description: l(
    "في NOVIX، نقدم خدمات إصلاح وتطوير المواقع الإلكترونية لمساعدتك على تجاوز المشكلات التقنية وتحسين أداء موقعك وتجربة مستخدميه.\n\nسواء كان موقعك يعاني من أخطاء برمجية، أو مشاكل في التصميم، أو يحتاج إلى إضافات وخصائص جديدة، نعمل على معالجة المشكلات وتطوير الموقع باستخدام تقنيات حديثة، مع الحفاظ على هويته ووظائفه الأساسية.\n\nنساعدك على استعادة كفاءة موقعك، وتحسين تجربة الزوار، وإضافة إمكانيات جديدة تجعل موقعك أكثر احترافية.",
    "At NOVIX, we fix and develop websites, so you can get past technical problems and give your visitors a faster, better experience.\n\nWhether your site has code errors, design problems or needs new features, we solve them with modern technology and keep its identity and main functions as they are.\n\nWe help your website work properly again, make it easier to use and add new features that make it more professional.",
  ),
  highlights: list(
    ["إصلاح الأخطاء البرمجية", "Code errors fixed"],
    ["معالجة مشاكل التصميم والجوال", "Design and mobile problems solved"],
    ["تحسين الأداء والسرعة", "Better performance and speed"],
    ["إضافة خصائص جديدة", "New features added"],
  ),
  packages: [
    {
      id: "fix-s",
      name: l("NOVIX FIX", "NOVIX FIX"),
      about: l("إصلاح موقعك وإعادة كفاءته.", "Your website fixed and working properly again."),
      price: 150,
      deliveryDays: 3,
      revisions: 0,
      features: list(
        ["فحص الموقع وتحديد المشكلات", "Website check to find the problems"],
        ["إصلاح الأخطاء البرمجية", "Code errors fixed"],
        ["إصلاح مشاكل HTML وCSS وJavaScript", "HTML, CSS and JavaScript problems fixed"],
        ["معالجة مشاكل ظهور الصفحات", "Page display problems solved"],
        ["إصلاح الأزرار والروابط المعطلة", "Broken buttons and links fixed"],
        ["إصلاح مشاكل توافق الجوال", "Mobile layout problems fixed"],
        ["معالجة مشاكل النماذج وحقول الإدخال", "Form and input problems solved"],
        ["إصلاح مشاكل التنقل بين الصفحات", "Navigation problems fixed"],
        ["اختبار الموقع بعد الإصلاح", "Website tested after the fixes"],
        ["التأكد من عمل الوظائف التي تم إصلاحها", "Every repaired function checked"],
      ),
    },
    {
      id: "fix-g",
      name: l("NOVIX FIX & DEVELOP", "NOVIX FIX & DEVELOP"),
      about: l("إصلاح موقعك وتطوير إمكانياته.", "Your website fixed, then taken further."),
      price: 300,
      deliveryDays: 7,
      revisions: 0,
      features: list(
        ["جميع مميزات NOVIX FIX", "Everything in NOVIX FIX"],
        ["تطوير وتحسين واجهات الموقع", "Interface improvements"],
        ["إضافة أقسام وصفحات جديدة", "New sections and pages"],
        ["تطوير خصائص ووظائف إضافية", "Extra features and functions"],
        ["تحسين تجربة المستخدم UI/UX", "UI/UX improvements"],
        ["إضافة حركات وانتقالات CSS", "CSS animations and transitions"],
        ["تحسين سرعة وأداء الموقع", "Speed and performance tuning"],
        ["تحسين التوافق مع مختلف الأجهزة", "Better support for every device"],
        ["اختبار الوظائف الجديدة والإصلاحات", "New functions and fixes tested"],
        ["تنظيم وتحسين الكود البرمجي", "Cleaner, better-organised code"],
      ),
    },
  ],
};

export const FIX_SERVICES: DesignRow[] = [
  { name: "Bug Fixing", text: l("إصلاح الأخطاء البرمجية.", "Code errors fixed."), demo: "fix" },
  { name: "UI Fixing", text: l("معالجة مشاكل الواجهات والتصميم.", "Interface and design problems solved.") },
  { name: "Responsive Fixing", text: l("إصلاح مشاكل توافق الجوال.", "Mobile layout problems fixed.") },
  { name: "JavaScript Fixing", text: l("معالجة أخطاء JavaScript.", "JavaScript errors solved.") },
  { name: "Performance Optimization", text: l("تحسين الأداء والسرعة.", "Better performance and speed.") },
  { name: "Feature Development", text: l("تطوير وإضافة خصائص جديدة.", "New features built and added.") },
  { name: "UI/UX Improvements", text: l("تحسين تجربة المستخدم والواجهات.", "A better experience and interface.") },
  { name: "API Integration", text: l("ربط الخدمات وواجهات API.", "Services and APIs connected.") },
  { name: "Code Optimization", text: l("تحسين وتنظيم الكود البرمجي.", "Cleaner, better-organised code.") },
];
