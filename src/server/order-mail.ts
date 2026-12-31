import { GIFT_CLIP } from "@/lib/brand";
import type { ChatLine, Inquiry, Message, Order, Package, Payment, Service, SiteChat, Stage, User } from "@/lib/types";
import { BANK } from "@/lib/business";
import { needRows } from "@/lib/requirements";
import { mailConfig, renderCodeEmail, renderEmail, sendMail, trySend, type Email } from "./mail";

/* All the emails NOVIX sends: to customers about their orders, and to the owner about new business. */

const sar = (n: number) => `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })} ر.س`;
const sarEn = (n: number) => `SAR ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "long", year: "numeric" });
const first = (name: string) => name.trim().split(/\s+/)[0] || name;
const cut = (s: string, n = 600) => (s.length > n ? s.slice(0, n).trimEnd() + "…" : s);

const METHOD_AR: Record<string, string> = { card: "بطاقة مدى / ائتمانية", applepay: "Apple Pay", transfer: "تحويل بنكي", wallet: "محفظة NOVIX" };

const toOwner = (subject: string, e: Email, replyTo?: string) =>
  sendMail({ to: mailConfig().notify, subject, replyTo, ...renderEmail({ ...e, internal: true }) });
const toCustomer = (u: User, subject: string, e: Email) => sendMail({ to: u.email, subject, ...renderEmail(e) });

const orderLink = (origin: string, id: string) => `${origin}/account/orders/${id}`;
const adminLink = (origin: string, id: string) => `${origin}/admin9090/orders/${id}`;

/* ---------------- new order ---------------- */

export async function mailNewOrder(o: { order: Order; service: Service; pkg: Package; customer: User; method: string; paid?: boolean; origin: string }) {
  const { order, service, pkg, customer: c, origin } = o;
  const svc = `${service.name.ar} · باقة ${pkg.name.ar}`;
  const open = !!order.quote;
  const total = `${open ? "يبدأ من " : ""}${sar(order.total)}`;
  const pay = open
    ? "نراجع فكرتك ومتطلباتها، ونرسل لك السعر النهائي ومدة التنفيذ. ما تدفع شي قبل ما يوصلك السعر وتوافق عليه."
    : o.paid
      ? "دفعتك وصلت كاملة، وفريقنا يبدأ على طلبك."
    : o.method === "transfer"
      ? `حوّل المبلغ على حسابنا (البيانات تحت) واكتب رقم الطلب ${order.id} في مرجع التحويل، وأرسل الإيصال في محادثة الطلب. أول ما يوصل المبلغ نبدأ على طول.`
      : "لو ما اكتمل الدفع، تقدر تكمّله من صفحة طلبك في أي وقت. وأول ما يتأكد، يبدأ فريقنا الشغل.";

  await Promise.all([
    toOwner(
      `🎉 طلب جديد ${order.id} · ${sar(order.total)} · ${c.name}`,
      {
        preheader: `${c.name} طلب ${service.name.ar} بقيمة ${sar(order.total)}`,
        hero: "neworder",
        tag: order.id,
        title: "مبروك، جاك طلب جديد!",
        lead: `${c.name} طلب ${svc}. التفاصيل كاملة تحت، وتقدر ترد عليه مباشرة من هذا الإيميل.`,
        stage: "received",
        rows: [
          ["الخدمة", svc],
          ["الإجمالي", total],
          ["هدية الباقة", order.gift ? `${GIFT_CLIP.ar} (مجاناً)` : ""],
          ["الدفع", open ? "ينتظر تحديدك للسعر النهائي من صفحة الطلب" : `${METHOD_AR[o.method] ?? o.method}${o.paid ? " · مدفوع ✓" : ""}`],
          ["التسليم المتوقع", open ? "" : day(order.dueAt)],
          ["العميل", c.name],
          ["الإيميل", c.email],
          ["الجوال", c.phone ?? ""],
          ["الشركة", c.company ?? ""],
          ["اسم المشروع", order.brief.projectName],
          ["وصف المشروع", cut(order.brief.description, 1500)],
          ["روابط ومراجع", order.brief.links ?? ""],
          ["الموعد المطلوب", order.brief.deadline ?? ""],
          ...needRows(service, order).map((r): [string, string] => [r.need.title.ar, r.note ? `${r.option.label.ar}: ${r.note}` : r.option.label.ar]),
          ["كود الخصم", order.couponCode ?? ""],
        ],
        button: { href: adminLink(origin, order.id), label: "افتح الطلب في لوحة التحكم" },
        en: { title: `New order ${order.id}`, lead: `${c.name} ordered ${service.name.en} (${pkg.name.en}) for ${sarEn(order.total)}.` },
      },
      c.email,
    ),
    toCustomer(c, `استلمنا طلبك ${order.id} ✨`, {
      preheader: `شكراً ${first(c.name)}! طلبك صار عندنا وفريقنا بيبدأ عليه قريب.`,
      hero: "received",
      tag: `طلب رقم ${order.id}`,
      title: `شكراً ${first(c.name)}، طلبك وصلنا!`,
      lead: `يسعدنا إنك اخترت نوفكس. استلمنا طلبك لـ${service.name.ar}، وفريقنا بيراجع التفاصيل ويتواصل معك خلال 24 ساعة.`,
      stage: "received",
      next: { title: "الخطوة الجاية", text: pay },
      rows: [
        ["الخدمة", svc],
        ["المشروع", order.brief.projectName],
        ["الإجمالي", total],
        ["هدية الباقة", order.gift ? `${GIFT_CLIP.ar} (مجاناً)` : ""],
        ["طريقة الدفع", open ? "" : METHOD_AR[o.method] ?? o.method],
        ...(o.method === "transfer" && !open
          ? ([["البنك", BANK.name.ar], ["اسم الحساب", BANK.holder], ["رقم الآيبان", BANK.iban], ["مرجع التحويل", order.id]] as [string, string][])
          : []),
        ["التسليم المتوقع", open ? "" : day(order.dueAt)],
      ],
      button: { href: orderLink(origin, order.id), label: "تابع طلبك" },
      en: {
        title: "Thanks, we've got your order",
        lead: `We've received order ${order.id} for ${service.name.en}. ${open ? "We'll review your idea and send you the final price; you pay nothing before that." : "Our team will review it and reach out within 24 hours."} You'll get an email each time your project moves forward.`,
      },
    }),
  ]);
}

