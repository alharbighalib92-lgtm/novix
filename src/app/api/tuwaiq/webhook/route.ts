import { flagNotice, noteNotice, settleBill, type NoticeResult, type PaidBill } from "@/server/settle";
import { signedByTuwaiq } from "@/server/tuwaiq";

/**
 * Tuwaiq Pay posts here when a bill is paid. It confirms payments already taken when the customer came
 * back, and settles those of customers who never did, so an unexpected failure answers 500 and Tuwaiq Pay sends it again.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const signed = signedByTuwaiq(req.headers, raw);
  const paid = details(raw);
  const note = (r: NoticeResult) => noteNotice(r, paid?.bill?.id).catch((err) => console.error("Tuwaiq Pay notice", (err as Error)?.name));
  if (!signed) {
    // Never taken as a payment, but a wrong secret would lose every confirmation, so the owner hears about it.
    if (paid) {
      await note("secret");
      await flagNotice(paid, "secret").catch((err) => console.error("Tuwaiq Pay notice", (err as Error)?.name));
    }
    return new Response("Unauthorized", { status: 401 });
  }
  if (!paid) {
    await note("shape");
    return Response.json({ received: true });
  }
  try {
    const result = await settleBill(paid);
    await note(result);
    return Response.json({ received: true, result });
  } catch (err) {
    console.error("Tuwaiq Pay webhook failed", (err as Error)?.name);
    await note("error");
    return new Response("Try again", { status: 500 });
  }
}

/** The payment in a notice, whether or not it's wrapped in "transactionDetails". */
function details(raw: string): PaidBill | null {
  try {
    const b = JSON.parse(raw) as { transactionDetails?: PaidBill } & PaidBill;
    const d = b?.transactionDetails ?? b;
    return d?.bill?.id ? d : null;
  } catch {
    return null;
  }
}
