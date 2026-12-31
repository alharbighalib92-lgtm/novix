"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, CreditCard, FlaskConical, Loader2, Lock, X } from "lucide-react";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import { mobile } from "@/lib/phone";
import { useSessionUser, useStore } from "@/lib/store";
import { startTopUp } from "@/server/actions";
import { leaveToPay } from "@/lib/pay-trip";
import { AppleMark } from "@/components/site/pay-stage";
import { useApplePay } from "@/lib/apple-pay";

const PRESETS = [100, 250, 500, 1000];
type Method = "applepay" | "card";

/** The customer tops up their wallet on Tuwaiq Pay's page. Without online payment it can only run as a test. */
export function WalletTopUp() {
  const { t, m, locale } = useT();
  const user = useSessionUser();
  const initial = Number(useSearchParams().get("topup")) || undefined;
  const pay = useStore((s) => s.pay);
  const topUp = useStore((s) => s.topUpWallet);
  const [amount, setAmount] = useState<number | null>(initial && initial >= 5 ? Math.ceil(initial) : 250);
  const [custom, setCustom] = useState(initial && !PRESETS.includes(Math.ceil(initial)) ? String(Math.ceil(initial)) : "");
  const apple = useApplePay();
  const [picked, setMethod] = useState<Method>("applepay");
  const method: Method = apple ? picked : "card";
  const [sheet, setSheet] = useState(false);
  const [phone, setPhone] = useState("");
  const [askPhone, setAskPhone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const value = custom ? Number(custom.replace(",", ".")) : amount ?? 0;
  const valid = Number.isFinite(value) && value >= 5 && value <= 20000;
  const available = pay.online || pay.walletDemo;
  const needPhone = pay.online && (askPhone || !mobile(user?.phone));

  // Back from the payment page the browser may show this page as it was left.
  useEffect(() => {
    const back = () => setBusy(false);
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);

  const go = async () => {
    if (!pay.online) return setSheet(true);
    if (needPhone && !mobile(phone)) return setErr(t("pay.phoneErr"));
    setBusy(true);
    setErr(null);
    try {
      const r = await startTopUp({ amount: value, phone, english: locale === "en" });
      if ("url" in r) {
        leaveToPay(r.id);
        return window.location.assign(r.url);
      }
      if (r.error === "phone") setAskPhone(true);
      setErr(r.error === "phone" ? t("pay.phoneErr") : r.error === "amount" ? t("top.range") : `${t("pay.gatewayErr")}${r.reason ? ` (${r.reason})` : ""}`);
    } catch {
      setErr(t("auth.err.network"));
    }
    setBusy(false);
  };

  return (
    <div className="rounded-[var(--radius-card)] bg-ink p-6 text-paper">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[17px] font-semibold">{t("top.title")}</p>
        {!pay.online && pay.walletDemo && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#ffd76a]/15 px-2.5 py-1 text-[12px] font-medium text-[#ffd76a]">
            <FlaskConical size={13} /> {t("top.demo")}
          </span>
        )}
      </div>

      {!available ? (
        <p className="mt-3 text-[14.5px] leading-relaxed text-paper/70">{t("top.soon")}</p>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-4 gap-2">
            {PRESETS.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={!custom && amount === n}
                onClick={() => { setAmount(n); setCustom(""); }}
                className={cx("num h-11 rounded-xl border text-[15px] font-medium transition-colors", !custom && amount === n ? "border-[#b69cff] bg-violet text-white" : "border-white/15 hover:border-white/40")}
              >
                {n}
              </button>
            ))}
          </div>
          <label className="mt-2 block">
            <span className="sr-only">{t("top.other")}</span>
            <input
              name="amount"
              inputMode="decimal"
              value={custom}
              onChange={(e) => setCustom(e.target.value.replace(/[^\d.,]/g, ""))}
              placeholder={t("top.other")}
              className="num h-11 w-full rounded-xl border border-white/15 bg-white/5 px-3 text-[15px] text-paper placeholder:text-paper/40 focus:border-[#b69cff] focus:outline-none"
              dir="ltr"
            />
          </label>

          {pay.online ? (
            needPhone && (
              <label className="mt-4 block text-[13.5px] text-paper/70">
                {t("pay.phone")}
                <input name="phone" required type="tel" inputMode="tel" autoComplete="tel" dir="ltr" value={phone} onChange={(e) => { setPhone(e.target.value); setErr(null); }} placeholder="05XXXXXXXX" className="num mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-white/5 px-3 text-[15px] text-paper placeholder:text-paper/40 focus:border-[#b69cff] focus:outline-none" />
              </label>
            )
          ) : (
          <div role="radiogroup" aria-label={t("top.method")} className={cx("mt-4 grid gap-2", apple && "grid-cols-2")}>
            {([
              ["applepay", <span key="a" dir="ltr" className="inline-flex items-center gap-1"><AppleMark className="h-[18px] w-[15px]" /> Pay</span>, ""],
              ["card", <CreditCard key="c" size={18} />, t("top.card")],
            ] as const).filter(([k]) => apple || k === "card").map(([k, icon, label]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={method === k}
                aria-label={k === "applepay" ? "Apple Pay" : t("top.card")}
                onClick={() => setMethod(k)}
                className={cx(
                  "flex h-12 items-center justify-center gap-1.5 rounded-xl border text-[16px] font-semibold transition-colors",
                  method === k ? "border-white bg-white text-black" : "border-white/15 text-paper hover:border-white/40",
                )}
              >
                {icon} {label}
              </button>
            ))}
          </div>
          )}

          <button
            type="button"
            disabled={!valid || busy}
            aria-busy={busy}
            onClick={go}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-violet text-[15.5px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {busy ? <><Loader2 size={17} className="animate-spin" /> {t("top.opening")}</> : <><Lock size={15} /> {t("top.cta").replace("{x}", valid ? m(value) : "")}</>}
          </button>
          {err && <p role="alert" className="mt-2 text-[13px] text-[#ffb3b3]">{err}</p>}
          {pay.online && <p className="mt-3 text-center text-[12.5px] text-paper/55">{t(apple ? "top.via" : "top.viaCard")}</p>}
          {!valid && custom && <p className="mt-2 text-[12.5px] text-[#ffb3b3]">{t("top.range")}</p>}
        </>
      )}

      <AnimatePresence>{sheet && valid && <PaySheet amount={value} method={method} onClose={() => setSheet(false)} onPay={() => topUp(value, method)} />}</AnimatePresence>
    </div>
  );
}

