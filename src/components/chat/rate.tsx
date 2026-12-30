"use client";

import { useState } from "react";
import { Loader2, Star } from "lucide-react";
import { rateChat } from "@/server/chat-actions";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import type { SiteChat } from "@/lib/types";

const WORDS = ["sc.star1", "sc.star2", "sc.star3", "sc.star4", "sc.star5"] as const;

/** Asks the visitor to rate customer service once the team ends the chat. */
export function RateChat({ onDone }: { onDone: (c: SiteChat) => void }) {
  const { t } = useT();
  const [stars, setStars] = useState(0);
  const [over, setOver] = useState(0);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "pick" | "failed">("idle");
  const shown = over || stars;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stars) return setState("pick");
    setState("busy");
    try {
      onDone(await rateChat({ stars, note }));
    } catch {
      setState("failed");
    }
  };
  return (
    <form onSubmit={submit} className="rounded-[20px] bg-lav p-5 text-center">
      <fieldset onMouseLeave={() => setOver(0)}>
        <legend className="mx-auto text-[17px] font-semibold">{t("sc.rate")}</legend>
        <div className="mt-3 flex justify-center">
          {[1, 2, 3, 4, 5].map((i) => (
            <label key={i} onMouseEnter={() => setOver(i)} className="relative grid h-12 w-12 cursor-pointer place-items-center rounded-full transition-transform active:scale-90 has-focus-visible:ring-4 has-focus-visible:ring-violet/30">
              <input
                type="radio"
                name="site-chat-stars"
                className="sr-only"
                checked={stars === i}
                onChange={() => {
                  setStars(i);
                  setState("idle");
                }}
                aria-label={`${t("sc.stars").replace("{n}", String(i))}, ${t(WORDS[i - 1])}`}
              />
              <Star size={32} strokeWidth={1.6} className={cx("transition-colors", i <= shown ? "fill-violet text-violet" : "text-violet/45")} />
            </label>
          ))}
        </div>
      </fieldset>
      <p className="mt-1 h-6 text-[14.5px] text-violet-deep" aria-hidden="true">{shown ? t(WORDS[shown - 1]) : ""}</p>
      <textarea
        name="note"
        aria-label={t("sc.note")}
        placeholder={t("sc.note")}
        maxLength={1000}
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="field-sizing-content mt-2 max-h-40 min-h-20 w-full resize-none rounded-[var(--radius-field)] border border-line bg-paper px-4 py-3 text-start text-[16px] leading-6 focus:border-violet focus:outline-none focus:ring-4 focus:ring-violet/10"
      />
      {(state === "pick" || state === "failed") && <p role="alert" className="mt-2 text-[14px] text-bad">{t(state === "pick" ? "sc.ratePick" : "sc.rateFailed")}</p>}
      <button type="submit" disabled={state === "busy"} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-[15.5px] font-medium text-paper transition-colors hover:bg-violet">
        {state === "busy" && <Loader2 size={16} className="animate-spin" />} {t("sc.rateSend")}
      </button>
    </form>
  );
}
