"use client";

import { Download, Printer } from "lucide-react";
import { TIER_NAME, certificateFor } from "@/lib/certificate";
import type { Order, Payment } from "@/lib/types";
import { useT } from "@/lib/use-t";
import { ButtonLink } from "../ui/button";

/** The certificate on a delivered order's page, ready to print or save. Nothing before the delivery. */
export function Certificate({ order, payment }: { order: Order; payment?: Payment }) {
  const { t, p } = useT();
  const earned = certificateFor(order, payment);
  if (!earned) return null;
  const file = `/api/certificate/${encodeURIComponent(order.id)}`;
  return (
    <section className="mt-10 grid items-center gap-7 lg:grid-cols-12 lg:gap-10" aria-labelledby="cert-h">
      <a href={`${file}?pdf`} target="_blank" rel="noopener" className="block overflow-hidden rounded-[10px] border border-line shadow-[0_18px_50px_-24px_rgba(11,9,16,.35)] lg:col-span-7" aria-label={t("cert.open")}>
        {/* Drawn for this customer on the server, so there's nothing for the image optimizer to keep. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={file} width={1600} height={1131} alt={`${t("cert.title")} ${p(TIER_NAME[earned.tier])}: ${order.brief.projectName}`} className="block h-auto w-full bg-paper" />
      </a>
      <div className="lg:col-span-5">
        <h2 id="cert-h" className="display text-[clamp(24px,2.6vw,32px)] font-semibold">{p({ ar: `شهادتك ${TIER_NAME[earned.tier].ar}`, en: `Your ${TIER_NAME[earned.tier].en} certificate` })}</h2>
        <p className="mt-3 max-w-md leading-relaxed text-graphite">{t("cert.body")}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href={`${file}?pdf&print`} target="_blank" rel="noopener" prefetch={false}><Printer size={17} aria-hidden /> {t("cert.print")}</ButtonLink>
          <ButtonLink href={`${file}?pdf&dl`} download variant="outline" prefetch={false}><Download size={17} aria-hidden /> {t("cert.save")}</ButtonLink>
        </div>
      </div>
    </section>
  );
}
