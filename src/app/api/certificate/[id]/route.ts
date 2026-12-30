import { PAST_PACKAGES } from "@/lib/brand";
import { certificateFor } from "@/lib/certificate";
import type { Order, Payment, Service } from "@/lib/types";
import { currentUser } from "@/server/auth";
import { certificatePdf, certificatePng, type CertificateData } from "@/server/certificate";
import { db, ensureSchema, getDoc } from "@/server/db";
import { ownerSignature } from "@/server/signature";
import { userById } from "@/server/util";

/** The certificate of a delivered order, for its customer and the team: a picture, or with `pdf` the page to print. `print` opens the print window with it, `dl` saves it. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const none = () => new Response("Not found", { status: 404 });
  const me = await currentUser();
  if (!me) return none();
  await ensureSchema();
  // What the owner sees in the dashboard after signing.
  if (id === "sample") {
    if (me.role !== "admin") return none();
    const sample: CertificateData = { tier: "gold", at: new Date().toISOString(), customer: "اسم العميل", project: "اسم المشروع", service: "الخدمة · الباقة", orderId: "NVX-000000", signature: await ownerSignature() };
    return new Response(certificatePng(sample), { headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" } });
  }
  const order = await getDoc<Order>(db(), "order", id.slice(0, 40));
  if (!order || (order.userId !== me.id && me.role !== "admin")) return none();
  const [payment, service, customer, signature] = await Promise.all([
    getDoc<Payment>(db(), "payment", order.paymentId),
    getDoc<Service>(db(), "service", order.serviceId),
    order.userId === me.id ? me : userById(order.userId),
    ownerSignature(),
  ]);
  const earned = certificateFor(order, payment);
  if (!earned || !customer) return none();

  const pack = service?.packages.find((k) => k.id === order.packageId)?.name ?? PAST_PACKAGES[order.packageId];
  const data: CertificateData = {
    ...earned,
    customer: customer.name,
    project: order.brief.projectName,
    service: [service?.name.ar, pack?.ar].filter(Boolean).join(" · "),
    orderId: order.id,
    signature,
  };
  const q = new URL(req.url).searchParams;
  const pdf = q.has("pdf");
  const body = pdf ? certificatePdf(data, q.has("print")) : certificatePng(data);
  return new Response(body, {
    headers: {
      "Content-Type": pdf ? "application/pdf" : "image/png",
      "Content-Length": String(body.length),
      "Content-Disposition": `${q.has("dl") ? "attachment" : "inline"}; filename="NOVIX-certificate-${order.id.replace(/[^\w-]/g, "")}.${pdf ? "pdf" : "png"}"`,
      // The name on it can change, so it's asked for each time.
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
