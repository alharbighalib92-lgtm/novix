"use client";

import Link from "next/link";
import { Fragment } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import type { ChatLine } from "@/lib/types";

const URL_RE = /(https?:\/\/[^\s<>"']+)/g;

/** Plain text with its web addresses made tappable. */
function Linked({ text }: { text: string }) {
  return (
    <>
      {text.split(URL_RE).map((part, i) =>
        i % 2 ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" dir="ltr" className="break-all underline underline-offset-2">{part}</a>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/** The lines of a site chat, seen from the visitor's side or the team's. */
export function ChatLines({ lines, side, clientName, onLink }: { lines: ChatLine[]; side: "client" | "team"; clientName?: string; onLink?: () => void }) {
  const { t, p, d, locale } = useT();
  const time = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-GB", { hour: "2-digit", minute: "2-digit" });
  const who = { client: clientName ?? "", bot: t("sc.bot"), team: t("sc.team") };
  return (
    <>
      {lines.map((m, i) => {
        const mine = side === "client" ? m.from === "client" : m.from !== "client";
        const prev = lines[i - 1];
        const day = d(m.at);
        const newDay = !!prev && d(prev.at) !== day;
        const first = !prev || prev.from !== m.from || newDay;
        const last = lines[i + 1]?.from !== m.from;
        return (
          <Fragment key={m.id}>
            {newDay && <p className="num my-3 self-center text-[12px] text-graphite">{day}</p>}
            <motion.div
              data-from={m.from}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className={cx("flex max-w-[86%] flex-col", mine ? "items-end self-end" : "items-start self-start", first && i > 0 && "mt-3")}
            >
              <div
                className={cx(
                  "rounded-[20px] px-4 py-2.5 text-[15px] leading-relaxed",
                  m.from === "client" ? (mine ? "bg-violet text-paper" : "bg-paper text-ink ring-1 ring-line") : m.from === "team" ? "bg-ink text-paper" : "bg-lav text-ink",
                  last && (mine ? "rounded-ee-md" : "rounded-es-md"),
                )}
              >
                <p dir="auto" className="whitespace-pre-wrap [overflow-wrap:anywhere]"><Linked text={m.l ? p(m.l) : m.text} /></p>
                {m.link && (
                  <Link href={m.link.href} onClick={onLink} className="mt-2.5 mb-1 inline-flex h-10 items-center gap-1.5 rounded-full bg-paper px-4 text-[14px] font-medium text-violet-deep transition-colors hover:bg-violet hover:text-paper">
                    {p(m.link.l)} <ArrowRight size={15} className="flip-rtl" />
                  </Link>
                )}
              </div>
              {last && (
                <p className="mt-1 px-1 text-[12px] text-graphite">
                  {(!mine || side === "team") && who[m.from] && <span>{who[m.from]} </span>}
                  <span className="num">{time.format(new Date(m.at))}</span>
                </p>
              )}
            </motion.div>
          </Fragment>
        );
      })}
    </>
  );
}