function PaySheet({ amount, method, onClose, onPay }: { amount: number; method: Method; onClose: () => void; onPay: () => Promise<string | null> }) {
  const { t, m } = useT();
  const reduce = useReducedMotion();
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && state !== "busy" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose, state]);

  const go = async () => {
    setState("busy");
    await new Promise((r) => setTimeout(r, 1100));
    const err = await onPay().catch(() => "error");
    setState(err ? "error" : "done");
    if (!err) setTimeout(onClose, 1600);
  };

  const apple = method === "applepay";

  return (
    <motion.div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => state !== "busy" && onClose()}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={apple ? "Apple Pay" : t("top.card")}
        onClick={(e) => e.stopPropagation()}
        initial={reduce ? { opacity: 0 } : { y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={reduce ? { opacity: 0 } : { y: 60, opacity: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 28 }}
        className={cx("w-full max-w-[420px] rounded-t-[28px] p-6 sm:rounded-[28px]", apple ? "bg-[#1c1c1e] text-white" : "bg-paper text-ink")}
      >
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-[18px] font-semibold">
            {apple ? <span dir="ltr" className="inline-flex items-center gap-1"><AppleMark className="h-5 w-[17px]" /> Pay</span> : <><CreditCard size={19} /> {t("top.card")}</>}
          </p>
          <button type="button" onClick={onClose} disabled={state === "busy"} aria-label={t("nav.close")} className={cx("flex h-9 w-9 items-center justify-center rounded-full", apple ? "bg-white/10" : "bg-mist")}>
            <X size={17} />
          </button>
        </div>

        <p className={cx("mt-4 flex items-start gap-2 rounded-xl px-3 py-2.5 text-[13px] leading-relaxed", apple ? "bg-[#ffd76a]/12 text-[#ffd76a]" : "bg-[#fff7e0] text-[#7a5200]")}>
          <FlaskConical size={15} className="mt-0.5 shrink-0" /> {t("top.demoNote")}
        </p>

        <dl className={cx("mt-4 divide-y rounded-2xl text-[14.5px]", apple ? "divide-white/10 bg-white/5" : "divide-line border border-line")}>
          {apple ? (
            <div className="flex items-center justify-between px-4 py-3">
              <dt className="opacity-60">{t("top.cardLbl")}</dt>
              <dd className="num" dir="ltr">Test Card •••• 4242</dd>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between px-4 py-3">
                <dt className="text-graphite">{t("top.cardNo")}</dt>
                <dd className="num" dir="ltr">4242 4242 4242 4242</dd>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <dt className="text-graphite">{t("top.expiry")}</dt>
                <dd className="num" dir="ltr">12/30 · CVC 123</dd>
              </div>
            </>
          )}
          <div className="flex items-center justify-between px-4 py-3">
            <dt className={apple ? "opacity-60" : "text-graphite"}>{t("top.payTo")}</dt>
            <dd className="font-medium">NOVIX</dd>
          </div>
          <div className="flex items-center justify-between px-4 py-3.5">
            <dt className="font-semibold">{t("top.total")}</dt>
            <dd className="num text-[20px] font-semibold">{m(amount)}</dd>
          </div>
        </dl>

        {state === "error" && <p role="alert" className="mt-3 text-[13px] text-[#ff8a8a]">{t("top.err")}</p>}

        <button
          type="button"
          onClick={go}
          disabled={state === "busy" || state === "done"}
          className={cx(
            "mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl text-[16px] font-semibold transition-colors",
            state === "done" ? "bg-[#2fbf71] text-white" : apple ? "bg-white text-black" : "bg-violet text-white",
          )}
        >
          {state === "busy" ? (
            <><Loader2 size={18} className="animate-spin" /> {t("top.processing")}</>
          ) : state === "done" ? (
            <motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} className="flex items-center gap-2"><Check size={20} /> {t("top.done")}</motion.span>
          ) : apple ? (
            <><AppleMark className="h-[18px] w-[15px]" /> {t("top.payWith")}</>
          ) : (
            <><Lock size={16} /> {t("top.payCard").replace("{x}", m(amount))}</>
          )}
        </button>
      </motion.div>
    </motion.div>
  );
}
