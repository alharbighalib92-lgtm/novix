"use client";

import { Check, ShieldCheck } from "lucide-react";
import { AppleMark } from "./pay-stage";
import { useT } from "@/lib/use-t";
import type { DictKey } from "@/lib/i18n";

/** The ways to pay on Tuwaiq Pay's page, as plain marks in the site's own ink. */
function Marks() {
  const { t } = useT();
  const marks: [string, React.ReactNode][] = [
    ["Apple Pay", <span key="a" className="flex items-center gap-1 text-[19px] font-semibold"><AppleMark className="h-[19px] w-4" /> Pay</span>],
    ["mada", <span key="m" className="flex items-center gap-1.5 text-[17px] font-bold"><span className="flex flex-col gap-[3px]"><i className="block h-[5px] w-4 rounded-[1px] bg-violet" /><i className="block h-[5px] w-4 rounded-[1px] bg-ink" /></span> mada</span>],
    ["Visa", <span key="v" className="text-[21px] font-extrabold italic tracking-tight">VISA</span>],
    ["Mastercard", <span key="c" className="flex"><i className="h-6 w-6 rounded-full bg-violet" /><i className="-ms-2.5 h-6 w-6 rounded-full bg-ink/55" /></span>],
  ];
  return (
    <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" aria-label={t("pay.ways")}>
      {marks.map(([name, mark]) => (
        <li key={name} className="flex h-[62px] items-center justify-center rounded-2xl bg-paper ring-1 ring-line">
          <span className="sr-only">{name}</span>
          <span aria-hidden="true" dir="ltr">{mark}</span>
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