/* ---------------- stage updates ---------------- */

const STAGE_MAIL: Record<Exclude<Stage, "received" | "delivered">, { subject: string; title: string; lead: string; next: string; en: [string, string] }> = {
  discovery: {
    subject: "بدأنا مرحلة الاكتشاف 🔍",
    title: "بدأنا نتعرّف على مشروعك",
    lead: "دخل مشروعك مرحلة الاكتشاف. نجمع فيها كل شي عن أهدافك وجمهورك والمراجع اللي تحبها، عشان يطلع الشغل على مقاسك بالضبط.",
    next: "لو عندك شعار أو صور أو نصوص أو أمثلة تعجبك، أرسلها لنا في محادثة الطلب. كل ما وصلتنا أبكر، خلصنا أسرع.",
    en: ["We've started Discovery", "We're gathering everything about your goals, audience and references so the work fits you exactly."],
  },
  design: {
    subject: "بدأنا تصميم مشروعك 🎨",
    title: "مشروعك على طاولة التصميم",
    lead: "فريق التصميم يشتغل الحين على شكل مشروعك وتجربة الاستخدام: الألوان، الخطوط، وترتيب الصفحات.",
    next: "بنشاركك التصاميم الأولى عشان تعطينا رأيك قبل ما نبدأ البرمجة.",
    en: ["Your project is in Design", "Our designers are shaping the look and the experience. We'll share the first designs for your feedback."],
  },
  development: {
    subject: "بدأنا برمجة مشروعك 💻",
    title: "اعتمدنا التصميم، وبدأنا البرمجة",
    lead: "نحوّل التصميم الحين لمشروع حقيقي يشتغل: صفحات سريعة، ربط المدفوعات والشحن، وكل المزايا اللي اتفقنا عليها.",
    next: "بنبلغك أول ما تجهز نسخة تقدر تجربها بنفسك.",
    en: ["Your project is in Development", "We're turning the design into a working product. We'll let you know as soon as there's a version to try."],
  },
  review: {
    subject: "مشروعك جاهز للمراجعة 👀",
    title: "مشروعك جاهز، جرّبه وقول لنا رأيك",
    lead: "خلصنا الشغل، وصار مشروعك جاهز تجربه وتراجعه على راحتك.",
    next: "جرّب كل شي، وأرسل ملاحظاتك في محادثة الطلب. نعدّلها لك ضمن التعديلات المتاحة في باقتك، وبعدها نسلّمك المشروع.",
    en: ["Your project is ready for review", "Try everything and send your notes in the order chat. We'll make the changes, then hand it over."],
  },
};

