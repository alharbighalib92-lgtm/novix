import type { BotConfig, BotReply, ChatLine, L, Service, SiteChat } from "./types";
import { dayCount, money } from "./format";
import { fold, hasWord, SERVICE_WORDS } from "./words";

/* The site chat's bot: prepared lines only. It never writes an answer of its own. */

const l = (ar: string, en: string): L => ({ ar, en });

/** The bot passes the visitor to the team after this many answers, or sooner if it has no answer. */
export const ANSWERS_BEFORE_TEAM = 3;

/** What the site starts with. The owner's edits in the dashboard replace it. */
export const BOT_DEFAULT: BotConfig = {
  on: true,
  hello: l("هلا وغلا! أنا مساعد نوفكس الآلي. وش تحب تعرف؟", "Hello! I'm NOVIX's automated assistant. What would you like to know?"),
  handoff: l("بربطك الآن مع خدمة العملاء. اكتب استفسارك هنا، ويرد عليك واحد من فريق نوفكس.", "I'm connecting you with customer service. Write your question here and someone from the NOVIX team will reply."),
  replies: [
    { id: "prices", chip: true, rank: "weak", q: l("كم الأسعار؟", "What are your prices?"), words: "سعر, اسعار, بكم, تكلف, تكلفه, باقه, باقات, price, prices, cost, how much, package",
      a: l("هذي أسعارنا، وكلها شاملة الضريبة:\n{prices}", "These are our prices, VAT included:\n{prices}"), link: { href: "/pricing", l: l("قارن الباقات", "Compare packages") } },
    { id: "order", chip: true, q: l("كيف أطلب؟", "How do I order?"), words: "كيف اطلب, طريقه الطلب, ابي اطلب, ابغي اطلب, كيف الطلب, كيف ابدا, how to order, how do i order, place an order",
      a: l("اختر الخدمة والباقة اللي تناسبك، واكتب متطلباتك، وبعدها أكّد الطلب. تحتاج حساباً عشان تتابع مشروعك وتكلم الفريق.", "Choose a service and a package, write what you need, then confirm the order. You'll need an account to follow your project and talk to the team."), link: { href: "/services", l: l("اختر خدمتك", "Choose a service") } },
    { id: "time", chip: true, rank: "weak", q: l("كم مدة التسليم؟", "How long does delivery take?"), words: "مده, كم يوم, متي يخلص, متي تخلص, تسليم, كم ياخذ, كم تاخذ, يستغرق, how long, delivery, days, when",
      a: l("المدة تبدأ بعد تأكيد الدفع واستلام المحتوى منك:\n{days}", "The time starts once payment is confirmed and we have your content:\n{days}") },
    { id: "pay", chip: true, q: l("كيف أدفع؟", "How can I pay?"), words: "دفع, ادفع, الدفع, تحويل, مدي, تابي, تمارا, تقسيط, اقساط, ابل باي, بطاقه, pay, payment, transfer, tabby, tamara, apple pay, card, installments",
      a: l("طرق الدفع المتاحة الآن: {pay}. تختارها في آخر خطوة من الطلب.", "You can pay by {pay}. You choose in the last step of your order.") },
    { id: "track", chip: true, q: l("وين وصل طلبي؟", "Where is my order?"), words: "طلبي, وين وصل, تتبع, اتابع, متابعه, حاله الطلب, track, my order, order status",
      a: l("ادخل حسابك ثم «طلباتي»: تشوف مرحلة مشروعك ونسبة الإنجاز، وتكلم الفريق من محادثة الطلب.", "Open your account, then My orders. You'll see your project's stage and progress, and you can message the team there."), link: { href: "/account/orders", l: l("طلباتي", "My orders") } },
    { id: "services", rank: "weak", q: l("وش خدماتكم؟", "What do you offer?"), words: "خدماتكم, خدمات, وش عندكم, وش تقدمون, وش تسوون, ايش تقدمون, services, what do you do, what do you offer",
      a: l("نصمم ونطور المواقع والمتاجر وتطبيقات الجوال، ونسوي الهوية البصرية وواجهات التطبيقات وصفحات الهبوط، ونبني حلول الذكاء الاصطناعي والأتمتة، ونصلح المواقع ونصينها.", "We design and build websites, stores and mobile apps, create brand identities, app interfaces and landing pages, build AI and automation, and fix and maintain websites."), link: { href: "/services", l: l("كل الخدمات", "All services") } },
    { id: "vat", q: l("السعر شامل الضريبة؟", "Is VAT included?"), words: "ضريبه, الضريبه, vat, tax",
      a: l("نعم، كل الأسعار في الموقع شاملة ضريبة القيمة المضافة.", "Yes, every price on the site includes VAT.") },
    { id: "offer", q: l("فيه خصم؟", "Do you have a discount?"), words: "خصم, تخفيض, كوبون, كود, عرض, عروض, discount, coupon, promo, offer",
      a: l("إذا على الخدمة عرض افتتاح تلقى نسبة الخصم جنب سعرها، والسعر الظاهر هو اللي تدفعه. وإذا معك كود تكتبه في صفحة إتمام الطلب.", "If a service has a launch offer, the discount is beside its price, and the price you see is the price you pay. If you have a code, enter it at checkout."), link: { href: "/pricing", l: l("صفحة الأسعار", "Pricing") } },
    { id: "revisions", q: l("كم تعديل لي؟", "How many revisions do I get?"), words: "تعديل, تعديلات, اعدل, revision, revisions, changes",
      a: l("عدد التعديلات مكتوب في كل باقة. التعديل الواحد يعني قائمة ملاحظات تجمعها وترسلها مرة وحدة.", "Each package lists its revisions. One revision is a list of notes you send together.") },
    { id: "need", q: l("وش تحتاجون مني؟", "What do you need from me?"), words: "وش تحتاجون, ايش تحتاجون, وش المطلوب, تحتاجون مني, what do you need, requirements",
      a: l("الشعار والنصوص والصور إذا عندك، وروابط مواقع تعجبك، وبيانات الدخول إذا الشغل على منصة أو موقع قائم.", "Your logo, copy and images if you have them, links to sites you like, and access if we're working on an existing site or platform.") },
    { id: "refund", q: l("كيف أسترجع المبلغ؟", "How do refunds work?"), words: "استرجاع, استرجع, استرداد, ارجاع, الغاء, الغي, فلوسي, refund, cancel, money back",
      a: l("قبل بدء العمل يرجع لك المبلغ كاملاً، وفي مرحلة الاكتشاف أو التصميم 75%. بعد بدء التطوير ما يُسترد. التفاصيل كاملة في سياسة الاسترجاع.", "You get a full refund before work starts and 75% during discovery or design. After development starts it isn't refundable. The refund policy has the full details."), link: { href: "/refund", l: l("سياسة الاسترجاع", "Refund policy") } },
    { id: "warranty", q: l("فيه ضمان بعد التسليم؟", "Is there a warranty?"), words: "ضمان, بعد التسليم, خلل, warranty, guarantee, after delivery, bug",
      a: l("نعم، نصلح مجاناً أي خلل برمجي في شغلنا تبلغنا به خلال 30 يوماً من التسليم.", "Yes. We fix any fault in our own code free if you report it within 30 days of delivery.") },
    { id: "work", q: l("أبي أشوف أعمالكم", "Can I see your work?"), words: "اعمالكم, شغلكم, سابقه اعمال, نماذج, معرض, portfolio, your work, examples",
      a: l("تفضل، هذي مشاريع نفذناها، وتقدر تجرب خدماتنا بنفسك من صفحة التجارب.", "Here are projects we've built. You can also try our services yourself on the demos page."), link: { href: "/work", l: l("أعمالنا", "Our work") } },
    { id: "where", q: l("وين مقركم؟", "Where are you based?"), words: "وين مقركم, مقركم, وين انتم, وين موقعكم, مكانكم, عنوانكم, where are you, address, located",
      a: l("نحن في الرياض. تطلب مشروعك وتتابعه أونلاين من الموقع، من أي مدينة.", "We're in Riyadh. You order and follow your project online, from any city.") },
    { id: "contact", q: l("كيف أتواصل معكم؟", "How do I reach you?"), words: "رقمكم, رقم التواصل, جوالكم, واتساب, واتس, ايميلكم, كيف اتواصل, دوامكم, ساعات العمل, whatsapp, phone number, email address, working hours",
      a: l("جوالنا \u2066053\u00a0511\u00a09090\u2069 وإيميلنا novix.ksa@gmail.com، ودوامنا من الأحد إلى الخميس، 9 صباحاً إلى 6 مساءً.", "Call \u2066053\u00a0511\u00a09090\u2069 or email novix.ksa@gmail.com. We're available Sunday to Thursday, 9:00 to 18:00.") },
    { id: "hello", rank: "small", q: l("السلام عليكم", "Hello"), words: "سلام, مرحبا, هلا, اهلا, هاي, صباح الخير, مساء الخير, hello, hi, hey, good morning",
      a: l("هلا فيك! اسألني عن أي خدمة أو سعر، أو اختر من الأسئلة تحت.", "Hello! Ask me about any service or price, or choose a question below.") },
    { id: "thanks", rank: "small", q: l("شكراً", "Thank you"), words: "شكرا, مشكور, يعطيك العافيه, يعطيكم العافيه, ما قصرت, thanks, thank you",
      a: l("العفو، بالخدمة دائماً.", "You're welcome, any time.") },
  ],
  quick: [
    l("أهلاً بك، معك فريق نوفكس. كيف نقدر نخدمك؟", "Hello, this is the NOVIX team. How can we help?"),
    l("لحظة من فضلك، أتأكد لك وأرجع.", "One moment please, let me check for you."),
    l("ممكن تشرح لي فكرتك أكثر؟ وش الهدف من المشروع ومين عملاؤك؟", "Could you tell me more about your idea? What is the project for, and who are your customers?"),
    l("أرسل لي رابط موقعك أو حسابك عشان أشوفه.", "Please send me a link to your website or account so I can take a look."),
    l("عطني رقم الطلب، ويبدأ بـ NVX.", "Please send me your order number. It starts with NVX."),
    l("تقدر تطلب من صفحة الخدمة: اختر الباقة واكتب متطلباتك، ونبدأ بعد تأكيد الدفع.", "You can order from the service page: choose a package and write what you need. We start once payment is confirmed."),
    l("السعر يعتمد على متطلبات مشروعك. اكتب لي وش تحتاج، وأعطيك السعر المناسب.", "The price depends on what your project needs. Tell me what you're after and I'll give you a price."),
    l("وصلنا تحويلك، شكراً لك. نبدأ العمل على مشروعك.", "We've received your transfer, thank you. We're starting on your project."),
    l("إذا تفضل نتواصل بمكالمة، عطني رقم جوالك والوقت اللي يناسبك.", "If you'd prefer a call, send me your number and a time that suits you."),
    l("نعتذر منك على التأخير، ونتابع موضوعك الآن.", "We're sorry for the delay. We're looking into it now."),
    l("هل تحتاج شي ثاني؟", "Is there anything else you need?"),
    l("شكراً لتواصلك مع نوفكس، ونتشرف بخدمتك.", "Thank you for contacting NOVIX. It's our pleasure to help."),
  ],
};

