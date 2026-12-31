"use client";

import { Check, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { AppleMark } from "./pay-stage";
import { useApplePay } from "@/lib/apple-pay";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import type { DictKey } from "@/lib/i18n";

/** The networks' own marks, unaltered (artwork from Moyasar's SDK, MIT). */
const CARDS = [
  { name: "mada", w: 172, h: 58, css: "h-[26px]" },
  { name: "Visa", w: 163.6, h: 52.8, css: "h-[21px]" },
  { name: "Mastercard", w: 120.8, h: 74.8, css: "h-[31px]" },
];

/** The ways to pay on Tuwaiq Pay's page. Apple Pay shows only on a device that has it. */
function Marks() {
  const { t } = useT();
  const apple = useApplePay();
  const box = "flex h-[62px] items-center justify-center rounded-2xl bg-white text-black ring-1 ring-line";
  return (
    <ul className={cx("grid gap-2.5", apple ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3")} aria-label={t("pay.ways")}>
      {apple && (
        <li className={box}>
          <span className="sr-only">Apple Pay</span>
          <span aria-hidden="true" dir="ltr" className="flex items-center gap-1 text-[19px] font-semibold"><AppleMark className="h-[19px] w-4" /> Pay</span>
        </li>
      )}
      {CARDS.map((c) => (
        <li key={c.name} className={box}>
          <Image src={`/brands/pay/${c.name.toLowerCase()}.svg`} width={Math.round(c.w)} height={Math.round(c.h)} alt={c.name} unoptimized className={cx("w-auto", c.css)} />
        </li>
      ))}
    </ul>
  );
}

/** Frames the card payment: that it's safe, what it takes, and the button given as children. */
export function PayBox({ children }: { children: React.ReactNode }) {
  const { t } = useT();
  return (
    <div className="mt-6 rounded-[26px] bg-mist p-5 sm:p-6">
      <p className="mx-auto flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[14.5px] font-semibold text-paper">
        <ShieldCheck size={18} /> {t("pay.safe")}
      </p>
      <h2 className="mb-3 mt-6 text-[15px] font-semibold">{t("pay.ways")}</h2>
      <Marks />
      {children}
      <ul className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[13px] text-graphite">
        {(["pay.t1", "pay.t2", "pay.t3"] as DictKey[]).map((k) => (
          <li key={k} className="flex items-center gap-1.5"><Check size={14} strokeWidth={2.6} className="text-violet" /> {t(k)}</li>
        ))}
      </ul>
      <p className="mt-3 text-center text-[13px] text-graphite">{t("pay.by")}</p>
    </div>
  );
}
