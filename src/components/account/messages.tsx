"use client";

import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, CheckCheck, Clock3, RotateCw, Send } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { QUICK, unreadCount, type Side } from "@/lib/chat";
import { Mark } from "@/components/site/logo";
import type { L, Order } from "@/lib/types";
import { cx } from "@/lib/format";

const POLL_MS = 4000;

type Pending = { key: string; text: string; l?: L; failed?: boolean };

export function Messages({ order, as }: { order: Order; as: Side }) {
  const { t, a, d, p, locale } = useT();
  const add = useStore((s) => s.addMessage);
  const sync = useStore((s) => s.syncOrder);
  const markSeen = useStore((s) => s.markSeen);
  const client = useStore((s) => s.users.find((u) => u.id === order.userId));
  const [text, setText] = useState("");
  const [pending, setPending] = useState<Pending[]>([]);
  const list = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const seq = useRef(0);
  const other: Side = as === "client" ? "team" : "client";
  const otherSeen = order.seen?.[other] ?? "";
  const unread = unreadCount(order, as);

  // Live updates while the tab is visible.
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") sync(order.id).catch(() => {});
    };
    const iv = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(iv);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [order.id, sync]);

  // Reading the chat clears its unread badge.
  useEffect(() => {
    if (unread > 0 && document.visibilityState === "visible") markSeen(order.id).catch(() => {});
  }, [unread, order.id, markSeen]);

  // Keep the newest message in view.
  useLayoutEffect(() => {
    const el = list.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [order.messages.length, pending.length]);

  const send = async (body: string, l?: L, retryKey?: string) => {
    const msg = body.trim();
    if (!msg) return;
    const key = retryKey ?? `p-${++seq.current}`;
    setPending((ps) => (retryKey ? ps.map((x) => (x.key === key ? { ...x, failed: false } : x)) : [...ps, { key, text: msg, l }]));
    if (!retryKey) setText("");
    try {
      await add(order.id, msg, l);
      setPending((ps) => ps.filter((x) => x.key !== key));
    } catch {
      setPending((ps) => ps.map((x) => (x.key === key ? { ...x, failed: true } : x)));
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    send(text);
    box.current?.focus();
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(text);
    }
  };

  // Auto-grow the composer up to five lines.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = Math.min(el.scrollHeight, 132) + "px";
  }, [text]);


  return (
    <div className="flex h-[min(640px,78vh)] flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-line px-5 py-4">
        {as === "client" ? (
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink">
            <Mark className="h-5 w-5 text-paper" />
            <span className="absolute -bottom-0.5 -end-0.5 h-3.5 w-3.5 rounded-full border-2 border-paper bg-ok" aria-hidden="true" />
          </span>
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lav text-[17px] font-semibold text-violet-deep">
            {(client?.name ?? "?").slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate font-semibold">{as === "client" ? t("acc.team") : client?.name ?? a("client")}</p>
          <p className="truncate text-[13px] text-graphite">{as === "client" ? t("chat.replies") : client?.email}</p>
        </div>
        <span className="ms-auto inline-flex items-center gap-1.5 rounded-full bg-mist px-3 py-1 text-[12px] text-graphite">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-ok" />
          </span>
          {t("chat.live")}
        </span>
      </div>

      {/* Thread */}
      <div ref={list} className="flex flex-1 flex-col gap-1.5 overflow-y-auto bg-mist/60 px-4 py-5 sm:px-5" aria-live="polite" aria-label={t("acc.messages")}>
        {order.messages.length === 0 && pending.length === 0 && (
          <p className="m-auto max-w-xs text-center text-[14.5px] text-graphite">{t("acc.noMessages")}</p>
        )}
        {order.messages.map((msg, i) => {
          const mine = msg.from === as;
          const day = d(msg.at);
          const prev = order.messages[i - 1];
          const showDay = !prev || d(prev.at) !== day;
          const grouped = !showDay && prev?.from === msg.from;
          const read = mine && otherSeen >= msg.at;
          return (
            <Fragment key={msg.id}>
              {showDay && (
                <div className="my-3 flex justify-center">
                  <span className="num rounded-full bg-paper px-3 py-1 text-[12px] text-graphite shadow-[0_1px_0_var(--color-line)]">{day}</span>
                </div>
              )}
              <Bubble
                mine={mine}
                grouped={grouped}
                text={msg.l ? p(msg.l) : msg.text}
                meta={
                  <>
                    {!mine && !grouped && <span>{msg.from === "team" ? t("acc.team") : client?.name ?? a("client")} · </span>}
                    <span className="num">{new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(msg.at))}</span>
                    {mine &&
                      (read ? (
                        <CheckCheck size={14} className="text-violet" aria-label={t("chat.read")} />
                      ) : (
                        <Check size={14} aria-label={t("chat.sent")} />
                      ))}
                  </>
                }
              />
            </Fragment>
          );
        })}
        <AnimatePresence initial={false}>
          {pending.map((x) => (
            <Bubble
              key={x.key}
              mine
              grouped={false}
              text={x.l ? p(x.l) : x.text}
              dim={!x.failed}
              meta={
                x.failed ? (
                  <button type="button" onClick={() => send(x.text, x.l, x.key)} className="inline-flex items-center gap-1 text-bad hover:underline">
                    <RotateCw size={12} /> {t("chat.retry")}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1"><Clock3 size={12} /> {t("chat.sending")}</span>
                )
              }
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Quick replies */}
      <div className="flex gap-2 overflow-x-auto border-t border-line px-4 pt-3 pb-1 [scrollbar-width:none] sm:px-5" aria-label={t("chat.quick")}>
        {QUICK[as].map((q) => (
          <button
            key={q.en}
            type="button"
            onClick={() => (as === "team" ? send(p(q), q) : send(p(q)))}
            className="shrink-0 rounded-full border border-line px-3.5 py-2 text-[13px] whitespace-nowrap text-ink/80 transition-colors hover:border-violet hover:bg-lav/60 hover:text-violet-deep"
          >
            {p(q)}
          </button>
        ))}
      </div>

      {/* Composer */}
      <form onSubmit={onSubmit} className="flex items-end gap-2 px-4 pt-2 pb-4 sm:px-5">
        <label htmlFor={`msg-${order.id}`} className="sr-only">{t("acc.messagePh")}</label>
        <textarea
          id={`msg-${order.id}`}
          ref={box}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          placeholder={t("acc.messagePh")}
          className="min-h-12 min-w-0 flex-1 resize-none rounded-3xl border border-line bg-paper px-5 py-3 text-[15px] leading-6 focus:border-violet focus:outline-none focus:ring-4 focus:ring-violet/10"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet text-paper transition-[background-color,transform] hover:bg-violet-deep active:scale-95 disabled:bg-ink/15"
          aria-label={t("acc.send")}
        >
          <Send size={18} className="flip-rtl" />
        </button>
      </form>
    </div>
  );
}

function Bubble({ mine, grouped, text, meta, dim }: { mine: boolean; grouped: boolean; text: string; meta: React.ReactNode; dim?: boolean }) {
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: dim ? 0.6 : 1, y: 0, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className={cx("flex max-w-[86%] flex-col", mine ? "self-end items-end" : "self-start items-start", !grouped && "mt-2")}
    >
      <p
        dir="auto"
        className={cx(
          "rounded-3xl px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap break-words",
          mine ? "bg-ink text-paper" : "bg-paper text-ink shadow-[0_1px_0_var(--color-line)]",
          mine ? (grouped ? "" : "rounded-ee-lg") : grouped ? "" : "rounded-es-lg",
        )}
      >
        {text}
      </p>
      <span className="mt-1 inline-flex items-center gap-1 px-1 text-[11.5px] text-graphite">{meta}</span>
    </motion.div>
  );
}

/** Small violet count of unread chat messages; renders nothing at zero. */
export function UnreadBadge({ count }: { count: number }) {
  const { t } = useT();
  if (!count) return null;
  return (
    <span className="num inline-grid h-5 min-w-5 place-items-center rounded-full bg-violet px-1.5 text-[11px] font-medium text-paper ring-2 ring-paper" title={t("chat.unread")}>
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">{count} {t("chat.unread")}</span>
    </span>
  );
}