const TEAM_WORDS = "موظف, خدمه العملاء, خدمه عملاء, الدعم, انسان, بشر, اكلم احد, اكلم شخص, ابي احد, حولني, شكوي, مشكله, agent, human, customer service, support, real person, representative, complaint, problem"
  .split(",").map(fold);

export type Prepared = Pick<ChatLine, "text" | "l" | "link">;
export interface BotContext { services: Service[]; online: boolean }

const monthly = (s: Service) => s.slug === "website-maintenance";
/** One package at a fixed price: nothing to say "from" about. */
const single = (s: Service) => s.packages.length === 1 && !s.openPrice;
const from = (s: Service) => Math.min(...s.packages.map((k) => k.price));
const days = (s: Service) => Math.min(...s.packages.map((k) => k.deliveryDays));

/** Puts today's prices, delivery times and payment methods into a prepared answer. */
function fill(text: string, locale: "ar" | "en", { services, online }: BotContext) {
  const ar = locale === "ar";
  const live = services.filter((s) => s.active && s.packages.length).sort((a, b) => a.sort - b.sort);
  const price = (s: Service) => `• ${s.name[locale]}: ${single(s) ? "" : ar ? "من\u00a0" : "from\u00a0"}${money(from(s), locale).replace(/ /g, "\u00a0")}${monthly(s) ? (ar ? " شهرياً" : " a month") : ""}${s.openPrice ? (ar ? "، حسب المشروع" : ", by project") : ""}`;
  const time = (s: Service) => `• ${s.name[locale]}: ${ar ? "من" : "from"} ${dayCount(days(s), locale)}`;
  const pay = ar
    ? `${online ? "مدى والبطاقات الائتمانية وApple Pay و" : ""}التحويل البنكي ومحفظة نوفكس`
    : `${online ? "mada, credit card, Apple Pay, " : ""}bank transfer or your NOVIX wallet`;
  return text
    .replace("{prices}", live.map(price).join("\n"))
    .replace("{days}", live.filter((s) => !monthly(s)).map(time).join("\n"))
    .replace("{pay}", pay);
}

