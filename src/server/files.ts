import { randomBytes } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import type { PoolClient } from "pg";
import { db, ensureSchema, getDoc, putDoc, tx } from "./db";
import { chatForUpload, visitorChat } from "./site-chat";
import type { FileRef, Order } from "@/lib/types";
import type { SessionUser as User } from "./auth";

/** Largest file a chat upload accepts. Vercel Functions take request bodies up to 4.5 MB. */
export const MAX_FILE_BYTES = 4 * 1024 * 1024;

const EXT_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain",
  csv: "text/csv",
  zip: "application/zip",
  ai: "application/postscript",
  eps: "application/postscript",
  psd: "image/vnd.adobe.photoshop",
  fig: "application/octet-stream",
  mp4: "video/mp4",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  ttf: "font/ttf",
  otf: "font/otf",
  woff2: "font/woff2",
};

/** Images the browser may show inline. SVG is excluded: it can carry scripts. */
export const INLINE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "application/pdf"]);

export function typeFor(name: string): string | null {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  return EXT_TYPES[ext] ?? null;
}

export type StoredFile = FileRef & {
  /** Empty for a site chat file, which has `chatId` instead. */
  orderId: string;
  chatId?: string;
  ownerId: string;
  uploadedBy: string;
  store: "blob" | "db";
  pathname?: string;
  attached: boolean;
  at: string;
};

const blobEnabled = () => !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

function cleanName(name: string) {
  const base = name.replace(/[\\/\u0000-\u001f]/g, "").trim().slice(-120);
  return base || "file";
}

/** Saves an uploaded file for an order the user may access. */
export async function saveFile(me: User, orderId: string, file: File): Promise<FileRef> {
  await ensureSchema();
  const order = await getDoc<Order>(db(), "order", orderId);
  if (!order || (me.role !== "admin" && order.userId !== me.id)) throw new Error("not-found");
  return store(file, `orders/${order.id}`, { orderId: order.id, ownerId: order.userId, uploadedBy: me.id });
}

/** Files one site chat may hold. */
const CHAT_FILES = 40;

/** Saves a file a visitor picked in the site chat. It starts the chat if they haven't written yet. */
export async function saveChatFile(me: User | null, file: File): Promise<FileRef> {
  await ensureSchema();
  const chat = await chatForUpload(me);
  if (!chat) throw new Error("many");
  const held = await db().query("select count(*)::int as n from docs where kind = 'file' and data->>'chatId' = $1", [chat.id]);
  if (held.rows[0].n >= CHAT_FILES) throw new Error("many");
  await dropUnsent();
  return store(file, `chats/${chat.id}`, { orderId: "", chatId: chat.id, ownerId: chat.userId ?? "", uploadedBy: chat.id });
}

/** Clears site chat files that were picked over a day ago and never sent. */
async function dropUnsent() {
  const old = `kind = 'file' and data ? 'chatId' and data->>'attached' = 'false' and data->>'at' < $1`;
  const before = new Date(Date.now() - 864e5).toISOString();
  await deleteBlobs(await tx((q) => dropFiles(q, old, before)));
}

async function store(file: File, folder: string, of: Pick<StoredFile, "orderId" | "chatId" | "ownerId" | "uploadedBy">): Promise<FileRef> {
  if (file.size <= 0) throw new Error("empty");
  if (file.size > MAX_FILE_BYTES) throw new Error("too-large");
  const name = cleanName(file.name);
  const type = typeFor(name);
  if (!type) throw new Error("type");

  const id = "f-" + randomBytes(9).toString("hex");
  const bytes = Buffer.from(await file.arrayBuffer());
  let where: StoredFile["store"] = "db";
  let pathname: string | undefined;
  if (blobEnabled()) {
    const r = await put(`${folder}/${id}-${name}`, bytes, { access: "private", contentType: type, addRandomSuffix: false });
    where = "blob";
    pathname = r.pathname;
  } else {
    await db().query("insert into file_data (id, data) values ($1, $2)", [id, bytes]);
  }
  const rec: StoredFile = { id, name, type, size: file.size, ...of, store: where, pathname, attached: false, at: new Date().toISOString() };
  await putDoc(db(), "file", id, of.ownerId || null, rec);
  return { id, name, type, size: file.size };
}

/** Reads a file the user may access, or null. */
export async function readFile(me: User | null, id: string): Promise<{ meta: StoredFile; body: ReadableStream | Buffer } | null> {
  if (!/^f-[a-f0-9]{18}$/.test(id)) return null;
  await ensureSchema();
  const meta = await getDoc<StoredFile>(db(), "file", id);
  if (!meta) return null;
  const mine = meta.chatId ? (await visitorChat(me))?.id === meta.chatId : meta.ownerId === me?.id;
  if (!mine && me?.role !== "admin") return null;
  if (meta.store === "blob" && meta.pathname) {
    const r = await get(meta.pathname, { access: "private" });
    if (!r || r.statusCode !== 200 || !r.stream) return null;
    return { meta, body: r.stream };
  }
  const row = await db().query<{ data: Buffer }>("select data from file_data where id = $1", [id]);
  if (!row.rows[0]) return null;
  return { meta, body: row.rows[0].data };
}

/** Removes every file shared in an order. Database rows go inside the caller's transaction; returns blob paths to delete after it commits. */
export const dropOrderFiles = (q: Pick<PoolClient, "query">, orderId: string) => dropFiles(q, "kind = 'file' and data->>'orderId' = $1", orderId);
/** The same for a site chat. */
export const dropChatFiles = (q: Pick<PoolClient, "query">, chatId: string) => dropFiles(q, "kind = 'file' and data->>'chatId' = $1", chatId);

async function dropFiles(q: Pick<PoolClient, "query">, where: string, value: string): Promise<string[]> {
  const r = await q.query<{ id: string; data: StoredFile }>(`select id, data from docs where ${where}`, [value]);
  const ids = r.rows.map((x) => x.id);
  if (ids.length) {
    await q.query("delete from file_data where id = any($1::text[])", [ids]);
    await q.query("delete from docs where kind = 'file' and id = any($1::text[])", [ids]);
  }
  return r.rows.filter((x) => x.data.store === "blob" && x.data.pathname).map((x) => x.data.pathname!);
}

/** Deletes stored blobs; a failure only leaves an orphan file behind. */
export async function deleteBlobs(paths: string[]) {
  if (!paths.length || !blobEnabled()) return;
  try {
    await del(paths);
  } catch (e) {
    console.error("blob delete failed:", e instanceof Error ? e.message : e);
  }
}
