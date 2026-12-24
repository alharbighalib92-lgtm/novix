"use client";

import { useState } from "react";
import { Check, ChevronDown, Loader2, Plus, Trash2 } from "lucide-react";
import { Panel } from "./shell";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { saveBot } from "@/server/chat-actions";
import { uid, useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import type { BotConfig, BotReply, L } from "@/lib/types";

const area = "min-h-24";

/** Where the owner writes what the bot says, and the team's own one-tap replies. */
export function BotEditor() {
  const { a, p } = useT();
  const saved = useStore((s) => s.bot);
  const [b, setB] = useState<BotConfig>(saved);
  const [open, setOpen] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "saved" | "failed">("idle");

  const edit = (patch: Partial<BotConfig>) => {
    setB((x) => ({ ...x, ...patch }));
    setState("idle");
  };
  const reply = (id: string, patch: Partial<BotReply>) => edit({ replies: b.replies.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
  const quick = (i: number, l: L) => edit({ quick: b.quick.map((x, j) => (j === i ? l : x)) });

  const save = async () => {
    setState("busy");
    try {
      const next = await saveBot(b);
      useStore.setState({ bot: next });
      setB(next);
      setState("saved");
    } catch {
      setState("failed");
    }
  };

  return (
    <div className="grid gap-4 pb-24">
      <Panel title={a("botTab")}>
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="block font-medium">{a("botOn")}</span>
            <span className="mt-0.5 block text-[14px] text-graphite">{a("botOnD")}</span>
          </span>
          <input type="checkbox" role="switch" checked={b.on} onChange={(e) => edit({ on: e.target.checked })} className="peer sr-only" />
          <span aria-hidden="true" className={cx("relative h-8 w-14 shrink-0 rounded-full transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-violet/30", b.on ? "bg-violet" : "bg-ink/20")}>
            <span className={cx("absolute top-1 h-6 w-6 rounded-full bg-paper transition-[inset-inline-start]", b.on ? "start-7" : "start-1")} />
          </span>
        </label>
        <Pair label={a("botHello")} l={b.hello} onChange={(hello) => edit({ hello })} />
        <Pair label={a("botHandoff")} l={b.handoff} onChange={(handoff) => edit({ handoff })} />
      </Panel>

      <Panel
        title={a("botReplies")}
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const id = uid("r-");
              edit({ replies: [{ id, q: { ar: "", en: "" }, words: "", a: { ar: "", en: "" } }, ...b.replies] });
              setOpen(id);
            }}
          >
            <Plus size={15} /> {a("addReply")}
          </Button>
        }
      >
        <p className="-mt-2 mb-4 text-[14.5px] leading-relaxed text-graphite">{a("botRepliesD")}</p>
        <ul className="divide-y divide-line border-t border-line">
          {b.replies.map((r) => (
            <li key={r.id}>
              <button type="button" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)} className="flex min-h-14 w-full items-center gap-3 py-3 text-start">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{p(r.q) || a("newReply")}</span>
                  {open !== r.id && <span className="block truncate text-[13.5px] text-graphite">{p(r.a).split("\n")[0]}</span>}
                </span>
                {r.chip && <span className="shrink-0 rounded-full bg-lav px-2.5 py-1 text-[12px] text-violet-deep">{a("chipOn")}</span>}
                <ChevronDown size={18} className={cx("shrink-0 text-graphite transition-transform", open === r.id && "rotate-180")} />
              </button>
              {open === r.id && (
                <div className="pb-6">
                  <Pair label={a("replyQ")} l={r.q} onChange={(q) => reply(r.id, { q })} short />
                  <Field label={a("replyWords")} hint={a("replyWordsD")} className="mt-4">{(id) => <Textarea id={id} className="min-h-20" value={r.words} onChange={(e) => reply(r.id, { words: e.target.value })} />}</Field>
                  <Pair label={a("replyA")} l={r.a} onChange={(x) => reply(r.id, { a: x })} />
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[14.5px]">
                      <input type="checkbox" checked={!!r.chip} onChange={(e) => reply(r.id, { chip: e.target.checked })} className="h-5 w-5 accent-violet" /> {a("chipShow")}
                    </label>
                    <Button size="sm" variant="danger" onClick={() => edit({ replies: b.replies.filter((x) => x.id !== r.id) })}><Trash2 size={15} /> {a("removeReply")}</Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title={a("quickT")} action={<Button size="sm" variant="outline" onClick={() => edit({ quick: [{ ar: "", en: "" }, ...b.quick] })}><Plus size={15} /> {a("addReply")}</Button>}>
        <p className="-mt-2 text-[14.5px] text-graphite">{a("quickD")}</p>
        {b.quick.map((l, i) => (
          <div key={i} className="mt-4 flex items-start gap-2">
            <Pair label={`${a("quickOne")} ${i + 1}`} l={l} onChange={(x) => quick(i, x)} className="mt-0 flex-1" />
            <button type="button" aria-label={`${a("removeReply")} ${i + 1}`} onClick={() => edit({ quick: b.quick.filter((_, j) => j !== i) })} className="mt-7 grid h-11 w-11 shrink-0 place-items-center rounded-full text-bad hover:bg-bad/8"><Trash2 size={16} /></button>
          </div>
        ))}
      </Panel>

      <div className="sticky bottom-24 z-20 flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-ink px-5 py-3.5 text-paper lg:bottom-4">
        <p role="status" className="flex items-center gap-2 text-[14.5px]">{state === "saved" ? <><Check size={16} /> {a("botSaved")}</> : state === "failed" ? a("botFailed") : a("botSaveD")}</p>
        <Button variant="accent" onClick={save} disabled={state === "busy"} aria-busy={state === "busy"}>{state === "busy" && <Loader2 size={16} className="animate-spin" />} {a("botSave")}</Button>
      </div>
    </div>
  );
}

/** The same line in Arabic and English, side by side. */
function Pair({ label, l, onChange, short, className }: { label: string; l: L; onChange: (l: L) => void; short?: boolean; className?: string }) {
  const { a } = useT();
  return (
    <div className={cx("mt-4 grid min-w-0 gap-3 md:grid-cols-2", className)}>
      {(["ar", "en"] as const).map((k) => (
        <Field key={k} label={`${label} (${a(k === "ar" ? "inArabic" : "inEnglish")})`}>
          {(id) =>
            short ? (
              <Input id={id} dir={k === "ar" ? "rtl" : "ltr"} value={l[k]} onChange={(e) => onChange({ ...l, [k]: e.target.value })} />
            ) : (
              <Textarea id={id} dir={k === "ar" ? "rtl" : "ltr"} className={area} value={l[k]} onChange={(e) => onChange({ ...l, [k]: e.target.value })} />
            )
          }
        </Field>
      ))}
    </div>
  );
}
