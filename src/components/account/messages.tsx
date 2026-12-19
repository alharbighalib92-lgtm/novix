"use client";

import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import type { Order } from "@/lib/types";
import { cx } from "@/lib/format";

export function Messages({ order, as }: { order: Order; as: "client" | "team" }) {
  const { t, a, d } = useT();
  const add = useStore((s) => s.addMessage);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [order.messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setErr(false);
    try {
      await add(order.id, text);
      setText("");
    } catch {
      setErr(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col">
      <div className="flex max-h-[420px] flex-col gap-4 overflow-y-auto pe-1" aria-live="polite">
        {order.messages.length === 0 && <p className="text-[14.5px] text-graphite">{t("acc.noMessages")}</p>}
        {order.messages.map((msg) => {
          const mine = msg.from === as;
          return (
            <div key={msg.id} className={cx("flex flex-col max-w-[85%]", mine ? "self-end items-end" : "self-start items-start")}>
              <span className="mb-1 text-[12px] text-graphite">
                {msg.from === "team" ? (as === "team" ? t("acc.you") : t("acc.team")) : as === "client" ? t("acc.you") : a("client")} · <span className="num">{d(msg.at, true)}</span>
              </span>
              <p className={cx("rounded-2xl px-4 py-2.5 text-[14.5px] leading-relaxed", mine ? "bg-ink text-paper rounded-ee-md" : "bg-mist text-ink rounded-es-md")}>{msg.text}</p>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="mt-5 flex gap-2">
        <label htmlFor={`msg-${order.id}`} className="sr-only">{t("acc.messagePh")}</label>
        <input
          id={`msg-${order.id}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("acc.messagePh")}
          className="h-12 min-w-0 flex-1 rounded-full border border-line px-5 text-[15px] focus:border-violet focus:outline-none focus:ring-4 focus:ring-violet/10"
        />
        <button type="submit" disabled={!text.trim() || busy} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-paper transition-colors hover:bg-violet disabled:opacity-30" aria-label={t("acc.send")}>
          <Send size={18} className="flip-rtl" />
        </button>
      </form>
      {err && <p role="alert" className="mt-2 text-[13px] text-bad">{t("auth.err.network")}</p>}
    </div>
  );
}