const say = (r: BotReply, c: BotContext): Prepared => {
  const both = { ar: fill(r.a.ar, "ar", c), en: fill(r.a.en, "en", c) };
  return { text: both.ar, l: both, ...(r.link ? { link: r.link } : {}) };
};

const aboutService = (s: Service): Prepared => {
  const n = days(s);
  const one = single(s);
  const both = {
    ar: `${s.name.ar}: السعر ${one ? "" : "من "}${money(from(s), "ar")}${monthly(s) ? " شهرياً" : `، والتسليم ${one ? "خلال" : "من"} ${dayCount(n, "ar")}`}.${s.openPrice ? " السعر النهائي نحدده بعد ما نراجع فكرتك، وما تدفع شي قبلها." : ""}\n${s.tagline.ar}`,
    en: `${s.name.en} ${one ? "is" : "starts at"} ${money(from(s), "en")}${monthly(s) ? " a month" : `, with delivery ${one ? "in" : "from"} ${dayCount(n, "en")}`}.${s.openPrice ? " We set the final price after reviewing your idea, and you pay nothing before that." : ""}\n${s.tagline.en}`,
  };
  return { text: both.ar, l: both, link: { href: `/services/${s.slug}`, l: { ar: "شوف الباقات", en: "See the packages" } } };
};