export async function mailStage(o: { order: Order; stage: Stage; note?: string; customer: User; origin: string }) {
  const { order, stage, customer: c, origin } = o;
  const quote = o.note ? { label: "ملاحظة من فريق نوفكس", text: o.note } : undefined;
  const link = { href: orderLink(origin, order.id), label: "افتح طلبك" };

  if (stage === "delivered") {
    await toCustomer(c, `مبروك! مشروعك جاهز 🎉 · ${order.id}`, {
      preheader: `سلّمنا ${order.brief.projectName}. كان شرف لنا نشتغل معك.`,
      hero: "delivered",
      tag: `طلب رقم ${order.id}`,
      title: `مبروك ${first(c.name)}، مشروعك صار جاهز!`,
      lead: `سلّمنا لك «${order.brief.projectName}». كان شرف لنا نشتغل معك، ونتمنى يكون بداية نجاح كبير.`,
      stage,
      quote,
      next: {
        title: "وش بعد التسليم؟",
        text: "كل الملفات والروابط موجودة في صفحة طلبك. تحتاج دعم أو تطوير إضافي؟ إحنا موجودين. ورأيك يهمنا: رد على هذا الإيميل وقول لنا كيف كانت تجربتك مع نوفكس.",
      },
      button: { href: orderLink(origin, order.id), label: "شوف مشروعك" },
      en: { title: "Your project has been delivered", lead: "It was a pleasure working with you. Everything is in your order page, and we're here if you need anything else." },
    });
    return;
  }
  if (stage === "received") {
    await toCustomer(c, `تحديث على طلبك ${order.id}`, {
      preheader: o.note ?? "عندك تحديث جديد على طلبك.",
      hero: "received",
      tag: `طلب رقم ${order.id}`,
      title: "عندك تحديث على طلبك",
      lead: "طلبك عندنا وفريقنا يراجع التفاصيل.",
      stage,
      quote,
      button: link,
      en: { title: "An update on your order", lead: o.note ?? `There's an update on order ${order.id}.` },
    });
    return;
  }
  const s = STAGE_MAIL[stage];
  await toCustomer(c, `${s.subject} · ${order.id}`, {
    preheader: o.note ?? s.lead,
    hero: "progress",
    tag: `طلب رقم ${order.id}`,
    title: s.title,
    lead: s.lead,
    stage,
    quote,
    next: { title: "الخطوة الجاية", text: s.next },
    button: link,
    en: { title: s.en[0], lead: s.en[1] },
  });
}

/* ---------------- cancellation ---------------- */

export async function mailCancelled(o: { order: Order; customer: User; origin: string; deleted?: boolean }) {
  const { order, customer: c, origin } = o;
  await toCustomer(c, `تم إلغاء طلبك ${order.id}`, {
    preheader: "تم إلغاء طلبك. لو فيه شي غلط، كلمنا ونرتبها.",
    tag: `طلب رقم ${order.id}`,
    title: "تم إلغاء طلبك",
    lead: `تم إلغاء الطلب ${order.id} («${order.brief.projectName}»). لو دفعت مبلغ، بنتواصل معك بخصوص الاسترجاع.`,
    next: { title: "تبي ترجع له؟", text: "لو الإلغاء صار بالغلط أو تبي تعدّل الطلب، رد على هذا الإيميل ونرتبها لك." },
    // A deleted order has no page left, so send them to their account instead.
    button: o.deleted ? { href: `${origin}/account`, label: "افتح حسابك" } : { href: orderLink(origin, order.id), label: "افتح الطلب" },
    en: { title: "Your order was cancelled", lead: `Order ${order.id} was cancelled. If you paid, we'll be in touch about the refund. Reply to this email if this was a mistake.` },
  });
}

/* ---------------- final price ---------------- */

