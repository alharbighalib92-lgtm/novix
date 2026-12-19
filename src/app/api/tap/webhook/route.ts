import { settleTapCharge } from "@/server/settle";

/**
 * Tap posts the charge here after payment, which covers customers who close the tab before
 * being redirected back. Only the charge id is used: the charge is re-read from Tap.
 */
export async function POST(req: Request) {
  let id = "";
  try {
    const body = (await req.json()) as { id?: unknown; object?: unknown };
    if (typeof body.id === "string" && body.id.startsWith("chg_")) id = body.id;
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  if (!id) return new Response("Ignored", { status: 200 });
  const r = await settleTapCharge(id);
  return Response.json({ received: true, status: r.status });
}
