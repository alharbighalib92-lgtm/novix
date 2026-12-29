"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Landmark, Loader2, Lock, WalletCards } from "lucide-react";
import { useRouter } from "next/navigation";
import { paymentInfo, startPayment } from "@/server/actions";
import { useStore, useSessionUser } from "@/lib/store";
import { useHydrated, useT } from "@/lib/use-t";
import { AuthForm } from "@/components/account/auth-form";
import { PayBox } from "@/components/site/pay-box";
import { BankDetails } from "@/components/site/bank-details";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { mobile } from "@/lib/phone";

type Info = Awaited<ReturnType<typeof paymentInfo>>;

export function PayOrder({ id }: { id: string }) {
  const { t, m, locale } = useT();
  const hydrated = useHydrated();
  const user = useSessionUser();
  const [info, setInfo] = useState<Info | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const [reason, setReason] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneErr, setPhoneErr] = useState(false);
  const [wBusy, setWBusy] = useState(false);
  const [wErr, setWErr] = useState(false);
  const [tBusy, setTBusy] = useState(false);
  const [tErr, setTErr] = useState(false);
  const payByTransfer = useStore((s) => s.payByTransfer);
  const payWithWallet = useStore((s) => s.payWithWallet);
  const router = useRouter();

  const payWallet = async () => {
    setWBusy(true);
    setWErr(false);
    try {
      const r = await payWithWallet(id);
      if (r === null || r === "paid") return router.push(`/account/orders/${encodeURIComponent(id)}`);
      setWErr(true);
    } catch {
      setWErr(true);
    }
    setWBusy(false);
  };

  const payTransfer = async () => {
    setTBusy(true);
    setTErr(false);
    try {
      await payByTransfer(id);
      return router.push(`/account/orders/${encodeURIComponent(id)}`);
    } catch {
      setTErr(true);
    }
    setTBusy(false);
  };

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
    if (info?.needPhone && !mobile(phone)) return setPhoneErr(true);
    setBusy(true);
    setErr(false);
    try {
      const r = await startPayment(id, { phone, english: locale === "en" });
      if ("url" in r) return window.location.assign(r.url);
      if (r.error === "paid") setInfo((i) => (i ? { ...i, status: "paid" } : i));
      else if (r.error === "phone") {
        setInfo((i) => (i ? { ...i, needPhone: true } : i));
        setPhoneErr(true);
      }
      else {
        setErr(true);
        setReason(r.reason ?? "");
      }
    } catch {
      setErr(true);
      setReason("");
    }
    setBusy(false);
  };

  /** Bank details, or for an order that isn't placed yet the button that places it as a transfer. */
  const bank = info && (info.held ? (
    <div className="mt-4 rounded-2xl bg-mist p-5">
      <p className="text-[15px] leading-relaxed text-ink/80">{t("pay.byBankD")}</p>
      <Button size="lg" variant="outline" className="mt-4 w-full" onClick={payTransfer} disabled={tBusy} aria-busy={tBusy}>
        {tBusy ? <Loader2 size={18} className="animate-spin" /> : <Landmark size={17} />} {t("pay.byBank")}
      </Button>
      {tErr && <p role="alert" className="mt-3 rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">{t("auth.err.network")}</p>}
    </div>
  ) : (
    <BankDetails orderId={info.orderId} amount={info.amount} className="mt-4" />
  ));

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
      ) : info.waiting ? (
        <div className="mt-6 rounded-2xl bg-lav p-6">
          <p className="leading-relaxed">{t("open.waitD")}</p>
          <ButtonLink href={`/account/orders/${encodeURIComponent(info.orderId)}`} className="mt-5">{t("co.track")}</ButtonLink>
        </div>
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
          {info.held && !info.claimed && <p className="mt-4 text-[14px] leading-relaxed text-graphite">{t("pay.heldD")}</p>}
          {info.status !== "paid" && !info.cancelled && !info.claimed && info.wallet > 0 && (
            info.wallet + 0.005 >= info.amount ? (
              <div className="mt-6 overflow-hidden rounded-2xl bg-gradient-to-br from-violet to-violet-deep p-6 text-paper">
                <p className="flex items-center gap-2 font-medium"><WalletCards size={20} /> {t("pay.wallet")}</p>
                <p className="mt-1 text-[14px] text-paper/75">{t("pay.walletD").replace("{x}", m(info.wallet))}</p>
                <Button size="lg" variant="inverse" className="mt-5 w-full" onClick={payWallet} disabled={wBusy} aria-busy={wBusy}>
                  {wBusy ? <Loader2 size={18} className="animate-spin" /> : <WalletCards size={17} />} {t("co.payWallet")} <span className="num">{m(info.amount)}</span>
                </Button>
                {wErr && <p role="alert" className="mt-3 rounded-xl bg-paper/15 px-4 py-2.5 text-sm">{t("pay.walletErr")}</p>}
              </div>
            ) : (
              <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl bg-mist px-4 py-3 text-[14px] text-graphite">
                <WalletCards size={16} className="text-violet" />
                <span className="flex-1">{t("pay.walletLow").replace("{x}", m(info.wallet))}</span>
                <Link href={`/account/wallet?topup=${Math.ceil(Math.max(10, info.amount - info.wallet))}`} className="inline-flex h-9 items-center rounded-full bg-ink px-4 text-[13px] font-medium text-paper hover:bg-violet">{t("co.wTop")}</Link>
              </div>
            )
          )}
          {info.status === "paid" ? (
            <div className="mt-6 rounded-2xl bg-lav p-6">
              <p className="font-medium">{t("pay.already")}</p>
              <ButtonLink href={`/account/orders/${encodeURIComponent(info.orderId)}`} className="mt-5">{t("co.track")}</ButtonLink>
            </div>
          ) : info.claimed && !info.cancelled ? (
            <div className="mt-6 rounded-2xl bg-lav p-6">
              <p className="leading-relaxed">{t(info.accepted ? "pay.acceptedD" : "pay.confirmingD")}</p>
              <ButtonLink href={`/account/orders/${encodeURIComponent(info.orderId)}`} className="mt-5">{t("co.track")}</ButtonLink>
            </div>
          ) : !info.enabled ? (
            !info.cancelled && (
              <>
                <p className="mt-6 leading-relaxed text-ink/80">{t("pay.unavailable")}</p>
                {bank}
              </>
            )
          ) : info.cancelled ? null : (
            <>
              <PayBox>
              {info.needPhone && (
                <Field label={t("pay.phone")} hint={t("pay.phoneHint")} error={phoneErr ? t("pay.phoneErr") : undefined} className="mt-6">
                  {(fid, by) => (
                    <Input id={fid} aria-describedby={by} aria-invalid={phoneErr} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="rtl:text-right" placeholder="05XXXXXXXX" value={phone} onChange={(e) => { setPhone(e.target.value); setPhoneErr(false); }} />
                  )}
                </Field>
              )}
              <Button size="lg" variant="accent" className="mt-6 w-full" onClick={pay} disabled={busy} aria-busy={busy}>
                {busy ? <Loader2 size={18} className="animate-spin" /> : <Lock size={16} />} {t("co.pay")} <span className="num">{m(info.amount)}</span>
              </Button>
              {err && (
                <p role="alert" className="mt-4 rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">
                  {t("pay.gatewayErr")}
                  {reason && <span className="mt-1 block text-[12px] opacity-80" dir="ltr">{reason}</span>}
                </p>
              )}
              </PayBox>
              <h2 className="mt-10 text-[18px] font-semibold">{t("pay.orBank")}</h2>
              {bank}
            </>
          )}
        </>
      )}
    </section>
  );
}
