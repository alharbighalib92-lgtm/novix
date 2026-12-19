import { currentUser } from "@/server/auth";
import { saveFile } from "@/server/files";

/** Uploads one chat file for an order. Body: multipart form with `orderId` and `file`. */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) return Response.json({ error: "origin" }, { status: 403 });

  const me = await currentUser();
  if (!me) return Response.json({ error: "auth" }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "too-large" }, { status: 413 });
  }
  const orderId = form.get("orderId");
  const file = form.get("file");
  if (typeof orderId !== "string" || !(file instanceof File)) return Response.json({ error: "invalid" }, { status: 400 });

  try {
    const ref = await saveFile(me, orderId.slice(0, 40), file);
    return Response.json(ref);
  } catch (e) {
    const code = e instanceof Error ? e.message : "";
    const status = code === "not-found" ? 404 : code === "too-large" ? 413 : code === "type" || code === "empty" ? 415 : 500;
    if (status === 500) console.error("file upload failed", e);
    return Response.json({ error: status === 500 ? "failed" : code }, { status });
  }
}
