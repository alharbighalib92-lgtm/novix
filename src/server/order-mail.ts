import type { L, Order, Package, Service, Stage, User } from "@/lib/types";
import { layout, mailConfig, sendMail } from "./mail";

const sar = (n: number) => `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })} SAR`;

const METHOD: Record<string, string> = { card: "بطاقة / Card", applepay: "Apple Pay", transfer: "تحويل بنكي / Bank transfer" };

/** New order: an alert to NOVIX and a confirmation to the customer. */
export async function mailNewOrder(o: { order: Order; service: Service; pkg: Package; customer: User; method: string; origin: string }) {
  const { order, service, pkg, customer, origin } = o;
  const rows: [string, string][] = [
    ["الطلب", order.id],
    ["الخدمة", `${service.name.ar} · ${pkg.name.ar}`],
    ["الإجمالي", sar(order.total)],
  ];
  const owner = layout({
    ar: { title: `طلب جديد ${order.id}`, lead: `${customer.name} طلب ${service.name.ar}.` },
    en: { title: `New order ${order.id}`, lead: `${customer.name} ordered ${service.name.en} (${pkg.name.en}), ${sar(order.total)}.` },
    rows: [
      ...rows,
      ["الدفع", METHOD[o.method] ?? o.method],
      ["العميل", customer.name],
      ["الإيميل", customer.email],
      ["الجوال", customer.phone ?? ""],
      ["الشركة", customer.company ?? ""],
      ["المشروع", order.brief.projectName],
      ["الوصف", order.brief.description],
      ["الروابط", order.brief.links ?? ""],
      ["الموعد", order.brief.deadline ?? ""],
    ],
    button: { href: `${origin}/admin9090/orders/${order.id}`, ar: "افتح الطلب", en: "Open order" },
  });
  const client = layout({
    ar: { title: "استلمنا طلبك", lead: `أهلاً ${first(customer.name)}، استلمنا طلبك ${order.id} وبنبدأ عليه قريب. بنرسل لك إيميل كل ما تقدّم مشروعك.` },
    en: { title: "We've received your order", lead: `Hi ${first(customer.name)}, we've received order ${order.id}. We'll email you each time your project moves forward.` },
    rows,
    button: { href: `${origin}/account/orders/${order.id}`, ar: "تابع طلبك", en: "Track your order" },
  });
  await Promise.all([
    sendMail({ to: mailConfig().notify, subject: `طلب جديد ${order.id} · ${customer.name}`, replyTo: customer.email, ...owner }),
    sendMail({ to: customer.email, subject: `استلمنا طلبك ${order.id} · NOVIX`, ...client }),
  ]);
}

/** The project moved to a new stage. */
export async function mailStage(o: { order: Order; stage: Stage; title: L; note?: string; customer: User; origin: string }) {
  const { order, customer, origin } = o;
  const m = layout({
    ar: { title: o.title.ar, lead: o.note || `طلبك ${order.id} انتقل لمرحلة جديدة. افتح طلبك تشوف التفاصيل.` },
    en: { title: o.title.en, lead: o.note || `Order ${order.id} moved to a new stage. Open your order for details.` },
    rows: [["الطلب", order.id]],
    button: { href: `${origin}/account/orders/${order.id}`, ar: "تابع طلبك", en: "Track your order" },
  });
  await sendMail({ to: customer.email, subject: `${o.title.ar} · ${order.id}`, ...m });
}

/** The order was cancelled. */
export async function mailCancelled(o: { order: Order; customer: User; origin: string }) {
  const { order, customer, origin } = o;
  const m = layout({
    ar: { title: "تم إلغاء طلبك", lead: `تم إلغاء الطلب ${order.id}. لو عندك سؤال، رد على هذا الإيميل أو كلمنا على 053 511 9090.` },
    en: { title: "Your order was cancelled", lead: `Order ${order.id} was cancelled. Questions? Reply to this email or call 053 511 9090.` },
    rows: [["الطلب", order.id]],
    button: { href: `${origin}/account/orders/${order.id}`, ar: "افتح الطلب", en: "Open order" },
  });
  await sendMail({ to: customer.email, subject: `تم إلغاء طلبك ${order.id} · NOVIX`, ...m });
}

function first(name: string) {
  return name.split(/\s+/)[0] || name;
}
