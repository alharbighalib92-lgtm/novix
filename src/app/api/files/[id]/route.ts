import { currentUser } from "@/server/auth";
import { INLINE_TYPES, readFile } from "@/server/files";

/** Serves a chat file to the order's customer and to the team only. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await currentUser();
  if (!me) return new Response("Not found", { status: 404 });
  const file = await readFile(me, id);
  if (!file) return new Response("Not found", { status: 404 });

  const download = new URL(req.url).searchParams.has("dl") || !INLINE_TYPES.has(file.meta.type);
  const name = encodeURIComponent(file.meta.name);
  const body: BodyInit = Buffer.isBuffer(file.body) ? new Uint8Array(file.body) : (file.body as ReadableStream);
  return new Response(body, {
    headers: {
      "Content-Type": file.meta.type,
      "Content-Length": String(file.meta.size),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${name}`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
    },
  });
}
