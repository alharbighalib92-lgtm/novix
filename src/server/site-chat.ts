import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db, ensureSchema, getDoc } from "./db";
import { BOT_DEFAULT } from "@/lib/site-bot";
import type { BotConfig, SiteChat, User } from "@/lib/types";

/* The site chat: whose chat this browser holds, and what the bot is set to say. */

const COOKIE = "novix_chat";
const chatId = (key: string) => "ch-" + createHash("sha256").update("novix-chat:" + key).digest("hex").slice(0, 24);

export async function botConfig(): Promise<BotConfig> {
  return (await getDoc<BotConfig>(db(), "bot", "site")) ?? BOT_DEFAULT;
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

/** At most 12 new chats an hour from one connection. Keeps a hash that changes daily, not the address. */
export async function mayStartChat() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? h.get("x-real-ip") ?? "").split(",")[0].trim() || "local";
  const day = new Date().toISOString().slice(0, 10);
  const hour = new Date().toISOString().slice(0, 13);
  const key = `chatip:${day}:${createHash("sha256").update(`${hour}|${ip}|${process.env.DATABASE_URL ?? ""}`).digest("hex").slice(0, 24)}`;
  const r = await db().query("insert into meta(key, value) values ($1, '1') on conflict (key) do update set value = (meta.value::int + 1)::text returning value::int as n", [key]);
  if (r.rows[0].n === 1) await db().query("delete from meta where key like 'chatip:%' and key not like $1", [`chatip:${day}:%`]);
  return r.rows[0].n <= 12;
}
