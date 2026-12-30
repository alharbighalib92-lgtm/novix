"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { CircleAlert, Landmark, Loader2, Lock, WalletCards } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { paymentInfo, startPayment } from "@/server/actions";
import { useStore, useSessionUser } from "@/lib/store";
import { useHydrated, useT } from "@/lib/use-t";
import { HOLD, leaveToPay, usePayReturn, wait } from "@/lib/pay-trip";
import { AuthForm } from "@/components/account/auth-form";
import { PayBox } from "@/components/site/pay-box";
import { PayScreen, type PayPhase } from "@/components/site/pay-screen";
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
  const refresh = useStore((s) => s.refresh);
  const dropCart = useStore((s) => s.dropCart);
  const router = useRouter();
  const q = useSearchParams();
  // From the checkout, where the customer already chose to pay by card: the payment page opens by itself.
  const go = useRef(q.get("go") === "1");
  /** "no": the gateway or the wallet turned it down. "left": the customer is back and nothing says why, maybe they never tried. */
  const [refused, setRefused] = useState<"no" | "left" | null>(q.get("paid") === "no" ? "no" : null);
  const [screen, setScreen] = useState<PayPhase | null>(null);
  /** Counts the visits to the payment page, so an older check never speaks over a newer one. */
  const trip = useRef(0);
  const home = `/account/orders/${encodeURIComponent(id)}`;

  /** The order is in: its service leaves the cart, with what was filled in for it. */
  const placed = () => {
    const o = useStore.getState().orders.find((x) => x.id === id);
    if (o) dropCart(o.serviceId);
  };

  /** Plays the accepted screen and moves on to the order. */
  const arrive = async (to = home) => {
    trip.current++;
    setScreen("ok");
    await Promise.all([refresh().catch(() => {}), wait(HOLD)]);
    placed();
    router.replace(to);
  };

  const refuse = async () => {
    setScreen("no");
    await wait(HOLD);
    setScreen(null);
  };

  // Here again without having been sent back by Tuwaiq Pay: the payment was refused or left unfinished.
  usePayReturn(!!user, (x) => x === id, async () => {
    const mine = ++trip.current;
    setBusy(false);
    setErr(false);
    setScreen("wait");
    let heard = false;
    // After the outcome is shown it's still watched for a while, in case the confirmation is only late.
    for (const [i, s] of [0, 1, 1.5, 4, 8, 15, 30].entries()) {
      await wait(s * 1000);
      if (trip.current !== mine) return;
      const r = await paymentInfo(id).catch(() => null);
      if (trip.current !== mine) return;
      if (r) {
        heard = true;
        setInfo(r);
        if (r.status === "paid" || r.accepted) return arrive(r.status === "paid" ? home : `${home}?paid=ok`);
        if (r.claimed) return router.replace(`${home}?paid=1`);
        if (r.cancelled) return setScreen(null);
      }
      if (i !== 2) continue;
      // Without an answer from the site there's nothing to say about the payment.
      if (!heard) return setScreen(null);
      setRefused("left");
      await refuse();
    }
  });
  useEffect(
    () => () => {
      trip.current = -1;
    },
    [],
  );

  const payWallet = async () => {
    setWBusy(true);
    setWErr(false);
    try {
      const r = await payWithWallet(id);
      if (r === "paid") {
        placed();
        return router.push(home);
      }
      if (r === null) return arrive();
      setRefused(null);
      await refuse();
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
      placed();
      return router.push(home);
    } catch {
      setTErr(true);
    }
    setTBusy(false);
  };

  const pay = async () => {
    if (info?.needPhone && !mobile(phone)) return setPhoneErr(true);
    setBusy(true);
    setErr(false);
    try {
      const r = await startPayment(id, { phone, english: locale === "en" });
      if ("url" in r) {
        trip.current++;
        setRefused(null);
        leaveToPay(id);
        return window.location.assign(r.url);
      }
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

  const open = useEffectEvent((r: Info) => {
    go.current = false;
    window.history.replaceState(null, "", window.location.pathname);
    if (r && r.enabled && r.status === "pending" && !r.needPhone && !r.claimed && !r.cancelled && !r.waiting) pay();
  });

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let live = true;
    paymentInfo(id)
      .then((r) => {
        if (!live) return;
        setInfo(r);
        if (go.current) open(r);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [id, userId]);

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
      <PayScreen phase={screen} title={screen === "no" && refused === "left" ? t("pay.notYetT") : undefined} note={t(screen === "ok" ? "pay.toOrder" : "pay.toPay")} />
      <h1 className="display text-[clamp(32px,4vw,48px)] font-semibold">{t("pay.title")}</h1>
      {refused && info && info.status === "pending" && !info.claimed && !info.cancelled && (
        <p role="alert" className="mt-6 flex items-start gap-3 rounded-2xl bg-bad/8 px-5 py-4 text-[15px] leading-relaxed text-bad">
          <CircleAlert size={20} className="mt-0.5 shrink-0" /> {t(refused === "no" ? "pay.refusedD" : "pay.notYet")}
        </p>
      )}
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
                <Link href={`/account/wallet?topup=${Math.ceil(Math.max(5, info.amount - info.wallet))}`} className="inline-flex h-9 items-center rounded-full bg-ink px-4 text-[13px] font-medium text-paper hover:bg-violet">{t("co.wTop")}</Link>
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
                    <Input id={fid} name="phone" required aria-describedby={by} aria-invalid={phoneErr} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="rtl:text-right" placeholder="05XXXXXXXX" value={phone} onChange={(e) => { setPhone(e.target.value); setPhoneErr(false); }} />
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
