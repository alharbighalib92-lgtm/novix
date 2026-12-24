import type { L, Service } from "./types";

const l = (ar: string, en: string): L => ({ ar, en });
const list = (...rows: [ar: string, en: string][]) => ({ ar: rows.map((r) => r[0]), en: rows.map((r) => r[1]) });

/** Motion Graphics: a ready clip, or a whole ad production from the idea to the final film. Wording and prices are the owner's. */
export const MOTION_SERVICE: Service = {
  id: "svc-motion",
  slug: "motion-graphics",
  category: "brand",
  icon: "film",
  sort: 2.5,
  active: true,
  name: l("موشن جرافيكس", "Motion Graphics"),
  tagline: l("نحوّل فكرتك إلى مقطع يشد الانتباه.", "We turn your idea into a video people stop for."),
  description: l(
    "في NOVIX، نصمم مقاطع موشن جرافيكس تشرح خدمتك أو منتجك في وقت قصير، بنصوص وعناصر متحركة وموسيقى ومؤثرات صوتية، وبمقاس يناسب المنصة التي تنشر عليها.\n\nاختر الباقة الأساسية إذا كان النص جاهزاً وتحتاج مقطعاً احترافياً مدته 30 ثانية. واختر الاحترافية إذا كنت تريد إنتاجاً إعلانياً متكاملاً: نبدأ من الفكرة، ونكتب السيناريو، ونرسم الستوري بورد، ثم نحرّك المقطع حتى الإخراج النهائي، مع تعليق صوتي إذا رغبت.",
    "At NOVIX, we design motion graphics videos that explain your service or product in a short time, with moving text and visuals, music and sound effects, in the size your platform needs.\n\nChoose Basic if your text is ready and you need a professional 30-second video. Choose Professional for a complete ad production: we start from the idea, write the script and draw the storyboard, then animate it through to the final film, with a voice-over if you want one.",
  ),
  highlights: list(
    ["تحريك النصوص والعناصر البصرية", "Animated text and visuals"],
    ["موسيقى ومؤثرات صوتية", "Music and sound effects"],
    ["سيناريو وستوري بورد في الاحترافية، والتعليق الصوتي اختياري", "Script and storyboard in Professional, with optional voice-over"],
    ["جودة تصل إلى 4K", "Up to 4K quality"],
  ),
  packages: [
    {
      id: "mg-s",
      name: l("الأساسية", "Basic"),
      about: l("مقطع موشن جرافيكس احترافي مدته 30 ثانية، من نصك الجاهز.", "A professional 30-second motion graphics video, from your own text."),
      price: 150,
      deliveryDays: 2,
      revisions: 2,
      features: list(
        ["مدة المقطع: 30 ثانية", "Video length: 30 seconds"],
        ["تصميم موشن جرافيكس احترافي", "Professional motion graphics design"],
        ["تحريك النصوص والعناصر البصرية", "Animated text and visual elements"],
        ["مؤثرات وانتقالات حركية", "Motion effects and transitions"],
        ["موسيقى خلفية مناسبة", "Background music that fits"],
        ["مؤثرات صوتية", "Sound effects"],
        ["إخراج بجودة Full HD", "Delivered in Full HD"],
        ["مقاس واحد حسب المنصة المطلوبة", "One size, for the platform you choose"],
        ["تعديلان على العمل", "Two revisions"],
      ),
    },
    {
      id: "mg-g",
      name: l("الاحترافية", "Professional"),
      about: l("إنتاج إعلاني متكامل، من الفكرة والسيناريو إلى الإخراج النهائي.", "A complete ad production, from the idea and script to the final film."),
      price: 400,
      deliveryDays: 5,
      revisions: 4,
      badge: { text: l("إنتاج متكامل", "Full production"), look: "violet", icon: "crown" },
      features: list(
        ["مدة المقطع: من 30 ثانية إلى 3 دقائق", "Video length: 30 seconds to 3 minutes"],
        ["تصميم إبداعي مخصص بالكامل", "Fully custom creative design"],
        ["سيناريو إعلاني وكتابة المحتوى", "Ad script and copywriting"],
        ["ستوري بورد (Storyboard) قبل التنفيذ", "Storyboard before production"],
        ["رسوم توضيحية وتحريكات متقدمة", "Illustrations and advanced animation"],
        ["تحريك شخصيات وعناصر ثلاثية الأبعاد عند الحاجة", "Character and 3D animation where the project needs it"],
        ["مؤثرات بصرية وسينمائية متقدمة", "Advanced visual and cinematic effects"],
        ["تعليق صوتي احترافي (اختياري، ضمن السعر)", "Professional voice-over (optional, included in the price)"],
        ["مزامنة التعليق الصوتي مع الحركة", "Voice-over timed to the motion"],
        ["موسيقى ومؤثرات صوتية مرخصة", "Licensed music and sound effects"],
        ["مقدمة وخاتمة تحمل الهوية التجارية", "Intro and outro in your brand identity"],
        ["إخراج بجودة 4K", "Delivered in 4K"],
        ["توفير مقاسين مختلفين للنشر", "Two different sizes for publishing"],
        ["4 جولات تعديل", "Four rounds of revisions"],
        ["تسليم نسخة نهائية ونسخة بدون موسيقى", "Final version, plus one without music"],
      ),
    },
  ],
};

/** The two packages side by side: true and false draw a tick and a dash. */
export const MOTION_COMPARE: { name: L; cells: [boolean | L, boolean | L] }[] = [
  { name: l("مدة المقطع", "Video length"), cells: [l("30 ثانية", "30 seconds"), l("حتى 3 دقائق", "Up to 3 minutes")] },
  { name: l("السيناريو", "Script"), cells: [false, true] },
  { name: l("الستوري بورد", "Storyboard"), cells: [false, true] },
  { name: l("التعليق الصوتي", "Voice-over"), cells: [false, l("اختياري، ضمن السعر", "Optional, included in the price")] },
  { name: l("تحريك 3D", "3D animation"), cells: [false, l("حسب المشروع", "Depends on the project")] },
  { name: l("الجودة", "Quality"), cells: [l("Full HD", "Full HD"), l("4K", "4K")] },
  { name: l("المقاسات", "Sizes"), cells: [l("مقاس واحد", "One"), l("مقاسان", "Two")] },
  { name: l("التعديلات", "Revisions"), cells: [l("2", "2"), l("4", "4")] },
];

/** How a Professional video is made, in order. */
export const MOTION_STEPS: { name: L; text: L }[] = [
  { name: l("الفكرة", "Idea"), text: l("نفهم مشروعك وجمهورك، ونتفق على رسالة الإعلان.", "We learn your project and audience, then agree on the message.") },
  { name: l("السيناريو", "Script"), text: l("نكتب النص الإعلاني كاملاً وتعتمده.", "We write the full ad script and you approve it.") },
  { name: l("الستوري بورد", "Storyboard"), text: l("تشوف كل لقطة مرسومة قبل ما نبدأ التحريك.", "You see every shot drawn before we animate it.") },
  { name: l("التصميم والتحريك", "Design and animation"), text: l("نصمم المشاهد والشخصيات ونحركها.", "We design the scenes and characters and bring them to life.") },
  { name: l("الصوت", "Sound"), text: l("موسيقى ومؤثرات مرخصة، وتعليق صوتي متزامن مع الحركة إذا رغبت.", "Licensed music and effects, plus a voice-over timed to the motion if you want one.") },
  { name: l("الإخراج النهائي", "Final film"), text: l("نسخة 4K بمقاسين، ونسخة بدون موسيقى.", "A 4K version in two sizes, and one without music.") },
];
