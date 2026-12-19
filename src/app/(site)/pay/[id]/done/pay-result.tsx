"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, Loader2, PartyPopper } from "lucide-react";
import { confirmPayment } from "@/server/actions";
import { useStore, useSessionUser } from "@/lib/store";
import { useHydrated, useT } from "@/lib/use-t";
import { ButtonLink } from "@/components/ui/button";
import { ArrowIcon } from "@/components/site/arrow";
import { AuthForm } from "@/components/account/auth-form";

export function PayResult({ orderId, gatewayId }: { orderId: string; gatewayId: string }) {
  const { t } = useT();
  const hydrated = useHydrated();
  const user = useSessionUser();
  const refresh = useStore((s) => s.refresh);
  const [state, setState] = useState<"checking" | "paid" | "failed">(gatewayId ? "checking" : "failed");
  const [detail, setDetail] = useState("");
  const asked = useRef(false);

  useEffect(() => {
    if (!hydrated || !user || !gatewayId || asked.current) return;
    asked.current = true;
    confirmPayment(orderId, gatewayId)
      .then((r) => {
        // Still processing at the bank: the webhook will settle it, so show it as received.
        setState(r.status === "paid" || r.status === "pending" ? "paid" : "failed");
        if (r.message && r.message !== "mismatch") setDetail(r.message);
        return refresh();
      })
      .catch(() => setState("failed"));
  }, [hydrated, user, orderId, gatewayId, refresh]);

  const track = `/account/orders/${encodeURIComponent(orderId)}`;
  if (hydrated && !user)
    return (
      <section className="wrap max-w-xl py-16 md:py-24">
        <h1 className="display text-[clamp(32px,4vw,48px)] font-semibold">{t("pay.title")}</h1>
        <p className="mt-2 mb-8 text-graphite">{t("co.signInFirstD")}</p>
        <div className="rounded-[var(--radius-card)] border border-line p-8">
          <AuthForm />
        </div>
      </section>
    );
  return (
    <section className="wrap max-w-3xl py-20 md:py-28" aria-live="polite">
      {state === "checking" || !hydrated ? (
        <p className="flex items-center gap-3 text-lg text-graphite"><Loader2 className="animate-spin" /> {t("pay.checking")}</p>
      ) : state === "paid" ? (
        <>
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-violet text-paper"><PartyPopper size={28} /></span>
          <h1 className="display mt-8 text-[clamp(40px,5vw,64px)] font-semibold">{t("co.done")}</h1>
          <p className="mt-5 text-lg text-graphite">{t("co.doneD")}</p>
          <p className="display num mt-3 text-[clamp(34px,5vw,56px)] font-medium text-violet" dir="ltr">{orderId}</p>
          <div className="mt-12 flex flex-wrap gap-3">
            <ButtonLink href={`${track}#chat`} size="lg" variant="accent">{t("chat.open")}</ButtonLink>
            <ButtonLink href={track} size="lg" variant="outline">{t("co.track")} <ArrowIcon /></ButtonLink>
          </div>
        </>
      ) : (
        <>
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-bad/10 text-bad"><CircleAlert size={28} /></span>
          <h1 className="display mt-8 text-[clamp(36px,4.6vw,56px)] font-semibold">{t("pay.failTitle")}</h1>
          <p className="mt-5 text-lg text-graphite">{t("pay.failedD")}</p>
          {detail && <p className="mt-3 rounded-xl bg-mist px-4 py-3 text-[15px] text-ink/80">{detail}</p>}
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href={`/pay/${encodeURIComponent(orderId)}`} size="lg">{t("pay.retry")}</ButtonLink>
            <ButtonLink href={track} size="lg" variant="outline">{t("co.track")}</ButtonLink>
          </div>
        </>
      )}
    </section>
  );
}
