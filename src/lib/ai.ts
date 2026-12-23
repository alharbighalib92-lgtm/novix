import type { L, Package, Service } from "./types";

const l = (ar: string, en: string): L => ({ ar, en });

/** The wording of the AI Solutions page. Prices stay the owner's, set in the dashboard. */
export const AI_COPY: Pick<Service, "tagline" | "description" | "highlights"> = {
  tagline: l("حوّل أفكارك إلى حلول ذكية مع NOVIX.", "Turn your ideas into smart solutions with NOVIX."),
  description: l(
    "نطوّر حلولاً تعتمد على تقنيات الذكاء الاصطناعي لمساعدتك على تحسين تجربة العملاء، وتحليل البيانات، وتسهيل الوصول إلى المعلومات، وبناء أنظمة ذكية تتفاعل مع احتياجات مشروعك.\n\nمن المساعدات الذكية إلى أنظمة المحادثة وتحليل البيانات والوكلاء الذكيين، نصمم حلولاً مخصصة تجمع بين قوة الذكاء الاصطناعي وسهولة الاستخدام، لتمنح مشروعك إمكانيات أكثر تطوراً وكفاءة.",
    "We build solutions on artificial intelligence that improve your customers' experience, analyse your data, make information easy to reach and respond to what your project needs.\n\nFrom smart assistants and chat systems to data analysis and AI agents, we design custom solutions that pair the power of AI with ease of use, so your project can do more with less effort.",
  ),
  highlights: {
    ar: ["مساعدات ذكية وأنظمة محادثة", "تحليل البيانات والمستندات", "وكلاء ذكيون AI Agents", "ربط API والأنظمة الخارجية"],
    en: ["Smart assistants and chat systems", "Data and document analysis", "AI agents", "API and system integrations"],
  },
};

/** The one AI package. Its price is where it starts; each project gets its own. */
export const AI_PACKAGE: Pick<Package, "name" | "about" | "features"> = {
  name: l("حل ذكاء اصطناعي مخصص", "Custom AI solution"),
  about: l("أرسل فكرتك، ونحدد لك السعر النهائي حسب متطلبات مشروعك وتعقيده.", "Send us your idea, and we'll set the final price by what your project needs and how complex it is."),
  features: {
    ar: ["مراجعة فكرتك ومتطلباتها التقنية", "الاتفاق على نطاق العمل والوظائف قبل التنفيذ", "حل مصمم حسب هوية مشروعك", "دعم اللغة العربية والإنجليزية", "اختبار وظائف النظام ومعالجة الأخطاء", "التسليم بعد التأكد من عمل الوظائف المتفق عليها"],
    en: ["A review of your idea and its technical needs", "Scope and functions agreed before work starts", "Designed around your identity", "Arabic and English", "Every function tested and errors handled", "Handed over once everything we agreed on works"],
  },
};

export const AI_GROUPS: { id: string; name: L; rows: L[] }[] = [
  { id: "assistants", name: l("المساعدات الذكية", "Smart assistants"), rows: [
    l("تطوير AI Assistant مخصص", "A custom AI assistant"),
    l("إنشاء AI Chatbot تفاعلي", "An interactive AI chatbot"),
    l("تخصيص شخصية المساعد وأسلوب الرد", "Its personality and tone, set your way"),
    l("دعم اللغة العربية والإنجليزية", "Arabic and English"),
    l("التعامل مع استفسارات العملاء", "Answers to your customers' questions"),
    l("ذاكرة سياقية للمحادثات حسب طبيعة النظام", "Memory of the conversation, where the system calls for it")] },
  { id: "data", name: l("تحليل البيانات والمستندات", "Data and document analysis"), rows: [
    l("تحليل وفهم الملفات والمستندات", "Reads and understands files and documents"),
    l("استخراج المعلومات من البيانات", "Pulls information out of data"),
    l("البحث الذكي داخل الملفات", "Smart search inside files"),
    l("ربط مصادر بيانات مخصصة", "Your own data sources, connected"),
    l("تقنية RAG لاسترجاع المعلومات والإجابة بناءً عليها", "RAG: finds the information first, then answers from it")] },
  { id: "agents", name: l("الوكلاء الذكيون AI Agents", "AI agents"), rows: [
    l("تطوير وكلاء ذكاء اصطناعي مخصصين", "Custom AI agents"),
    l("تنفيذ مهام متعددة الخطوات", "Tasks with many steps"),
    l("التفاعل مع الأدوات والخدمات الخارجية", "Works with outside tools and services"),
    l("تنفيذ إجراءات ذكية حسب تعليمات المستخدم", "Takes smart actions from the user's instructions"),
    l("ربط الوكلاء بسير العمل الخاص بالمشروع", "Agents connected to your own workflow")] },
  { id: "links", name: l("التكاملات والربط التقني", "Integrations"), rows: [
    l("ربط واجهات API", "API connections"),
    l("التكامل مع الأنظمة والخدمات الخارجية", "Links to outside systems and services"),
    l("ربط قواعد البيانات", "Database connections"),
    l("ربط نماذج الذكاء الاصطناعي", "AI model connections"),
    l("تخصيص تدفق البيانات بين الأنظمة", "Data flow between systems, set your way")] },
  { id: "design", name: l("التصميم وتجربة المستخدم", "Design and user experience"), rows: [
    l("تصميم واجهة استخدام احترافية", "A professional interface"),
    l("واجهة محادثة تفاعلية", "An interactive chat interface"),
    l("تجربة استخدام متجاوبة", "Responsive on every screen"),
    l("تخصيص التصميم حسب هوية المشروع", "Designed around your identity"),
    l("تنظيم عرض النتائج والمعلومات", "Results and information laid out clearly")] },
  { id: "testing", name: l("الاختبار والتطوير", "Testing and refinement"), rows: [
    l("اختبار وظائف النظام", "Every function tested"),
    l("تحسين جودة الاستجابات", "Better answers, round after round"),
    l("معالجة الأخطاء", "Errors handled"),
    l("تحسين تجربة المستخدم", "A smoother user experience"),
    l("تسليم الحل بعد التأكد من عمل الوظائف المتفق عليها", "Handed over once everything we agreed on works")] },
];

export const AI_COST: L[] = [
  l("متطلبات المشروع وتعقيده", "What the project needs and how complex it is"),
  l("نوع نموذج الذكاء الاصطناعي المستخدم", "The AI model it uses"),
  l("عدد واجهات API المطلوبة", "How many APIs it needs"),
  l("تكاليف استهلاك واجهات API", "API usage costs"),
  l("قواعد البيانات والاستضافة", "Databases and hosting"),
  l("الخدمات والاشتراكات الخارجية", "Outside services and subscriptions"),
  l("عدد الوظائف والتكاملات المطلوبة", "How many functions and integrations you want"),
];

export const AI_NOTES: L[] = [
  l("السعر الأساسي لا يشمل تكاليف API أو الاشتراكات الخارجية.", "The base price doesn't include API costs or outside subscriptions."),
  l("تختلف إمكانيات الحل حسب النموذج والخدمات المستخدمة.", "What the solution can do depends on the model and services it uses."),
  l("يتم الاتفاق على نطاق العمل والوظائف قبل بدء التنفيذ.", "We agree on the scope and functions before work starts."),
  l("يمكن تطوير الحل وتوسيعه مستقبلاً حسب احتياجات المشروع.", "The solution can grow later as your project needs."),
];
