import { db, ensureSchema, listDocs, putDoc } from "./db";
import { SHORTS } from "@/lib/shorts";
import type { ShortItem } from "@/lib/types";

/** Uploaded videos are stored in the database in pieces of this size, each under Vercel's 4.5 MB body limit. */
export const CHUNK_BYTES = 3 * 1024 * 1024;
/** Largest video the dashboard accepts. */
export const MAX_SHORT_BYTES = 60 * 1024 * 1024;
/** Poster images are stored as chunk -1 of their video. */
export const POSTER_IDX = -1;

type Q = Parameters<typeof listDocs>[0];

/** The built-in videos, written to the database the first time the list is read. */
async function seed(q: Q) {
  const first = await q.query("insert into meta(key, value) values ('shorts-seeded', '1') on conflict do nothing returning key");
  if (!first.rowCount) return;
  const at = new Date().toISOString();
  for (const [i, s] of SHORTS.entries()) {
    const item: ShortItem = { ...s, src: `/shorts/${s.id}.mp4`, poster: `/shorts/${s.id}.jpg`, hidden: false, order: i, createdAt: at };
    await putDoc(q, "short", s.id, null, item);
  }
}

export async function listShorts(includeHidden: boolean): Promise<ShortItem[]> {
  await ensureSchema();
  const q = db();
  await seed(q);
  const all = await listDocs<ShortItem>(q, "short");
  return all.filter((s) => includeHidden || (!s.hidden && s.src)).sort((a, b) => a.order - b.order);
}

/** Reads bytes [start, end] of an uploaded video, fetching only the pieces that hold them. */
export async function readShortRange(id: string, start: number, end: number): Promise<Buffer> {
  const first = Math.floor(start / CHUNK_BYTES);
  const last = Math.floor(end / CHUNK_BYTES);
  const r = await db().query("select idx, data from short_chunks where short_id = $1 and idx between $2 and $3 order by idx", [id, first, last]);
  const buf = Buffer.concat(r.rows.map((x) => x.data as Buffer));
  const offset = start - first * CHUNK_BYTES;
  return buf.subarray(offset, offset + (end - start + 1));
}

export async function readPoster(id: string): Promise<Buffer | null> {
  const r = await db().query("select data from short_chunks where short_id = $1 and idx = $2", [id, POSTER_IDX]);
  return (r.rows[0]?.data as Buffer) ?? null;
}

export async function writeChunk(id: string, idx: number, data: Buffer) {
  await db().query(
    "insert into short_chunks(short_id, idx, data) values ($1, $2, $3) on conflict (short_id, idx) do update set data = excluded.data",
    [id, idx, data],
  );
}

export async function dropChunks(id: string, fromIdx = POSTER_IDX) {
  await db().query("delete from short_chunks where short_id = $1 and idx >= $2", [id, fromIdx]);
}