export async function mailPrice(o: { order: Order; customer: User; origin: string }) {
  const { order, customer: c, origin } = o;
  await toCustomer(c, `السعر النهائي لمشروعك جاهز · ${order.id}`, {
    preheader: `السعر النهائي لـ«${order.brief.projectName}» هو ${sar(order.total)}.`,
    tag: `طلب رقم ${order.id}`,
    title: "السعر النهائي لمشروعك جاهز",
    lead: `راجعنا «${order.brief.projectName}» وحددنا السعر النهائي حسب متطلباته. إذا يناسبك، ادفع من صفحة طلبك ونبدأ على طول.`,
    rows: [
      ["السعر النهائي", sar(order.total)],
      ["التسليم المتوقع", day(order.dueAt)],
    ],
    next: { title: "عندك سؤال عن السعر؟", text: "اكتب لنا في محادثة الطلب ونوضح لك كل شي قبل ما تدفع." },
    button: { href: orderLink(origin, order.id), label: "شوف السعر وادفع" },
    en: { title: "Your final price is ready", lead: `The final price for order ${order.id} is ${sarEn(order.total)}. Pay from your order page and we'll start.` },
  });
}

/* ---------------- payment ---------------- */

/** For the owner, when a payment was taken as paid on the customer's return: Tuwaiq Pay's webhook hasn't confirmed it. */
const COMPARE = " انقبلت تلقائياً لما رجّعت طويق باي العميل، فقارن رقم الفاتورة في لوحة طويق قبل ما تبدأ الشغل.";

export async function mailPaid(o: { order: Order; payment: Payment; customer: User; check?: boolean; origin: string }) {
  const { order, payment: p, customer: c, origin } = o;
  const rows: [string, string][] = [
    ["المبلغ", sar(p.amount)],
    ["طريقة الدفع", METHOD_AR[p.method] ?? p.method],
    ["مرجع العملية", p.reference],
    ["البطاقة", p.last4 ? `•••• ${p.last4}` : ""],
  ];
  await Promise.all([
    toCustomer(c, `تم استلام دفعتك ✓ · ${order.id}`, {
      preheader: `استلمنا ${sar(p.amount)}. شكراً لك، بدأنا الشغل!`,
      hero: "payment",
      tag: `طلب رقم ${order.id}`,
      title: "تم استلام دفعتك، شكراً لك!",
      lead: `استلمنا دفعتك للطلب ${order.id}، وفريقنا بدأ الشغل على «${order.brief.projectName}».`,
      stage: order.stage,
      rows,
      button: { href: orderLink(origin, order.id), label: "تابع طلبك" },
      en: { title: "Payment received, thank you", lead: `We've received ${sarEn(p.amount)} for order ${order.id}. Work is underway.` },
    }),
    toOwner(
      `💰 دفعة جديدة ${sar(p.amount)} · ${order.id}`,
      {
        preheader: `${c.name} دفع ${sar(p.amount)} للطلب ${order.id}`,
        hero: "payment",
        tag: order.id,
        title: `وصلتك دفعة ${sar(p.amount)}`,
        lead: `${c.name} دفع قيمة الطلب «${order.brief.projectName}».${o.check ? COMPARE : ""}`,
        rows: [...rows, ["العميل", c.name], ["الإيميل", c.email]],
        button: { href: adminLink(origin, order.id), label: "افتح الطلب" },
        en: { title: `Payment received: ${sarEn(p.amount)}`, lead: `${c.name} paid for order ${order.id}.` },
      },
      c.email,
    ),
  ]);
}

/** A wallet top-up was paid and added to the balance. */
export async function mailTopUp(o: { amount: number; balance: number; billId: string; customer: User; check?: boolean; origin: string }) {
  const { customer: c, origin } = o;
  const rows: [string, string][] = [
    ["المبلغ", sar(o.amount)],
    ["الرصيد الآن", sar(o.balance)],
    ["مرجع العملية", `TWQ-${o.billId}`],
  ];
  await Promise.all([
    toCustomer(c, `انشحنت محفظتك ✓ · ${sar(o.amount)}`, {
      preheader: `أضفنا ${sar(o.amount)} لمحفظتك. رصيدك الآن ${sar(o.balance)}.`,
      hero: "payment",
      tag: "محفظة NOVIX",
      title: "انشحنت محفظتك، شكراً لك!",
      lead: `أضفنا ${sar(o.amount)} لمحفظتك في نوفكس. تقدر تدفع فيها أي طلب.`,
      rows,
      button: { href: `${origin}/account/wallet`, label: "افتح محفظتك" },
      en: { title: "Your wallet is topped up", lead: `We've added ${sarEn(o.amount)}. Your balance is now ${sarEn(o.balance)}.` },
    }),
    toOwner(
      `💰 شحن محفظة ${sar(o.amount)} · ${c.name}`,
      {
        preheader: `${c.name} شحن محفظته بـ ${sar(o.amount)}`,
        hero: "payment",
        tag: "محفظة NOVIX",
        title: `عميل شحن محفظته ${sar(o.amount)}`,
        lead: `${c.name} شحن محفظته، وانضاف المبلغ لرصيده.${o.check ? COMPARE : ""}`,
        rows: [...rows, ["العميل", c.name], ["الإيميل", c.email]],
        button: { href: `${origin}/admin9090/wallets`, label: "افتح المحافظ" },
        en: { title: `Wallet top-up: ${sarEn(o.amount)}`, lead: `${c.name} topped up their wallet.` },
      },
      c.email,
    ),
  ]);
}

