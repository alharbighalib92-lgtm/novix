"use client";

import { Check, ExternalLink } from "lucide-react";
import { useT } from "@/lib/use-t";
import { Field, Input } from "@/components/ui/field";
import { needRows, type Guide, type Need, type ServiceTerms } from "@/lib/requirements";
import type { Addon, NeedAnswer, Order, Service } from "@/lib/types";
import { cx } from "@/lib/format";

/** How to open an account, in the order it happens. */
export function GuideSteps({ guide }: { guide: Guide }) {
  const { p } = useT();
  return (
    <div className="rounded-2xl bg-lav p-5 sm:p-6">
      <h4 className="text-[16.5px] font-semibold">{p(guide.title)}</h4>
      {guide.about && <p className="mt-2 text-[14.5px] leading-relaxed text-ink/80">{p(guide.about)}</p>}
      <ol className="mt-5 flex flex-col gap-4">
        {guide.steps.map((s, i) => (
          <li key={i} className="flex gap-3.5">
            <span className="num flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet text-[13px] font-semibold text-paper">{i + 1}</span>
            <span className="min-w-0 pt-0.5 text-[14.5px] leading-relaxed text-ink/85">{p(s)}</span>
          </li>
        ))}
      </ol>
      {guide.link && (
        <a href={guide.link.href} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-medium text-paper transition-colors hover:bg-violet">
          {p(guide.link.label)} <ExternalLink size={15} />
        </a>
      )}
    </div>
  );
}

export type NeedAnswers = Record<string, { v: NeedAnswer; note?: string }>;

const picked = (need: Need, answers: NeedAnswers) => need.options.find((o) => o.v === answers[need.id]?.v);

/** Every question of this service answered. */
export const needsDone = (terms: ServiceTerms, answers: NeedAnswers) => terms.needs.every((n) => picked(n, answers));

/** What the service needs from the customer, then its conditions. */
export function NeedsForm({ terms, addons, answers, onAnswer, agreed, onAgree, missing }: {
  terms: ServiceTerms;
  addons: Addon[];
  answers: NeedAnswers;
  onAnswer: (id: string, a: { v: NeedAnswer; note?: string }) => void;
  agreed: boolean;
  onAgree: (v: boolean) => void;
  /** Marks what's left after the customer tried to go on. */
  missing: boolean;
}) {
  const { t, p, m } = useT();
  return (
    <div className="flex flex-col gap-4">
      {terms.needs.map((n) => {
        const now = picked(n, answers);
        const bad = missing && !now;
        const extra = n.addon && addons.find((a) => a.id === n.addon);
        return (
          <fieldset key={n.id} data-missing={bad || undefined} className={cx("min-w-0 scroll-mt-28 rounded-[var(--radius-card)] border p-5 sm:p-6", bad ? "border-bad" : "border-line")}>
            <legend className="sr-only">{p(n.title)}</legend>
            <p aria-hidden className="text-[18px] font-semibold">{p(n.title)}</p>
            <p className="mt-1 text-[14.5px] leading-relaxed text-graphite">{p(n.why)}</p>
            {n.free && <p className="mt-2 text-[14.5px] font-medium text-violet">{p(n.free)}</p>}
            {extra && extra.price > 0 && <p className="num mt-2 text-[14.5px] font-medium text-violet">{t("needs.extra").replace("{x}", m(extra.price))}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {n.options.map((o) => (
                <label
                  key={o.v}
                  className={cx(
                    "flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-[14.5px] transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-violet",
                    now?.v === o.v ? "border-violet bg-violet text-paper" : "border-line hover:border-ink/40",
                  )}
                >
                  <input type="radio" name={`need-${n.id}`} className="sr-only" checked={now?.v === o.v} onChange={() => onAnswer(n.id, { v: o.v, note: answers[n.id]?.note })} />
                  {now?.v === o.v && <Check size={15} strokeWidth={3} />}
                  {p(o.label)}
                </label>
              ))}
            </div>
            {now && (
              <div className="mt-4 flex flex-col gap-4">
                <p className="text-[15px] leading-relaxed text-ink/80">{p(now.text)}</p>
                {now.ask && (
                  <Field label={p(now.ask.label)}>
                    {(id) => <Input id={id} maxLength={160} autoComplete="off" placeholder={p(now.ask!.placeholder)} value={answers[n.id]?.note ?? ""} onChange={(e) => onAnswer(n.id, { v: now.v, note: e.target.value })} />}
                  </Field>
                )}
                {now.guide && <GuideSteps guide={now.guide} />}
              </div>
            )}
          </fieldset>
        );
      })}

      <section className={cx("rounded-[var(--radius-card)] border p-5 sm:p-6", missing && !agreed ? "border-bad" : "border-line")} data-missing={(missing && !agreed) || undefined}>
        <h3 className="text-[18px] font-semibold">{t("needs.terms")}</h3>
        <ul className="mt-4 flex flex-col gap-3">
          {terms.terms.map((x, i) => (
            <li key={i} className="flex gap-3 text-[15px] leading-relaxed text-ink/80">
              <Check size={16} className="mt-1 shrink-0 text-violet" />
              {p(x)}
            </li>
          ))}
        </ul>
        <label className="mt-6 flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl bg-lav px-4 py-3 text-[15px] font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-violet">
          <input type="checkbox" className="sr-only" checked={agreed} onChange={(e) => onAgree(e.target.checked)} />
          <span className={cx("flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors", agreed ? "border-violet bg-violet text-paper" : "border-ink/30 bg-paper")}>
            {agreed && <Check size={15} strokeWidth={3} />}
          </span>
          {t("needs.agree")}
        </label>
      </section>
    </div>
  );
}

/** The answers on an order. The customer also gets the steps of an account they still have to open. */
export function NeedsAnswers({ order, service, guides, className }: { order: Order; service?: Service; guides?: boolean; className?: string }) {
  const { t, p } = useT();
  const rows = needRows(service, order);
  if (!rows.length) return null;
  return (
    <div className={className}>
      <h3 className="text-[15.5px] font-semibold">{t("needs.order")}</h3>
      <ul className="mt-3 flex flex-col gap-3 text-[14.5px]">
        {rows.map((r) => (
          <li key={r.need.id}>
            <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
              <span className="text-graphite">{p(r.need.title)}</span>
              <span className="min-w-0 break-words font-medium">{p(r.option.label)}{r.note && <span className="font-normal text-ink/80">: <bdi>{r.note}</bdi></span>}</span>
            </p>
            {guides && r.option.guide && (
              <details className="mt-2">
                <summary className="cursor-pointer text-[14px] font-medium text-violet">{t("needs.steps")}</summary>
                <div className="mt-3"><GuideSteps guide={r.option.guide} /></div>
              </details>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
