"use client";

import { useEffect, useState } from "react";
import { CircleAlert, Clock3, Loader2, PartyPopper } from "lucide-react";
import { confirmPayment } from "@/server/actions";
import { useStore, useSessionUser } from "@/lib/store";
import { useHydrated, useT } from "@/lib/use-t";
import { ButtonLink } from "@/components/ui/button";
import { ArrowIcon } from "@/components/site/arrow";
import { AuthForm } from "@/components/account/auth-form";

/** Seconds between checks for the gateway's confirmation, which usually lands within a few. */
const WAITS = [0, 2, 3, 4, 6, 8, 10];

export function PayResult({ orderId }: { orderId: string }) {
  const { t } = useT();
  const hydrated = useHydrated();
  const user = useSessionUser();
  const userId = user?.id;
  const refresh = useStore((s) => s.refresh);
  const dropCart = useStore((s) => s.dropCart);
  const [held, setHeld] = useState(false);
  const [state, setState] = useState<"checking" | "waiting" | "paid" | "failed">("checking");

  useEffect(() => {
    if (!hydrated || !userId) return;
    let live = true;
    (async () => {
      for (const [i, s] of WAITS.entries()) {
        await new Promise((r) => setTimeout(r, s * 1000));
        if (!live) return;
        // A failed check says nothing about the payment, so it's simply tried again.
        const r = await confirmPayment(orderId, i === WAITS.length - 1).then((r) => r, () => null);
        if (!live) return;
        if (r) setHeld(r.held);
        const status = r?.status;
        if (status === "paid" || status === "failed") {
          setState(status);
          await refresh();
          const o = useStore.getState().orders.find((x) => x.id === orderId);
          if (o && status === "paid") dropCart(o.serviceId);
          return;
        }
      }
      setState("waiting");
    })();
    return () => {
      live = false;
    };
  }, [hydrated, userId, orderId, refresh, dropCart]);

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
      ) : state === "paid" || state === "waiting" ? (
        <>
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-violet text-paper">{state === "paid" ? <PartyPopper size={28} /> : <Clock3 size={28} />}</span>
          <h1 className="display mt-8 text-[clamp(40px,5vw,64px)] font-semibold">{t(state === "paid" ? "co.done" : "pay.waitT")}</h1>
          <p className="mt-5 text-lg text-graphite">{t(state === "paid" ? "co.doneD" : "pay.waitD")}</p>
          <p className="display num mt-3 text-[clamp(34px,5vw,56px)] font-medium text-violet" dir="ltr">{orderId}</p>
          <div className="mt-12 flex flex-wrap gap-3">
            {held && state === "waiting" ? (
              <ButtonLink href="/" size="lg" variant="outline">{t("co.home")}</ButtonLink>
            ) : (
              <>
                <ButtonLink href={`${track}#chat`} size="lg" variant="accent">{t("chat.open")}</ButtonLink>
                <ButtonLink href={track} size="lg" variant="outline">{t("co.track")} <ArrowIcon /></ButtonLink>
              </>
            )}
          </div>
        </>
      ) : (
        <>
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-bad/10 text-bad"><CircleAlert size={28} /></span>
          <h1 className="display mt-8 text-[clamp(36px,4.6vw,56px)] font-semibold">{t("pay.failTitle")}</h1>
          <p className="mt-5 text-lg text-graphite">{t("pay.failedD")}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href={`/pay/${encodeURIComponent(orderId)}`} size="lg">{t("pay.retry")}</ButtonLink>
            {!held && <ButtonLink href={track} size="lg" variant="outline">{t("co.track")}</ButtonLink>}
          </div>
        </>
      )}
    </section>
  );
}