/** The payment page wouldn't open for a customer: says what Tuwaiq Pay answered. */
export const mailPayDown = (o: { orderId: string; code: string; detail: string; origin: string }) =>
  toOwner(`⚠️ صفحة الدفع ما فتحت لعميل · ${o.code}`, {
    preheader: "عميل ضغط ادفع وما فتحت له صفحة طويق باي.",
    tag: o.code,
    title: "صفحة الدفع ما فتحت لعميل",
    lead: "عميل ضغط «ادفع» وطويق باي ما رجّع صفحة الدفع. هذا اللي وصلنا منهم:",
    rows: [
      ["رقم الطلب", o.orderId],
      ["رمز الخطأ", o.code],
      ["رد طويق باي", o.detail],
    ],
    button: { href: `${o.origin}/admin9090`, label: "افتح لوحة التحكم" },
    en: { title: "The payment page didn't open", lead: `Tuwaiq Pay answered ${o.code}: ${o.detail || "no message"}` },
  });

const PAY_PROBLEM = {
  secret: "وصلنا إشعار إن هذا الطلب مدفوع، لكن كلمة سر الويب هوك في طويق باي ما تطابق اللي في Vercel، فما نقدر نعتمده لحاله. تأكد من العملية في لوحة طويق باي وعلّم الطلب «مدفوع» من لوحة التحكم. ثم حط نفس الكلمة في المكانين عشان ما يتكرر.",
  unclear: "وصلنا إشعار من طويق باي عن هذا الطلب، لكنه ما يقول بوضوح إنه مدفوع. تأكد من العملية في لوحة طويق باي، ولو لقيتها مدفوعة علّم الطلب «مدفوع» من لوحة التحكم.",
  waiting: "رجع العميل من صفحة الدفع، لكن ما وصلنا تأكيد من طويق باي للحين. تأكد من العملية في لوحة طويق باي، ولو لقيتها مدفوعة علّم الطلب «مدفوع» من لوحة التحكم. لا تبدأ الشغل قبل ما تتأكد.",
  twice: "هذا الطلب مدفوع من قبل، ووصلت دفعة ثانية له. راجعها في لوحة طويق باي ورجّع الزيادة للعميل.",
  mismatch: "وصلت دفعة ما تطابق مبلغ الطلب أو رقم العملية، وما علّمنا الطلب مدفوع. راجعها في لوحة طويق باي.",
  cancelled: "العميل دفع طلب ملغي. قرر: ترجع له المبلغ من لوحة طويق باي، أو ترجّع الطلب.",
  gone: "وصلت دفعة لطلب محذوف من الموقع. راجعها في لوحة طويق باي ورجّع المبلغ للعميل.",
};
const TOPUP_PROBLEM = {
  check: "عميل دفع عشان يشحن محفظته، لكن ما اعتمدنا تأكيد من طويق باي للحين. تأكد من الفاتورة في لوحة طويق باي، ولو لقيتها مدفوعة اضغط «تأكيد الدفع» في صفحة المدفوعات عشان ينضاف الرصيد لمحفظته.",
  wrong: "وصلت دفعة شحن محفظة ما تطابق عمليتها، وما أضفنا الرصيد. راجعها في لوحة طويق باي.",
};

export type PayProblem = keyof typeof PAY_PROBLEM;

