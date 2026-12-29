"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, CreditCard, FlaskConical, Loader2, Lock, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";

const PRESETS = [100, 250, 500, 1000];
type Method = "applepay" | "card";

/** Apple's mark, drawn simply for the Apple Pay choice. */
function AppleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 17 20" className={className} aria-hidden="true" fill="currentColor">
      <path d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.6 4.8 2 5.8 1.1 7.4c-1.9 3.2-.5 8 1.3 10.6.9 1.3 2 2.7 3.3 2.7 1.3-.1 1.8-.9 3.4-.9s2 .9 3.4.8c1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-3-4.4ZM11.5 3c.7-.9 1.2-2 1.1-3.2-1 .1-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.1.1 2.3-.6 3-1.5Z" />
    </svg>
  );
}

/** The customer tops up their wallet with Apple Pay or a card. Runs as a test payment until online payment is live. */
export function WalletTopUp() {
  const { t, m } = useT();
  const initial = Number(useSearchParams().get("topup")) || undefined;
  const pay = useStore((s) => s.pay);
  const topUp = useStore((s) => s.topUpWallet);
  const [amount, setAmount] = useState<number | null>(initial && initial >= 10 ? Math.ceil(initial) : 250);
  const [custom, setCustom] = useState(initial && !PRESETS.includes(Math.ceil(initial)) ? String(Math.ceil(initial)) : "");
  const [method, setMethod] = useState<Method>("applepay");
  const [sheet, setSheet] = useState(false);

  const value = custom ? Number(custom.replace(",", ".")) : amount ?? 0;
  const valid = Number.isFinite(value) && value >= 10 && value <= 20000;
  const available = pay.walletDemo;

  return (
    <div className="rounded-[var(--radius-card)] bg-ink p-6 text-paper">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[17px] font-semibold">{t("top.title")}</p>
        {available && (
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
              inputMode="decimal"
              value={custom}
              onChange={(e) => setCustom(e.target.value.replace(/[^\d.,]/g, ""))}
              placeholder={t("top.other")}
              className="num h-11 w-full rounded-xl border border-white/15 bg-white/5 px-3 text-[15px] text-paper placeholder:text-paper/40 focus:border-[#b69cff] focus:outline-none"
              dir="ltr"
            />
          </label>

          <div role="radiogroup" aria-label={t("top.method")} className="mt-4 grid grid-cols-2 gap-2">
            {([
              ["applepay", <span key="a" dir="ltr" className="inline-flex items-center gap-1"><AppleMark className="h-[18px] w-[15px]" /> Pay</span>, ""],
              ["card", <CreditCard key="c" size={18} />, t("top.card")],
            ] as const).map(([k, icon, label]) => (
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

          <button
            type="button"
            disabled={!valid}
            onClick={() => setSheet(true)}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-violet text-[15.5px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <Lock size={15} /> {t("top.cta").replace("{x}", valid ? m(value) : "")}
          </button>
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
