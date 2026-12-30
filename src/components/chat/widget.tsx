"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Headset, Loader2, MessageCircle, Paperclip, Send, X } from "lucide-react";
import { Mark } from "@/components/site/logo";
import { saveChatContact, seenChat, sendChat } from "@/server/chat-actions";
import { useStore } from "@/lib/store";
import { useHydrated, useT } from "@/lib/use-t";
import { chatUnread, rateDue } from "@/lib/site-bot";
import { FILE_EXTS } from "@/lib/chat";
import { DraftChip } from "@/components/account/attachments";
import { cx } from "@/lib/format";
import type { ChatLine, SiteChat } from "@/lib/types";
import { RateChat } from "./rate";
import { ChatLines } from "./thread";
import { useDrafts } from "./use-drafts";
import { useStick } from "./use-stick";

const OPEN_MS = 4000;
const CLOSED_MS = 25000;
/** The bot's answer is ready at once; a short pause lets the visitor see their own message land first. */
const TYPING_MS = 850;

/** Keeps the newest copy when an answer and a poll cross. */
const apply = (next: SiteChat | null) => {
  const cur = useStore.getState().chat;
  if (next && cur?.id === next.id && next.updatedAt < cur.updatedAt) return;
  if (JSON.stringify(cur) !== JSON.stringify(next)) useStore.setState({ chat: next });
};

/** The site's chat: the bot answers with prepared lines, then passes the visitor to the team. */
export function ChatWidget() {
  const { t } = useT();
  const hydrated = useHydrated();
  const path = usePathname();
  const chat = useStore((s) => s.chat);
  const [open, setOpen] = useState(false);
  const busy = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  const unread = chatUnread(chat, "client");
  // The demos have chats of their own, and an order page has its team chat.
  const off = path.startsWith("/demo/") || /^\/account\/orders\/./.test(path);
  const paying = path.startsWith("/checkout") || path.startsWith("/pay");
  const live = !!chat && chat.state !== "closed";

  // The link in our reply email opens the chat.
  useEffect(() => {
    if (hydrated && new URLSearchParams(window.location.search).get("chat") === "1") {
      const id = window.setTimeout(() => setOpen(true), 0);
      return () => window.clearTimeout(id);
    }
  }, [hydrated]);

  useEffect(() => {
    if (!live || off) return;
    const tick = () => {
      if (document.visibilityState !== "visible" || busy.current) return;
      fetch("/api/chat")
        .then((r) => (r.ok ? r.json() : null))
        .then((r) => r && !busy.current && apply(r.chat))
        .catch(() => {});
    };
    const iv = setInterval(tick, open ? OPEN_MS : CLOSED_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(iv);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [live, open, off]);

  useEffect(() => {
    if (!open || !unread || document.visibilityState !== "visible") return;
    const cur = useStore.getState().chat;
    if (cur) useStore.setState({ chat: { ...cur, seen: { ...cur.seen, client: new Date().toISOString() } } });
    seenChat().catch(() => {});
  }, [open, unread]);

  const close = useCallback(() => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  }, []);

  // On the order pages the button steps aside while it would sit on top of the total.
  const [covers, setCovers] = useState(false);
  useEffect(() => {
    if (!paying) return;
    const check = () => {
      const b = button.current?.getBoundingClientRect();
      const r = document.querySelector("[data-total]")?.getBoundingClientRect();
      setCovers(!!b?.width && !!r && r.right > b.left - 12 && r.left < b.right + 12 && r.bottom > b.top - 12 && r.top < b.bottom + 12);
    };
    check();
    const iv = setInterval(check, 500);
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      clearInterval(iv);
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      setCovers(false);
    };
  }, [paying]);

  if (!hydrated || off) return null;
  return (
    <div className={cx(paying && !open && "max-md:hidden")}>
      <AnimatePresence>{open && <Panel key="panel" chat={chat} busyRef={busy} onClose={close} />}</AnimatePresence>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? t("sc.close") : unread ? `${t("sc.open")} (${unread})` : t("sc.open")}
        className={cx(
          "fixed bottom-5 end-5 z-30 grid h-[60px] w-[60px] place-items-center rounded-full bg-violet text-paper shadow-[0_16px_32px_-12px_rgba(76,20,208,.75)] transition-[background-color,transform] hover:bg-violet-deep active:scale-95 md:bottom-6 md:end-6",
          open && "max-md:invisible",
          covers && !open && "invisible",
        )}
      >
        {open ? <X size={24} /> : <MessageCircle size={26} />}
        {!open && unread > 0 && <span className="num absolute -top-1 -end-1 grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 text-[12px] font-medium ring-2 ring-paper" aria-hidden="true">{unread}</span>}
      </button>
    </div>
  );
}

