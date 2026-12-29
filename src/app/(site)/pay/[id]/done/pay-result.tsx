"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CircleAlert, Loader2 } from "lucide-react";
import { confirmPayment } from "@/server/actions";
import { useStore, useSessionUser } from "@/lib/store";
import { useHydrated, useT } from "@/lib/use-t";
import { ButtonLink } from "@/components/ui/button";
import { AuthForm } from "@/components/account/auth-form";

/** Where Tuwaiq Pay sends the customer after a successful payment: straight on to their order, which waits for the confirmation itself. */
export function PayResult({ orderId }: { orderId: string }) {
  const { t } = useT();
  const hydrated = useHydrated();
  const user = useSessionUser();
  const userId = user?.id;
  const router = useRouter();
  const key = useSearchParams().get("k") ?? undefined;
  const refresh = useStore((s) => s.refresh);
  const dropCart = useStore((s) => s.dropCart);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!hydrated || !userId) return;
    let live = true;
    (async () => {
      const path = encodeURIComponent(orderId);
      for (const s of [0, 1, 2, 4]) {
        await new Promise((r) => setTimeout(r, s * 1000));
        if (!live) return;
        const r = await confirmPayment(orderId, { key }).catch(() => null);
        if (!live) return;
        if (!r) continue;
        if (r.status === "failed") return setFailed(true);
        if (!r.shown) return router.replace(`/pay/${path}`);
        await refresh().catch(() => {});
        const o = useStore.getState().orders.find((x) => x.id === orderId);
        if (o) dropCart(o.serviceId);
        return router.replace(`/account/orders/${path}${r.status === "pending" ? `?paid=${r.accepted ? "ok" : 1}` : ""}`);
      }
      router.replace(`/account/orders/${path}?paid=1`);
    })();
    return () => {
      live = false;
    };
  }, [hydrated, userId, orderId, key, refresh, dropCart, router]);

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
      {!failed ? (
        <p className="flex items-center gap-3 text-lg text-graphite"><Loader2 className="animate-spin" /> {t("pay.opening")}</p>
      ) : (
        <>
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-bad/10 text-bad"><CircleAlert size={28} /></span>
          <h1 className="display mt-8 text-[clamp(36px,4.6vw,56px)] font-semibold">{t("pay.failTitle")}</h1>
          <p className="mt-5 text-lg text-graphite">{t("pay.failedD")}</p>
          <div className="mt-10">
            <ButtonLink href={`/pay/${encodeURIComponent(orderId)}`} size="lg">{t("pay.retry")}</ButtonLink>
          </div>
        </>
      )}
    </section>
  );
}
