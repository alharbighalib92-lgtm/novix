"use client";

import { useState } from "react";
import { Check, Copy, Landmark } from "lucide-react";
import { BANK } from "@/lib/business";
import { useT } from "@/lib/use-t";

/** The bank account to transfer to. With an order, also the exact amount and the reference to write. */
export function BankDetails({ orderId, amount, note, className = "" }: { orderId?: string; amount?: number; note?: string; className?: string }) {
  const { t, p, m } = useT();
  return (
    <div className={`rounded-2xl bg-mist p-5 ${className}`}>
      <p className="flex items-center gap-2.5 text-[16px] font-semibold">
        <Landmark size={20} className="shrink-0 text-violet" /> {p(BANK.name)}
      </p>
      <dl className="mt-3 divide-y divide-line">
        <Row label={t("bank.iban")} value={BANK.iban.replace(/(.{4})(?=.)/g, "$1 ")} copy={BANK.iban} />
        <Row label={t("bank.holder")} value={BANK.holder} copy={BANK.holder} />
        {amount !== undefined && <Row label={t("bank.amount")} value={m(amount)} copy={String(amount)} auto />}
        {orderId && <Row label={t("bank.ref")} value={orderId} copy={orderId} />}
      </dl>
      <p className="mt-3 text-[14px] leading-relaxed text-ink/75">{note ?? t("bank.after")}</p>
    </div>
  );
}

function Row({ label, value, copy, auto }: { label: string; value: string; copy: string; auto?: boolean }) {
  const { t } = useT();
  const [done, setDone] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(copy);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      // Copying is blocked in this browser: the value stays on screen to select by hand.
    }
  };
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <dt className="text-[13px] text-graphite">{label}</dt>
        <dd className="num mt-0.5 text-[15px] font-medium text-balance break-words">
          <bdi dir={auto ? "auto" : "ltr"}>{value}</bdi>
        </dd>
      </div>
      <button
        type="button"
        onClick={onCopy}
        aria-label={`${t("bank.copy")}: ${label}`}
        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 text-[13px] font-medium transition-colors hover:border-ink"
      >
        {done ? <Check size={15} className="text-violet" /> : <Copy size={15} />}
        <span aria-live="polite">{done ? t("bank.copied") : t("bank.copy")}</span>
      </button>
    </div>
  );
}