function Panel({ chat, busyRef, onClose }: { chat: SiteChat | null; busyRef: React.RefObject<boolean>; onClose: () => void }) {
  const { t, p } = useT();
  const bot = useStore((s) => s.bot);
  const [text, setText] = useState("");
  const [sending, setSending] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [asked, setAsked] = useState<string[]>([]);
  const [opened] = useState(() => new Date().toISOString());
  const { el: list, go, props: thread } = useStick();
  const box = useRef<HTMLTextAreaElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const human = chat?.state === "human";
  const rate = rateDue(chat) && sending === null;
  const team = human || rate;
  const rated = chat?.state === "closed" && !rateDue(chat);
  const files = useDrafts();
  const picker = useRef<HTMLInputElement>(null);
  const uploading = files.drafts.some((x) => !x.ref && !x.error);
  const ready = files.drafts.filter((x) => x.ref);
  const canSend = sending === null && !uploading && (!!text.trim() || ready.length > 0);
  const lines: ChatLine[] = chat?.messages ?? [{ id: "hello", from: "bot", text: bot.hello.ar, l: bot.hello, at: opened }];
  const chips = human || sending !== null ? [] : bot.replies.filter((r) => !asked.includes(r.id));

  // On a phone the panel fills the part of the screen the keyboard leaves free.
  useEffect(() => {
    const vv = window.visualViewport;
    const el = panel.current;
    if (!vv || !el) return;
    const phone = window.matchMedia("(max-width: 767px)");
    const fit = () => {
      el.style.height = phone.matches ? `${vv.height}px` : "";
      el.style.top = phone.matches ? `${vv.offsetTop}px` : "";
      document.documentElement.style.overflow = phone.matches ? "hidden" : "";
    };
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    phone.addEventListener("change", fit);
    if (!phone.matches) box.current?.focus({ preventScroll: true });
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
      phone.removeEventListener("change", fit);
      document.documentElement.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    const el = list.current;
    // A long answer starts at the question, so it's read from its first line.
    const asked = el && [...el.querySelectorAll<HTMLElement>("[data-from=client]")].at(-1);
    const end = human || rate || rated || sending !== null || !asked;
    go("smooth", end ? undefined : asked.offsetTop - el.offsetTop - 12);
  }, [lines.length, sending, human, rate, rated, go, list]);

  const send = async (body: string, pick?: string) => {
    const msg = body.trim();
    const sent = pick ? [] : ready;
    if ((!msg && !sent.length) || busyRef.current) return;
    busyRef.current = true;
    setErr(null);
    setSending([msg, ...sent.map((x) => `📎 ${x.file.name}`)].filter(Boolean).join("\n"));
    setText("");
    if (sent.length) files.set((ds) => ds.filter((x) => !x.ref));
    const back = () => {
      setText(msg);
      if (sent.length) files.set((ds) => [...sent, ...ds]);
    };
    if (pick) setAsked((x) => [...x, pick]);
    try {
      const [r] = await Promise.all([sendChat({ text: msg, pick, files: sent.map((x) => x.ref!.id) }), new Promise((ok) => setTimeout(ok, human ? 0 : TYPING_MS))]);
      if ("error" in r) {
        setErr(t("sc.slow"));
        back();
      } else {
        apply(r.chat);
        sent.forEach((x) => x.preview && URL.revokeObjectURL(x.preview));
      }
    } catch {
      setErr(t("sc.failed"));
      back();
    }
    busyRef.current = false;
    setSending(null);
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (canSend) send(text);
    }
  };

  return (
    <motion.div
      ref={panel}
      role="dialog"
      aria-label={t("sc.title")}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-x-0 top-0 z-[60] flex h-dvh flex-col overflow-clip bg-paper md:inset-x-auto md:top-auto md:end-6 md:bottom-[100px] md:z-[45] md:h-[min(620px,calc(100dvh-190px))] md:w-[392px] md:rounded-[26px] md:shadow-[0_30px_70px_-20px_rgba(40,16,110,.5)] md:ring-1 md:ring-line"
    >
      <div className="flex items-center gap-3 bg-ink px-5 py-4 text-paper">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-paper/10">{team ? <Headset size={21} /> : <Mark className="h-5 w-5" />}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold">{team ? t("sc.team") : t("sc.bot")}</p>
          <p className="truncate text-[13px] text-paper/70">{team ? t("sc.teamSub") : t("sc.botSub")}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={t("sc.close")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-paper/10"><X size={21} /></button>
      </div>

      <div {...thread} className="flex flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain px-4 py-5" role="log" aria-label={t("sc.title")}>
        <ChatLines lines={lines} side="client" onLink={() => window.matchMedia("(max-width: 767px)").matches && onClose()} />
        {sending !== null && <p dir="auto" className="mt-3 max-w-[86%] self-end rounded-[20px] rounded-ee-md bg-violet px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap text-paper [overflow-wrap:anywhere]">{sending}</p>}
        {sending !== null && !human && (
          <span className="mt-3 flex h-10 items-center gap-1.5 self-start rounded-[20px] rounded-es-md bg-lav px-4" role="status" aria-label={t("sc.typing")}>
            {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-violet" style={{ animationDelay: `${i * 0.13}s` }} />)}
          </span>
        )}
        {human && !chat?.userId && !chat?.phone && sending === null && <Contact />}
        {rate && <div className="mt-2"><RateChat onDone={apply} /></div>}
        {rated && sending === null && <p className="mt-1 self-center text-center text-[14.5px] text-graphite">{t("sc.rated")} {t("sc.more")}</p>}
        {!human && !rate && sending === null && (
          <div className="mt-3 flex flex-wrap gap-2">
            {chips.map((r) => <Chip key={r.id} onClick={() => send(p(r.q), r.id)}>{p(r.q)}</Chip>)}
            <Chip strong onClick={() => send(t("sc.ask"))}><Headset size={15} /> {t("sc.ask")}</Chip>
          </div>
        )}
      </div>

      {files.drafts.length > 0 && (
        <div className="flex gap-2 overflow-x-auto border-t border-line px-4 pt-3 pb-1 [scrollbar-width:thin]">
          {files.drafts.map((x) => <DraftChip key={x.key} d={x} onRemove={() => files.remove(x.key)} />)}
        </div>
      )}
      {err && <p role="alert" className="mx-4 mb-1 rounded-xl bg-bad/8 px-4 py-2.5 text-[14px] text-bad">{err}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canSend) send(text);
        }}
        className="flex items-end gap-2 border-t border-line px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))]"
      >
        <input
          name="files"
          ref={picker}
          type="file"
          multiple
          className="hidden"
          accept={FILE_EXTS.map((x) => "." + x).join(",")}
          onChange={(e) => {
            files.add(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <button type="button" onClick={() => picker.current?.click()} aria-label={t("sc.attach")} title={t("sc.attach")} className="grid h-12 w-10 shrink-0 place-items-center rounded-full text-ink/70 transition-colors hover:bg-lav hover:text-violet-deep"><Paperclip size={21} /></button>
        <label htmlFor="site-chat-text" className="sr-only">{t("sc.write")}</label>
        <textarea
          id="site-chat-text"
          name="message"
          ref={box}
          rows={1}
          maxLength={1000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          onPaste={(e) => {
            const pasted = Array.from(e.clipboardData.files);
            if (!pasted.length) return;
            e.preventDefault();
            files.add(pasted);
          }}
          placeholder={t("sc.write")}
          className="field-sizing-content max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-3xl border border-line bg-paper px-5 py-[11px] text-[16px] leading-6 focus:border-violet focus:outline-none focus:ring-4 focus:ring-violet/10"
        />
        <button type="submit" disabled={!canSend} aria-label={t("acc.send")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-violet text-paper transition-colors hover:bg-violet-deep disabled:bg-ink/15"><Send size={18} className="flip-rtl" /></button>
      </form>
    </motion.div>
  );
}

function Chip({ children, onClick, strong }: { children: React.ReactNode; onClick: () => void; strong?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cx("inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 text-[14.5px] transition-colors", strong ? "bg-ink text-paper hover:bg-violet" : "border border-violet/35 text-violet-deep hover:bg-lav")}>
      {children}
    </button>
  );
}

/** A guest can leave a number, so the team reaches them even after they close the page. */
function Contact() {
  const { t } = useT();
  const [f, setF] = useState({ name: "", phone: "" });
  const [state, setState] = useState<"idle" | "busy" | "phone" | "failed">("idle");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !f.phone.trim()) return setState("phone");
    setState("busy");
    try {
      const r = await saveChatContact(f);
      if ("error" in r) return setState("phone");
      apply(r.chat);
    } catch {
      setState("failed");
    }
  };
  const field = "h-12 w-full rounded-[var(--radius-field)] border border-line bg-paper px-4 text-[16px] focus:border-violet focus:outline-none focus:ring-4 focus:ring-violet/10";
  return (
    <form onSubmit={submit} noValidate className="mt-4 rounded-[20px] border border-line p-4">
      <p className="text-[15px] font-medium">{t("sc.leave")}</p>
      <p className="mt-0.5 text-[13.5px] text-graphite">{t("sc.leaveD")}</p>
      <div className="mt-3 flex flex-col gap-2">
        <input name="name" className={field} aria-label={t("sc.name")} placeholder={t("sc.name")} autoComplete="name" maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input name="phone" required className={cx(field, "num")} aria-label={t("sc.phone")} placeholder={t("sc.phone")} type="tel" autoComplete="tel" maxLength={24} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        {(state === "phone" || state === "failed") && <p role="alert" className="text-[13.5px] text-bad">{t(state === "phone" ? "sc.phoneErr" : "sc.failed")}</p>}
        <button type="submit" disabled={state === "busy"} className="flex h-11 items-center justify-center gap-2 rounded-full bg-ink text-[15px] font-medium text-paper transition-colors hover:bg-violet">
          {state === "busy" ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} {t("sc.leaveSend")}
        </button>
      </div>
    </form>
  );
}
