import { currentUser } from "@/server/auth";
import { ensureSchema } from "@/server/db";
import { CHUNK_BYTES, MAX_SHORT_BYTES, POSTER_IDX, dropChunks, writeChunk } from "@/server/shorts";

/**
 * Dashboard upload of a Shorts video, one piece at a time (each under Vercel's body limit).
 * Form: `id`, `idx` (0, 1, 2… for the video, -1 for the poster image) and `file`.
 */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) return Response.json({ error: "origin" }, { status: 403 });
  const me = await currentUser();
  if (!me || me.role !== "admin") return Response.json({ error: "auth" }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "too-large" }, { status: 413 });
  }
  const id = form.get("id");
  const idx = Number(form.get("idx"));
  const file = form.get("file");
  if (typeof id !== "string" || !/^[a-z0-9-]{3,40}$/.test(id) || !Number.isInteger(idx) || !(file instanceof Blob)) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const last = Math.ceil(MAX_SHORT_BYTES / CHUNK_BYTES) - 1;
  if (idx < POSTER_IDX || idx > last || file.size === 0 || file.size > CHUNK_BYTES) return Response.json({ error: "invalid" }, { status: 400 });

  await ensureSchema();
  // A new first piece replaces whatever video was stored under this id before.
  if (idx === 0) await dropChunks(id, 0);
  await writeChunk(id, idx, Buffer.from(await file.arrayBuffer()));
  return Response.json({ ok: true });
}
