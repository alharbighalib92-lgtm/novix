"use server";

import { after } from "next/server";
import { currentUser, requireAdmin } from "./auth";
import { deleteBlobs, dropChatFiles, type StoredFile } from "./files";
import { db, deleteDoc, ensureSchema, getDoc, listDocs, putDoc, tx } from "./db";
import { mailChatForTeam, mailChatReply } from "./order-mail";
import { botConfig, emptyChat, mayStartChat, newChatId, visitorChat } from "./site-chat";
import { tuwaiqConfig } from "./tuwaiq";
import { id, mailGate, now, opt, siteOrigin, str, userById } from "./util";
import { answer, ANSWERS_BEFORE_TEAM, rateDue } from "@/lib/site-bot";
import type { BotConfig, ChatLine, FileRef, L, Service, SiteChat } from "@/lib/types";

const KEEP = 400;
const ENDED: L = { ar: "انتهت المحادثة", en: "Chat ended" };
const PER_MINUTE = 15;
/** Someone who read the chat this recently is looking at it, so they get no email. */
const HERE_MS = 60_000;
const away = (seen: string | undefined) => !seen || Date.now() - new Date(seen).getTime() > HERE_MS;

/* ---------------- the visitor ---------------- */

/** One message from the visitor, and the bot's prepared answer while it still has the chat. */
export async function sendChat(input: { text: string; pick?: string; files?: string[] }): Promise<{ chat: SiteChat } | { error: "slow" }> {
  await ensureSchema();
  const ids = Array.isArray(input?.files) ? input.files.slice(0, 10) : [];
  const text = str(input?.text, 1000, !ids.length);
  const pick = opt(input?.pick, 60);
  const me = await currentUser();
  const mine = await visitorChat(me);
  if (!mine && !(await mayStartChat())) return { error: "slow" };
  const [bot, services] = await Promise.all([botConfig(), listDocs<Service>(db(), "service")]);
  const chatId = mine?.id ?? (await newChatId());

  const r = await tx(async (q) => {
    const c = (await getDoc<SiteChat>(q, "chat", chatId, true)) ?? emptyChat(chatId, bot);
    const at = now();
    const minuteAgo = new Date(Date.now() - 60_000).toISOString();
    if (c.messages.filter((m) => m.from === "client" && m.at > minuteAgo).length >= PER_MINUTE) return { error: "slow" as const };

    // Only files picked in this chat, and not already sent.
    const files: FileRef[] = [];
    for (const fid of ids) {
      const f = await getDoc<StoredFile>(q, "file", str(fid, 40, true), true);
      if (!f || f.chatId !== c.id || f.attached) throw new Error("Invalid file");
      await putDoc(q, "file", f.id, f.ownerId || null, { ...f, attached: true });
      files.push({ id: f.id, name: f.name, type: f.type, size: f.size });
    }
    const lines: ChatLine[] = [{ id: id("c-"), from: "client", text, ...(files.length ? { files } : {}), at }];
    let { state, answers } = c;
    // Writing in an ended chat starts again with the bot.
    if (state === "closed") [state, answers] = ["bot", 0];
    let handed = false;
    if (state === "bot") {
      const botSays = (l: Pick<ChatLine, "text" | "l" | "link">) => lines.push({ id: id("c-"), from: "bot", ...l, at: now() });
      // The bot can't open a file, so a person takes it.
      const a = bot.on && !files.length ? answer(text, pick, bot, { services, online: tuwaiqConfig().enabled }) : null;
      if (a) {
        botSays(a.line);
        if (!a.small) answers++;
      }
      if (!a || (!a.small && answers >= ANSWERS_BEFORE_TEAM)) {
        botSays({ text: bot.handoff.ar, l: bot.handoff });
        state = "human";
        handed = true;
      }
    }
    const owner = c.userId ?? me?.id;
    const next: SiteChat = {
      ...c,
      ...(me && !c.userId ? { userId: me.id, name: me.name, email: me.email, phone: me.phone ?? c.phone } : {}),
      state,
      answers,
      messages: [...c.messages, ...lines].slice(-KEEP),
      seen: { ...c.seen, client: now() },
      updatedAt: now(),
    };
    await putDoc(q, "chat", c.id, owner ?? null, next);
    return { chat: next, handed };
  });
  if (!("chat" in r) || !r.chat) return { error: "slow" };
  const { chat, handed } = r;
  if (chat.state === "human") {
    // The handover itself is always emailed. Later messages are, at most every 10 minutes, while nobody is looking.
    const due = (handed || away(chat.seen?.team)) && (await mailGate(`mail:chat:${chat.id}`, handed ? 0 : 10));
    if (due) {
      const origin = await siteOrigin();
      after(() => mailChatForTeam({ chat, origin, why: handed ? "asked" : "wrote" }));
    }
  }
  return { chat };
}

/** The visitor rates customer service after the team ends the chat, with a few words if they like. */
export async function rateChat(input: { stars: number; note?: string }): Promise<SiteChat> {
  const stars = Math.round(Number(input?.stars));
  if (!(stars >= 1 && stars <= 5)) throw new Error("Invalid rating");
  const note = str(input?.note, 1000);
  const mine = await visitorChat(await currentUser());
  if (!mine) throw new Error("Not found");
  const chat = await change(mine.id, (c) => {
    if (!rateDue(c)) return c;
    const at = now();
    return { ...c, messages: [...c.messages, { id: id("c-"), from: "client" as const, text: note, stars, at }].slice(-KEEP), seen: { ...c.seen, client: at }, updatedAt: at };
  });
  return chat!;
}

