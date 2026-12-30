"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { confirmPayment } from "@/server/actions";
import { HOLD, backFromPay, saysRefused, wait } from "@/lib/pay-trip";
import { useStore, useSessionUser } from "@/lib/store";
import { useHydrated, useT } from "@/lib/use-t";
import { AuthForm } from "@/components/account/auth-form";
import { PayScreen, type PayPhase } from "@/components/site/pay-screen";

/** Where Tuwaiq Pay sends the customer after paying: shows the outcome and moves on by itself, to their order or back to pay. */
export function PayResult({ orderId }: { orderId: string }) {
  const { t } = useT();
  const hydrated = useHydrated();
  const user = useSessionUser();
  const userId = user?.id;
  const router = useRouter();
  const q = useSearchParams();
  const key = q.get("k") ?? undefined;
  const refused = saysRefused(q);
  const refresh = useStore((s) => s.refresh);
  const dropCart = useStore((s) => s.dropCart);
  const [phase, setPhase] = useState<PayPhase>("wait");

  useEffect(() => {
    if (!hydrated || !userId) return;
    let live = true;
    (async () => {
      const path = encodeURIComponent(orderId);
      const home = `/account/orders/${path}`;
      const no = async () => {
        setPhase("no");
        await wait(HOLD);
        if (live) router.replace(`/pay/${path}?paid=no`);
      };
      backFromPay((id) => id === orderId);
      if (refused) {
        await wait(400);
        return live ? no() : undefined;
      }
      for (const s of [0, 1, 2, 4]) {
        await wait(s * 1000);
        if (!live) return;
        const r = await confirmPayment(orderId, { key }).catch(() => null);
        if (!live) return;
        if (!r) continue;
        if (r.status === "failed") return no();
        if (!r.shown) return router.replace(`/pay/${path}`);
        // Only a payment that went through gets the tick; one still being checked goes on to its order.
        const ok = r.status === "paid" || r.accepted;
        if (ok) setPhase("ok");
        await Promise.all([refresh().catch(() => {}), ok ? wait(HOLD) : null]);
        if (!live) return;
        const o = useStore.getState().orders.find((x) => x.id === orderId);
        if (o) dropCart(o.serviceId);
        return router.replace(`${home}${r.status === "pending" ? `?paid=${r.accepted ? "ok" : 1}` : ""}`);
      }
      router.replace(`${home}?paid=1`);
    })();
    return () => {
      live = false;
    };
  }, [hydrated, userId, orderId, key, refused, refresh, dropCart, router]);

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
    <section className="wrap max-w-3xl py-20 md:py-28">
      <p className="flex items-center gap-3 text-lg text-graphite"><Loader2 className="animate-spin" /> {t("pay.checking")}</p>
      {hydrated && <PayScreen phase={phase} title={refused && phase === "no" ? t("pay.declined") : undefined} note={t(phase === "ok" ? "pay.toOrder" : "pay.toPay")} />}
    </section>
  );
}
