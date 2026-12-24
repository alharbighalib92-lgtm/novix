import { currentUser } from "@/server/auth";
import { saveChatFile, saveFile } from "@/server/files";

/** Uploads one chat file. Body: multipart form with `file`, and `orderId` or, for the site chat, `chat`. */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) return Response.json({ error: "origin" }, { status: 403 });

  const me = await currentUser();
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "too-large" }, { status: 413 });
  }
  const orderId = form.get("orderId");
  const file = form.get("file");
  const site = form.has("chat");
  if (!site && !me) return Response.json({ error: "auth" }, { status: 401 });
  if ((!site && typeof orderId !== "string") || !(file instanceof File)) return Response.json({ error: "invalid" }, { status: 400 });

  try {
    const ref = site ? await saveChatFile(me, file) : await saveFile(me!, String(orderId).slice(0, 40), file);
    return Response.json(ref);
  } catch (e) {
    const code = e instanceof Error ? e.message : "";
    const status = code === "not-found" ? 404 : code === "too-large" ? 413 : code === "type" || code === "empty" ? 415 : code === "many" ? 429 : 500;
    if (status === 500) console.error("file upload failed", e);
    return Response.json({ error: status === 500 ? "failed" : code }, { status });
  }
}