/** Tells the owner about a payment that needs a look in Tuwaiq Pay's dashboard. */
export const mailPayCheck = (o: { orderId: string; billId: string; amount: number; why: PayProblem; topup?: boolean; listed: boolean; origin: string }) => {
  const lead = o.topup ? TOPUP_PROBLEM[["secret", "unclear", "waiting"].includes(o.why) ? "check" : "wrong"] : PAY_PROBLEM[o.why];
  return toOwner(`⚠️ دفعة تحتاج مراجعتك · ${o.orderId}`, {
    preheader: lead,
    tag: o.orderId,
    title: "دفعة تحتاج مراجعتك",
    lead,
    rows: [
      [o.topup ? "رقم الشحن" : "رقم الطلب", o.orderId],
      ["المبلغ", sar(o.amount)],
      ["رقم الفاتورة في طويق باي", o.billId],
    ],
    button: { href: o.listed ? adminLink(o.origin, o.orderId) : `${o.origin}/admin9090/payments`, label: "افتح لوحة التحكم" },
    en: { title: "A payment needs your review", lead: `Check bill ${o.billId} for ${o.topup ? "wallet top-up" : "order"} ${o.orderId} in the Tuwaiq Pay dashboard.` },
  });
};

/* ---------------- chat messages ---------------- */

export async function mailMessage(o: { order: Order; message: Message; customer: User; origin: string }) {
  const { order, message: m, customer: c, origin } = o;
  const files = m.files?.length ? `📎 ${m.files.map((f) => f.name).join("، ")}` : "";
  const text = cut([m.l?.ar ?? m.text, files].filter(Boolean).join("\n"));
  if (m.from === "team") {
    await toCustomer(c, `رسالة جديدة من نوفكس · ${order.id}`, {
      preheader: cut(text, 120),
      tag: `طلب رقم ${order.id}`,
      title: "عندك رسالة جديدة من فريق نوفكس",
      lead: `أرسل لك الفريق رسالة على طلبك «${order.brief.projectName}».`,
      quote: { label: "فريق نوفكس", text },
      button: { href: orderLink(origin, order.id), label: "رد على الرسالة" },
      en: { title: "New message from the NOVIX team", lead: m.l?.en ? cut(m.l.en, 200) : "Open your order to read it and reply." },
    });
  } else {
    await toOwner(
      `💬 رسالة من ${c.name} · ${order.id}`,
      {
        preheader: cut(text, 120),
        tag: order.id,
        title: `رسالة جديدة من ${c.name}`,
        lead: `على الطلب «${order.brief.projectName}».`,
        quote: { label: c.name, text },
        button: { href: adminLink(origin, order.id), label: "رد من لوحة التحكم" },
        en: { title: `New message from ${c.name}`, lead: `On order ${order.id}.` },
      },
      c.email,
    );
  }
}

/* ---------------- site chat ---------------- */

/** A visitor wants customer service, wrote again while nobody was looking, or left their number. */
export async function mailChatForTeam(o: { chat: SiteChat; origin: string; why: "asked" | "wrote" | "phone" }) {
  const { chat: c, origin, why } = o;
  const who = c.name ?? "زائر";
  // What they wrote since the chat was last ended.
  const since = c.messages.slice(c.messages.findLastIndex((m) => m.ended) + 1);
  const last = since
    .filter((m) => m.from === "client" && !m.stars)
    .slice(-4)
    .flatMap((m) => [m.text, m.files?.length ? `📎 ${m.files.map((f) => f.name).join("، ")}` : ""])
    .filter(Boolean)
    .join("\n");
  const say = {
    asked: { title: `${who} يبي خدمة العملاء`, lead: "حوّله لك البوت من محادثة الموقع، وينتظرك تكلمه.", en: `${c.name ?? "A visitor"} wants customer service` },
    wrote: { title: `رسالة جديدة من ${who}`, lead: "كتب لك في محادثة الموقع وينتظر ردك.", en: `New message from ${c.name ?? "a visitor"}` },
    phone: { title: `${who} ترك لك رقمه`, lead: "تقدر ترد عليه من المحادثة، أو تكلمه على جواله.", en: `${c.name ?? "A visitor"} left a number` },
  }[why];
  await toOwner(
    `💬 ${say.title}`,
    {
      preheader: cut(last, 120),
      title: say.title,
      lead: say.lead,
      quote: { label: "كتب لك", text: cut(last, 1200) },
      rows: [
        ["الاسم", c.name ?? ""],
        ["الجوال", c.phone ?? ""],
        ["الإيميل", c.email ?? ""],
      ],
      button: { href: `${origin}/admin9090/chats?id=${c.id}`, label: "رد عليه الآن" },
      en: { title: say.en, lead: "Open the chat in the dashboard to reply." },
    },
    c.email,
  );
}