/** The prepared answer to a question, or null when it's one for the team. `picked` is the question they tapped. */
export function answer(question: string, picked: string | undefined, bot: BotConfig, c: BotContext): { line: Prepared; small: boolean } | null {
  const tapped = bot.replies.find((r) => r.id === picked);
  if (tapped) return { line: say(tapped, c), small: false };
  const q = fold(question);
  if (hasWord(q, TEAM_WORDS)) return null;
  const score = (r: BotReply) => r.words.split(/[,،]/).map(fold).filter((w) => w && hasWord(q, [w])).reduce((n, w) => n + w.length, 0);
  const best = (rank: BotReply["rank"]) => bot.replies.filter((r) => r.rank === rank).map((r) => ({ r, n: score(r) })).filter((x) => x.n).sort((a, b) => b.n - a.n)[0]?.r;
  const topic = best(undefined);
  if (topic) return { line: say(topic, c), small: false };
  const slug = Object.keys(SERVICE_WORDS).find((k) => hasWord(q, SERVICE_WORDS[k]) && c.services.some((s) => s.slug === k && s.active && s.packages.length));
  if (slug) return { line: aboutService(c.services.find((s) => s.slug === slug)!), small: false };
  const weak = best("weak");
  if (weak) return { line: say(weak, c), small: false };
  const small = best("small");
  return small ? { line: say(small, c), small: true } : null;
}

/** Lines `side` hasn't read. The bot's own lines never count. */
export function chatUnread(c: SiteChat | null, side: "client" | "team") {
  if (!c) return 0;
  const since = c.seen?.[side] ?? "";
  const other = side === "client" ? "team" : "client";
  return c.messages.reduce((n, m) => (m.from === other && m.at > since ? n + 1 : n), 0);
}
/** The team ended the chat and the visitor hasn't rated it or written since. */
export const rateDue = (c: SiteChat | null) => c?.state === "closed" && !!c.messages.at(-1)?.ended;
/** False for a chat that holds only the greeting: someone picked a file and never sent it. */
export const chatStarted = (c: SiteChat) => c.messages.some((m) => m.from === "client");
/** A rating the team hasn't opened yet. */
export const newRating = (c: SiteChat) => c.state === "closed" && chatUnread(c, "team") > 0;
/** Waiting for the team: handed over, with something they haven't read. */
export const needsTeam = (c: SiteChat) => c.state === "human" && chatUnread(c, "team") > 0;
