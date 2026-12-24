"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Loader2, Mail, MessagesSquare, Phone, Send, Star, Trash2 } from "lucide-react";
import { AdminHead } from "@/components/admin/shell";
import { BotEditor } from "@/components/admin/bot-editor";
import { ChatLines, Stars } from "@/components/chat/thread";
import { useStick } from "@/components/chat/use-stick";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { closeChat, deleteChat, replyChat, seenChatByTeam } from "@/server/chat-actions";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { chatStarted, chatUnread, needsTeam, newRating } from "@/lib/site-bot";
import { cx } from "@/lib/format";
import type { L, SiteChat } from "@/lib/types";

const POLL_MS = 5000;
const put = (c: SiteChat) => useStore.setState((s) => ({ chats: s.chats.map((x) => (x.id === c.id ? c : x)) }));
/** Saudi mobile numbers as WhatsApp wants them: 05… becomes 9665…. */
const wa = (phone: string) => phone.replace(/\D/g, "").replace(/^00/, "").replace(/^0?5(?=\d{8}$)/, "9665");

/** Chats that want the owner's eye come first. */
const top = (c: SiteChat) => Number(needsTeam(c) || newRating(c));

export default function Chats() {
  const { a, p, d } = useT();
  const all = useStore((s) => s.chats);
  const chats = useMemo(() => all.filter(chatStarted), [all]);
  const ratings = useMemo(() => chats.flatMap((c) => c.messages.flatMap((m) => m.stars ?? [])), [chats]);
  const [tab, setTab] = useState<"chats" | "bot">("chats");
  const [id, setId] = useState<string | null>(() => new URLSearchParams(window.location.search).get("id"));
  const sorted = useMemo(() => [...chats].sort((x, y) => top(y) - top(x) || y.updatedAt.localeCompare(x.updatedAt)), [chats]);
  const open = chats.find((c) => c.id === id);
  const name = (c: SiteChat) => c.name ?? `${a("guest")} ${c.id.slice(-4)}`;

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/chat?all=1")
        .then((r) => (r.ok ? r.json() : null))
        .then((r) => {
          if (!r) return;
          // A reply sent while this was on its way stays.
          const cur = new Map(useStore.getState().chats.map((c) => [c.id, c]));
          useStore.setState({ chats: (r.chats as SiteChat[]).map((c) => ((cur.get(c.id)?.updatedAt ?? "") > c.updatedAt ? cur.get(c.id)! : c)) });
        })
        .catch(() => {});
    };
    const iv = setInterval(tick, POLL_MS);
    return () => clearInterval(iv);
  }, []);

  return (
    <>
      <AdminHead title={a("chats")} sub={a("chatsLead")}>
        {ratings.length > 0 && (
          <p className="inline-flex items-center gap-1.5 text-[14.5px]">
            <Star size={17} className="fill-violet text-violet" aria-hidden="true" />
            <span className="font-semibold">{a("ratingOf").replace("{n}", (ratings.reduce((x, y) => x + y, 0) / ratings.length).toFixed(1).replace(".0", ""))}</span>
            <span className="text-graphite">{a("ratingCount").replace("{n}", String(ratings.length))}</span>
          </p>
        )}
        <div className="flex gap-1 rounded-full bg-paper/80 p-1 ring-1 ring-line">
          {(["chats", "bot"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={cx("h-10 rounded-full px-4 text-[14px] transition-colors", tab === k ? "bg-ink text-paper" : "text-graphite hover:text-ink")}>
              {a(k === "chats" ? "chats" : "botTab")}
            </button>
          ))}
        </div>
      </AdminHead>
      {tab === "bot" ? (
        <BotEditor />
      ) : !chats.length ? (
        <div className="rounded-[26px] glass p-10 text-center">
          <MessagesSquare size={28} className="mx-auto text-violet" />
          <p className="mt-3 font-medium">{a("noChats")}</p>
          <p className="mt-1 text-[14.5px] text-graphite">{a("noChatsD")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(270px,340px)_1fr]">
          <ul className={cx("flex max-h-[calc(100dvh-190px)] min-h-[420px] flex-col gap-1 overflow-y-auto rounded-[26px] glass p-2", open && "max-lg:hidden")}>
            {sorted.map((c) => {
              const last = c.messages.at(-1);
              const n = c.state === "human" ? chatUnread(c, "team") : 0;
              const text = last ? (last.l ? p(last.l) : last.text) || last.files?.map((f) => `📎 ${f.name}`).join("، ") : "";
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => setId(c.id)} aria-current={c.id === id || undefined} className={cx("w-full rounded-[20px] px-4 py-3 text-start transition-colors", c.id === id ? "bg-lav-2" : "hover:bg-lav")}>
                    <span className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate font-medium">{name(c)}</span>
                      {n > 0 && <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-violet px-1.5 text-[11.5px] font-medium text-paper">{n}<span className="sr-only"> {a("waitingYou")}</span></span>}
                    </span>
                    <span className="mt-0.5 block truncate text-[13.5px] text-graphite">{last?.stars ? <span className="inline-flex max-w-full items-center gap-2 align-middle"><Stars n={last.stars} size={14} /> <span className="truncate">{text}</span></span> : text}</span>
                    <span className="mt-1.5 flex items-center justify-between gap-2">
                      <State chat={c} />
                      <span className="num text-[12px] text-graphite">{d(c.updatedAt, true)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {open ? <Thread key={open.id} chat={open} name={name(open)} onBack={() => setId(null)} /> : (
            <div className="hidden place-items-center rounded-[26px] glass p-10 text-center text-graphite lg:grid">{a("pickChat")}</div>
          )}
        </div>
      )}
    </>
  );
}

function State({ chat }: { chat: SiteChat }) {
  const { a } = useT();
  if (newRating(chat)) return <Badge tone="violet">{a("newRating")}</Badge>;
  if (chat.state === "closed") return <Badge>{a("chatClosed")}</Badge>;
  if (chat.state === "bot") return <Badge tone="violet">{a("chatBot")}</Badge>;
  return needsTeam(chat) || chat.messages.at(-1)?.from !== "team" ? <Badge tone="warn">{a("waitingYou")}</Badge> : <Badge tone="ok">{a("chatReplied")}</Badge>;
}

function Thread({ chat, name, onBack }: { chat: SiteChat; name: string; onBack: () => void }) {
  const { a, p, t } = useT();
  const quick = useStore((s) => s.bot.quick);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const [asking, setAsking] = useState(false);
  const { go, props: thread } = useStick();
  const unread = chatUnread(chat, "team");

  useEffect(() => {
    go("auto");
  }, [chat.messages.length, go]);

  useEffect(() => {
    if (!unread) return;
    const cur = useStore.getState().chats.find((c) => c.id === chat.id);
    if (cur) put({ ...cur, seen: { ...cur.seen, team: new Date().toISOString() } });
    seenChatByTeam(chat.id).catch(() => {});
  }, [unread, chat.id]);

  const act = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setErr(false);
    try {
      await fn();
    } catch {
      setErr(true);
    }
    setBusy(false);
  };
  const send = (body: string, l?: L) =>
    act(async () => {
      if (!body.trim()) return;
      put(await replyChat(chat.id, body.trim(), l));
      if (!l) setText("");
    });
  const remove = () =>
    act(async () => {
      await deleteChat(chat.id);
      useStore.setState((s) => ({ chats: s.chats.filter((c) => c.id !== chat.id) }));
    });

  return (
    <section className="flex min-w-0 flex-col overflow-hidden max-lg:fixed max-lg:inset-0 max-lg:z-50 max-lg:h-dvh max-lg:!rounded-none max-lg:!bg-paper glass rounded-[26px] lg:h-[calc(100dvh-190px)] lg:min-h-[520px]" aria-label={name}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-5 py-4">
        <button type="button" onClick={onBack} aria-label={a("chats")} className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-line lg:hidden"><ArrowRight size={17} className="rotate-180 flip-rtl" /></button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{name}</p>
          <p className="truncate text-[13px] text-graphite">{chat.phone || chat.email ? <span className="num" dir="ltr">{[chat.phone, chat.email].filter(Boolean).join("  ")}</span> : a("noContact")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {chat.phone && <a href={`https://wa.me/${wa(chat.phone)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm ring-1 ring-line hover:bg-lav"><Phone size={15} /> <span className="max-sm:sr-only">{a("whatsapp")}</span></a>}
          {chat.email && <a href={`mailto:${chat.email}`} aria-label={chat.email} className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-line hover:bg-lav"><Mail size={15} /></a>}
          {chat.state !== "closed" && <Button size="sm" variant="outline" disabled={busy} onClick={() => act(async () => void put(await closeChat(chat.id)))}><span className="max-sm:hidden">{a("endChat")}</span><span className="sm:hidden">{a("endShort")}</span></Button>}
          <button type="button" onClick={() => setAsking(true)} aria-label={a("deleteChat")} className="grid h-9 w-9 place-items-center rounded-full text-bad ring-1 ring-line hover:bg-bad/8"><Trash2 size={15} /></button>
        </div>
      </header>
      {asking && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-bad/5 px-5 py-3 text-[14.5px]">
          <p className="flex-1">{a("deleteChatAsk")}</p>
          <Button size="sm" variant="danger" disabled={busy} onClick={remove}>{a("deleteYes")}</Button>
          <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>{a("keepIt")}</Button>
        </div>
      )}
      <div {...thread} className="flex flex-1 flex-col gap-1.5 overflow-y-auto bg-mist/60 px-5 py-5" role="log" aria-label={name}>
        <ChatLines lines={chat.messages} side="team" clientName={name} />
      </div>
      {chat.state === "bot" && <p className="border-t border-line px-5 pt-3 text-[13.5px] text-graphite">{a("botHasIt")}</p>}
      <div className={cx("max-lg:flex-nowrap max-lg:overflow-x-auto flex max-h-[124px] flex-wrap gap-2 overflow-y-auto px-5 pt-3 [scrollbar-width:thin]", chat.state !== "bot" && "border-t border-line")} role="group" aria-label={a("quickT")}>
        {quick.map((q) => (
          <button key={q.ar + q.en} type="button" disabled={busy} onClick={() => send(p(q), q)} title={p(q)} className="max-w-[280px] shrink-0 truncate rounded-full border border-line bg-paper px-3.5 py-2 text-[13.5px] transition-colors hover:border-violet hover:bg-lav hover:text-violet-deep disabled:opacity-50">
            {p(q)}
          </button>
        ))}
      </div>
      {err && <p role="alert" className="mx-5 mt-2 rounded-xl bg-bad/8 px-4 py-2.5 text-[14px] text-bad">{t("sc.failed")}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
        className="flex items-end gap-2 px-5 pt-3 pb-5"
      >
        <label htmlFor="team-reply" className="sr-only">{a("replyPh")}</label>
        <textarea
          id="team-reply"
          rows={1}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send(text);
            }
          }}
          placeholder={a("replyPh")}
          className="field-sizing-content max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-3xl border border-line bg-paper px-5 py-[11px] text-[16px] leading-6 focus:border-violet focus:outline-none focus:ring-4 focus:ring-violet/10"
        />
        <button type="submit" disabled={!text.trim() || busy} aria-label={t("acc.send")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-violet text-paper transition-colors hover:bg-violet-deep disabled:bg-ink/15">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} className="flip-rtl" />}
        </button>
      </form>
    </section>
  );
}
