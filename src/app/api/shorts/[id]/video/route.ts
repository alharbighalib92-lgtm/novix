import { db, ensureSchema, getDoc } from "@/server/db";
import { readShortRange } from "@/server/shorts";
import type { ShortItem } from "@/lib/types";

const MAX_SLICE = 2 * 1024 * 1024;

/** Streams an uploaded Shorts video with byte ranges, so players can seek and start fast. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await ensureSchema();
  const s = await getDoc<ShortItem>(db(), "short", id);
  if (!s || !s.size) return new Response("Not found", { status: 404 });
  const size = s.size;
  const head = { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=86400" };

  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  let start = 0;
  let end = Math.min(size, MAX_SLICE) - 1;
  if (m) {
    if (m[1] === "") {
      start = Math.max(0, size - Number(m[2]));
      end = size - 1;
    } else {
      start = Number(m[1]);
      end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    }
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  end = Math.min(end, start + MAX_SLICE - 1);
  const body = await readShortRange(id, start, end);
  return new Response(new Uint8Array(body), {
    status: 206,
    headers: { ...head, "Content-Length": String(body.length), "Content-Range": `bytes ${start}-${start + body.length - 1}/${size}` },
  });
}
