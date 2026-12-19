"use client";

import { useEffect, useState } from "react";
import { Landmark, Loader2, Lock } from "lucide-react";
import { paymentInfo, startPayment } from "@/server/actions";
import { useSessionUser } from "@/lib/store";
import { useHydrated, useT } from "@/lib/use-t";
import { AuthForm } from "@/components/account/auth-form";
import { Button, ButtonLink } from "@/components/ui/button";

type Info = Awaited<ReturnType<typeof paymentInfo>>;

export function PayOrder({ id }: { id: string }) {
  const { t, m } = useT();
  const hydrated = useHydrated();
  const user = useSessionUser();
  const [info, setInfo] = useState<Info | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!user) return;
    let live = true;
    paymentInfo(id)
      .then((r) => live && setInfo(r))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [id, user]);

  const pay = async () => {
    setBusy(true);
    setErr(false);
    try {
      const r = await startPayment(id);
      if ("url" in r) return window.location.assign(r.url);
      if (r.error === "paid") setInfo((i) => (i ? { ...i, status: "paid" } : i));
      else {
        setErr(true);
        setReason(r.reason ?? "");
      }
    } catch {
      setErr(true);
    }
    setBusy(false);
  };

  if (!hydrated) return <section className="wrap py-32 text-graphite">{t("common.loading")}</section>;

  if (!user)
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
    <section className="wrap max-w-xl py-16 md:py-24">
      <h1 className="display text-[clamp(32px,4vw,48px)] font-semibold">{t("pay.title")}</h1>
      {failed || info === null ? (
        <p role="alert" className="mt-6 rounded-xl bg-bad/8 px-4 py-3 text-bad">{t("pay.notFound")}</p>
      ) : !info ? (
        <p className="mt-6 text-graphite">{t("common.loading")}</p>
      ) : (
        <>
          <dl className="mt-8 flex flex-col gap-3 rounded-[var(--radius-card)] bg-ink p-7 text-paper">
            <div className="flex justify-between gap-4">
              <dt className="text-paper/60">{t("pay.order")}</dt>
              <dd className="num" dir="ltr">{info.orderId}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-t border-paper/10 pt-3">
              <dt className="text-paper/60">{t("co.total")}</dt>
              <dd className="display num text-[28px] font-medium">{m(info.amount)}</dd>
            </div>
          </dl>
          {info.status === "paid" ? (
            <div className="mt-6 rounded-2xl bg-lav p-6">
              <p className="font-medium">{t("pay.already")}</p>
              <ButtonLink href={`/account/orders/${encodeURIComponent(info.orderId)}`} className="mt-5">{t("co.track")}</ButtonLink>
            </div>
          ) : !info.enabled ? (
            <div className="mt-6 rounded-2xl bg-mist p-6">
              <Landmark size={22} className="text-violet" />
              <p className="mt-3 leading-relaxed text-ink/80">{t("pay.unavailable")}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-ink/80">{t("co.bank")}</p>
            </div>
          ) : (
            <>
              <Button size="lg" variant="accent" className="mt-6 w-full" onClick={pay} disabled={busy} aria-busy={busy}>
                {busy ? <Loader2 size={18} className="animate-spin" /> : <Lock size={16} />} {t("co.pay")} <span className="num">{m(info.amount)}</span>
              </Button>
              {err && (
                <p role="alert" className="mt-4 rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">
                  {t("pay.gatewayErr")}
                  {reason && <span className="mt-1 block text-[12px] opacity-80" dir="ltr">{reason}</span>}
                </p>
              )}
              <p className="mt-4 flex items-start gap-2 text-[13px] leading-relaxed text-graphite"><Lock size={13} className="mt-0.5 shrink-0" /> {t("pay.secure")}</p>
            </>
          )}
        </>
      )}
    </section>
  );
}
