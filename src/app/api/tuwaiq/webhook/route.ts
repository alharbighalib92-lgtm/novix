import { flagNotice, settleBill, type PaidBill } from "@/server/settle";
import { signedByTuwaiq } from "@/server/tuwaiq";

/**
 * Tuwaiq Pay posts here when a bill is paid. This is the only confirmation of a payment, so an
 * unexpected failure answers 500 and Tuwaiq Pay sends it again.
 */
export async function POST(req: Request) {
  const signed = signedByTuwaiq(req.headers);
  const body = (await req.json().catch(() => null)) as { transactionDetails?: PaidBill } | null;
  if (!signed) {
    // Never taken as a payment, but a wrong secret would lose every confirmation, so the owner hears about it.
    await flagNotice(body?.transactionDetails, "secret").catch((err) => console.error("Tuwaiq Pay notice", (err as Error)?.name));
    return new Response("Unauthorized", { status: 401 });
  }
  if (!body?.transactionDetails) return Response.json({ received: true });
  try {
    return Response.json({ received: true, result: await settleBill(body.transactionDetails) });
  } catch (err) {
    console.error("Tuwaiq Pay webhook failed", (err as Error)?.name);
    return new Response("Try again", { status: 500 });
  }
}