export async function mailChatReply(o: { line: ChatLine; customer: User; origin: string }) {
  const { line, customer: c, origin } = o;
  const text = cut(line.l?.ar ?? line.text);
  await toCustomer(c, "رد من خدمة عملاء نوفكس", {
    preheader: cut(text, 120),
    title: "رد عليك فريق نوفكس",
    lead: "هذا رد خدمة العملاء على محادثتك في الموقع.",
    quote: { label: "فريق نوفكس", text },
    button: { href: `${origin}/?chat=1`, label: "كمّل المحادثة" },
    en: { title: "NOVIX customer service replied", lead: cut(line.l?.en ?? line.text, 200) },
  });
}

/* ---------------- contact form ---------------- */

export async function mailInquiry(o: { inquiry: Inquiry; origin: string }) {
  const { inquiry: i, origin } = o;
  await toOwner(
    `📩 استفسار جديد من ${i.name}${i.topic ? ` · ${i.topic}` : ""}`,
    {
      preheader: cut(i.message, 120),
      title: `استفسار جديد من ${i.name}`,
      lead: "وصلك استفسار من صفحة تواصل معنا. رد على هذا الإيميل ويوصل ردّك له مباشرة.",
      quote: { label: i.name, text: cut(i.message, 2000) },
      rows: [
        ["الإيميل", i.email],
        ["الشركة", i.company ?? ""],
        ["الموضوع", i.topic],
        ["الميزانية", i.budget ?? ""],
      ],
      button: { href: `${origin}/admin9090/inquiries`, label: "افتح الاستفسارات" },
      en: { title: `New inquiry from ${i.name}`, lead: "Reply to this email to answer them directly." },
    },
    i.email,
  );
}

/* ---------------- welcome ---------------- */

export async function mailWelcome(o: { user: User; origin: string }) {
  const { user: u, origin } = o;
  await toCustomer(u, `أهلاً بك في نوفكس، ${first(u.name)} 👋`, {
    preheader: "حسابك جاهز. من هنا تطلب خدمتك وتتابع مشروعك خطوة بخطوة.",
    hero: "welcome",
    title: `أهلاً ${first(u.name)}، حسابك جاهز!`,
    lead: "من حسابك تطلب خدمتك، وتتابع مشروعك خطوة بخطوة، وتكلم فريقنا مباشرة في محادثة الطلب.",
    next: {
      title: "وش نقدر نسوي لك؟",
      text: "متاجر على سلة وزد وشوبيفاي، متاجر ومواقع مخصصة من الصفر، هويات بصرية، وأتمتة لشغلك. اختر اللي يناسبك ونبدأ.",
    },
    button: { href: `${origin}/services`, label: "تصفّح الخدمات" },
    en: { title: "Welcome to NOVIX", lead: "Your account is ready. Order a service, follow your project step by step, and chat with our team." },
  });
}

/* ---------------- forgotten password ---------------- */

export const mailPasswordCode = (o: { user: User; code: string; minutes: number }) =>
  sendMail({ to: o.user.email, subject: "كود تغيير كلمة المرور 🔓", ...renderCodeEmail({ name: first(o.user.name), code: o.code, minutes: o.minutes }) });

/* ---------------- test ---------------- */

/** Sends a sample to the owner from the dashboard, to check the email setup. */
export async function mailTest(origin: string) {
  const cfg = mailConfig();
  return {
    to: cfg.notify,
    ...(await trySend({
      to: cfg.notify,
      subject: "✓ إيميلات نوفكس شغّالة",
      ...renderEmail({
        preheader: "هذا إيميل تجربة من لوحة التحكم.",
        hero: "welcome",
        title: "الإيميلات شغّالة!",
        lead: "هذا إيميل تجربة من لوحة تحكم نوفكس. من الحين يوصلك إيميل مع كل طلب جديد ودفعة ورسالة واستفسار، ويوصل عملاءك إيميل مع كل تحديث على طلباتهم.",
        rows: [
          ["يرسل من", cfg.user],
          ["التنبيهات تروح لـ", cfg.notify],
          ["ردود العملاء تروح لـ", cfg.replyTo],
        ],
        button: { href: `${origin}/admin9090`, label: "افتح لوحة التحكم" },
        en: { title: "Emails are working", lead: "This is a test from the NOVIX dashboard." },
        internal: true,
      }),
    })),
  };
}