/** A guest leaves a name and number so the team can reach them after they close the page. */
export async function saveChatContact(input: { name: string; phone: string }): Promise<{ chat: SiteChat } | { error: "phone" }> {
  const name = str(input?.name, 80, true);
  const phone = str(input?.phone, 24).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[\s()-]/g, "");
  if (!/^\+?\d{8,15}$/.test(phone)) return { error: "phone" };
  const mine = await visitorChat(await currentUser());
  if (!mine) throw new Error("Not found");
  const chat = await change(mine.id, (c) => ({ ...c, name, phone }));
  if (chat && (mine.phone !== phone || mine.name !== name) && (await mailGate(`mail:chatphone:${chat.id}`, 5))) {
    const origin = await siteOrigin();
    after(() => mailChatForTeam({ chat, origin, why: "phone" }));
  }
  return { chat: chat! };
}

export async function seenChat(): Promise<void> {
  const mine = await visitorChat(await currentUser());
  if (mine) await markSeen(mine.id, "client");
}

/* ---------------- the team ---------------- */

const change = (chatId: string, fn: (c: SiteChat) => SiteChat | null) =>
  tx(async (q) => {
    const c = await getDoc<SiteChat>(q, "chat", chatId, true);
    const next = c && fn(c);
    if (next) await putDoc(q, "chat", next.id, next.userId ?? null, next);
    return next;
  });

const markSeen = (chatId: string, side: "client" | "team") =>
  db().query(
    `update docs set data = jsonb_set(data, '{seen}', coalesce(data->'seen', '{}'::jsonb) || jsonb_build_object($2::text, $3::text)) where kind = 'chat' and id = $1`,
    [chatId, side, now()],
  );

export async function seenChatByTeam(chatId: string): Promise<void> {
  await requireAdmin();
  await markSeen(str(chatId, 60, true), "team");
}

/** A reply from the dashboard. It takes the chat from the bot if the bot still has it. */
export async function replyChat(chatId: string, text: string, l?: L): Promise<SiteChat> {
  await requireAdmin();
  const body = str(text, 2000, true);
  const both = l && typeof l === "object" ? { ar: str(l.ar, 2000, true), en: str(l.en, 2000, true) } : undefined;
  const at = now();
  const line: ChatLine = { id: id("c-"), from: "team", text: body, ...(both ? { l: both } : {}), at };
  const chat = await change(str(chatId, 60, true), (c) => ({ ...c, state: "human", messages: [...c.messages, line].slice(-KEEP), seen: { ...c.seen, team: at }, updatedAt: at }));
  if (!chat) throw new Error("Not found");
  if (chat.userId && away(chat.seen?.client) && (await mailGate(`mail:chatreply:${chat.id}`, 10))) {
    const origin = await siteOrigin();
    after(async () => {
      const customer = await userById(chat.userId!);
      if (customer) await mailChatReply({ line, customer, origin });
    });
  }
  return chat;
}

/** Ends the chat and asks the visitor to rate it. */
export async function closeChat(chatId: string): Promise<SiteChat> {
  await requireAdmin();
  const chat = await change(str(chatId, 60, true), (c) => {
    if (c.state === "closed") return c;
    const at = now();
    const line: ChatLine = { id: id("c-"), from: "team", text: ENDED.ar, l: ENDED, ended: true, at };
    return { ...c, state: "closed", answers: 0, messages: [...c.messages, line].slice(-KEEP), seen: { ...c.seen, team: at }, updatedAt: at };
  });
  if (!chat) throw new Error("Not found");
  return chat;
}

export async function deleteChat(chatId: string): Promise<void> {
  await requireAdmin();
  const cid = str(chatId, 60, true);
  const blobs = await tx(async (q) => {
    const paths = await dropChatFiles(q, cid);
    await deleteDoc(q, "chat", cid);
    return paths;
  });
  await deleteBlobs(blobs);
}

/** Saves the owner's wording. A line written in one language is used for both. */
export async function saveBot(b: BotConfig): Promise<BotConfig> {
  await requireAdmin();
  const both = (l: L | undefined, max: number): L => {
    const ar = str(l?.ar, max), en = str(l?.en, max);
    return { ar: ar || en, en: en || ar };
  };
  const current = await botConfig();
  const hello = both(b?.hello, 500), handoff = both(b?.handoff, 500);
  const next: BotConfig = {
    on: b?.on !== false,
    hello: hello.ar ? hello : current.hello,
    handoff: handoff.ar ? handoff : current.handoff,
    replies: (Array.isArray(b?.replies) ? b.replies : [])
      .slice(0, 60)
      .map((r) => {
        const old = current.replies.find((x) => x.id === r.id);
        return {
          id: /^[\w-]{1,40}$/.test(r.id) ? r.id : id("r-"),
          q: both(r.q, 120),
          words: str(r.words, 1000),
          a: both(r.a, 1500),
          chip: r.chip === true,
          ...(old?.link ? { link: old.link } : {}),
          ...(old?.rank ? { rank: old.rank } : {}),
        };
      })
      .filter((r) => r.q.ar && r.a.ar),
    quick: (Array.isArray(b?.quick) ? b.quick : []).slice(0, 40).map((x) => both(x, 600)).filter((x) => x.ar),
  };
  await putDoc(db(), "bot", "site", null, next);
  return next;
}
