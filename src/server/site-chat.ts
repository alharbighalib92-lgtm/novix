import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db, ensureSchema, getDoc, putDoc } from "./db";
import { connection, id, now } from "./util";
import { BOT_DEFAULT } from "@/lib/site-bot";
import type { BotConfig, SiteChat, User } from "@/lib/types";

/* The site chat: whose chat this browser holds, and what the bot is set to say. */

const COOKIE = "novix_chat";
const chatId = (key: string) => "ch-" + createHash("sha256").update("novix-chat:" + key).digest("hex").slice(0, 24);

/** The working hours the bot started with, still in a config saved before they became 24/7. */
const OLD_HOURS = { ar: "ودوامنا من الأحد إلى الخميس، 9 صباحاً إلى 6 مساءً", en: "We're available Sunday to Thursday, 9:00 to 18:00" };

export async function botConfig(): Promise<BotConfig> {
  const saved = await getDoc<BotConfig>(db(), "bot", "site");
  return saved ? { ...saved, replies: saved.replies.map((r) => ({ ...r, a: { ar: r.a.ar.replace(OLD_HOURS.ar, "ومتاحين 24 ساعة، كل أيام الأسبوع"), en: r.a.en.replace(OLD_HOURS.en, "We're available 24/7") } })) } : BOT_DEFAULT;
}

/** What a visitor's browser needs: the greeting and the questions to tap. */
export const publicBot = (b: BotConfig): BotConfig => ({
  on: b.on,
  hello: b.hello,
  handoff: b.handoff,
  replies: b.replies.filter((r) => r.chip).map((r) => ({ id: r.id, q: r.q, words: "", a: { ar: "", en: "" }, chip: true })),
  quick: [],
});

/** The chat this browser started, or the signed-in customer's latest one from another device. */
export async function visitorChat(me: User | null): Promise<SiteChat | null> {
  await ensureSchema();
  const key = (await cookies()).get(COOKIE)?.value;
  if (key) {
    const c = await getDoc<SiteChat>(db(), "chat", chatId(key));
    // A shared browser: a chat that belongs to an account is shown only while that account is signed in.
    if (c && (!c.userId || c.userId === me?.id)) return c;
  }
  if (!me) return null;
  const r = await db().query("select data from docs where kind = 'chat' and owner_id = $1 order by data->>'updatedAt' desc limit 1", [me.id]);
  return (r.rows[0]?.data as SiteChat) ?? null;
}

/** Gives this browser a private key for a new chat and returns the chat's id. The key itself is never stored. */
export async function newChatId() {
  const key = randomBytes(24).toString("base64url");
  (await cookies()).set(COOKIE, key, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 180 * 86400 });
  return chatId(key);
}

/** Counts one use from this connection in the current hour. Keeps a hash that changes daily, not the address. */
export async function underLimit(what: "chat" | "file" | "code" | "reset", most: number) {
  const ip = await connection();
  const day = new Date().toISOString().slice(0, 10);
  const hour = new Date().toISOString().slice(0, 13);
  const key = `chatip:${day}:${createHash("sha256").update(`${what}|${hour}|${ip}|${process.env.DATABASE_URL ?? ""}`).digest("hex").slice(0, 24)}`;
  const r = await db().query("insert into meta(key, value) values ($1, '1') on conflict (key) do update set value = (meta.value::int + 1)::text returning value::int as n", [key]);
  if (r.rows[0].n === 1) await db().query("delete from meta where key like 'chatip:%' and key not like $1", [`chatip:${day}:%`]);
  return r.rows[0].n <= most;
}
export const mayStartChat = () => underLimit("chat", 12);

/** A chat that holds only the greeting. */
export function emptyChat(chatId: string, bot: BotConfig): SiteChat {
  const at = now();
  return { id: chatId, state: "bot", answers: 0, messages: [{ id: id("c-"), from: "bot", text: bot.hello.ar, l: bot.hello, at }], createdAt: at, updatedAt: at };
}

/** The visitor's chat to put a file in, started now if they have none. Null when they've sent too many. */
export async function chatForUpload(me: User | null): Promise<SiteChat | null> {
  if (!(await underLimit("file", 40))) return null;
  const mine = await visitorChat(me);
  if (mine) return mine;
  if (!(await mayStartChat())) return null;
  const c = emptyChat(await newChatId(), await botConfig());
  await putDoc(db(), "chat", c.id, null, c);
  return c;
}
