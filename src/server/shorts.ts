import { db, ensureSchema, listDocs, putDoc, tx } from "./db";
import { SHORTS } from "@/lib/shorts";
import type { ShortItem } from "@/lib/types";

/** Uploaded videos are stored in the database in pieces of this size, each under Vercel's 4.5 MB body limit. */
export const CHUNK_BYTES = 3 * 1024 * 1024;
/** Largest video the dashboard accepts. */
export const MAX_SHORT_BYTES = 60 * 1024 * 1024;
/** Poster images are stored as chunk -1 of their video. */
export const POSTER_IDX = -1;

/** Built-in videos added after the first release. Each is put at the top of an existing feed once, so deleting it in the dashboard sticks. */
const ADDED = ["store-ad"];
let seeded = false;

const builtIn = (s: (typeof SHORTS)[number], order: number): ShortItem => ({
  ...s,
  src: `/shorts/${s.id}.mp4`,
  poster: `/shorts/${s.id}.jpg`,
  hidden: false,
  order,
  createdAt: new Date().toISOString(),
});

/** The built-in videos, written to the database the first time the list is read. */
async function seed() {
  if (seeded) return;
  await tx(async (q) => {
    const claim = async (key: string) => !!(await q.query("insert into meta(key, value) values ($1, '1') on conflict do nothing returning key", [key])).rowCount;
    const fresh = await claim("shorts-seeded");
    if (fresh) for (const [i, s] of SHORTS.entries()) await putDoc(q, "short", s.id, null, builtIn(s, i));
    for (const id of ADDED) {
      const s = SHORTS.find((x) => x.id === id);
      if (!(await claim(`short-added:${id}`)) || fresh || !s) continue;
      const orders = (await listDocs<ShortItem>(q, "short")).map((x) => x.order);
      await putDoc(q, "short", id, null, builtIn(s, Math.min(0, ...orders) - 1));
    }
  });
  seeded = true;
}

export async function listShorts(includeHidden: boolean): Promise<ShortItem[]> {
  await ensureSchema();
  const q = db();
  await seed();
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
