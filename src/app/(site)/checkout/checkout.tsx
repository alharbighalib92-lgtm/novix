"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Check, CreditCard, Landmark, Lock, Loader2, MessagesSquare, Plus, WalletCards } from "lucide-react";
import { useStore, useSessionUser } from "@/lib/store";
import { useT, useHydrated } from "@/lib/use-t";
import { computeTotals, couponError } from "@/lib/pricing";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ServiceIcon } from "@/components/ui/icon";
import { AuthForm } from "@/components/account/auth-form";
import { ArrowIcon } from "@/components/site/arrow";
import { Workstation } from "@/components/three";
import { Logo } from "@/components/site/logo";
import { cx } from "@/lib/format";
import type { DictKey } from "@/lib/i18n";
import type { Coupon, Order, PaymentMethod } from "@/lib/types";

const STEPS = ["package", "brief", "extras", "payment"] as const;
const ease = [0.16, 1, 0.3, 1] as const;

export function Checkout() {
  const { t, p, m, locale } = useT();
  const hydrated = useHydrated();
  const q = useSearchParams();
  const all = useStore((s) => s.services);
  const addons = useStore((s) => s.addons);
  const placeOrder = useStore((s) => s.placeOrder);
  const checkCoupon = useStore((s) => s.checkCoupon);
  const online = useStore((s) => s.pay.online);
  const walletBal = useStore((s) => s.wallets.find((w) => w.userId === s.sessionUserId)?.balance ?? 0);
  const payWithWallet = useStore((s) => s.payWithWallet);
  const router = useRouter();
  const user = useSessionUser();
  const services = all.filter((s) => s.active).sort((a, b) => a.sort - b.sort);

  const initSvc = services.find((s) => s.slug === q.get("service"));
  const [serviceId, setServiceId] = useState(initSvc?.id ?? services[0]?.id);
  const svc = services.find((s) => s.id === serviceId) ?? services[0];
  const [packageId, setPackageId] = useState(
    initSvc?.packages.find((k) => k.id === q.get("package"))?.id ??
      (initSvc ?? services[0])?.packages.find((k) => k.popular)?.id ??
      (initSvc ?? services[0])?.packages[0]?.id,
  );
  const pkg = svc?.packages.find((k) => k.id === packageId) ?? svc?.packages[0];
  const [step, setStep] = useState(initSvc && q.get("package") ? 1 : 0);
  const [dir, setDir] = useState(1);
  const [brief, setBrief] = useState<Order["brief"]>({ projectName: "", description: "", links: "", deadline: "", language: "both" });
  const [briefErr, setBriefErr] = useState<Record<string, string>>({});
  const [chosen, setChosen] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [codeErr, setCodeErr] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [picked, setMethod] = useState<PaymentMethod | null>(null);
  const [busy, setBusy] = useState(false);
  const [payErr, setPayErr] = useState(false);
  const [done, setDone] = useState<Order | null>(null);

  const chosenAddons = addons.filter((a) => chosen.includes(a.id));
  const base = (pkg?.price ?? 0) + chosenAddons.reduce((n, a) => n + a.price, 0);
  const validCoupon = coupon && !couponError(coupon, base) ? coupon : null;
  const totals = computeTotals(pkg?.price ?? 0, chosenAddons, validCoupon);
  const canWallet = totals.total > 0 && walletBal + 0.005 >= totals.total;
  const fallback: PaymentMethod = online ? "card" : "transfer";
  const method: PaymentMethod = picked === null ? (canWallet ? "wallet" : fallback) : picked === "wallet" ? (canWallet ? "wallet" : fallback) : online ? picked : "transfer";
  const days = (pkg?.deliveryDays ?? 0) + chosenAddons.reduce((n, a) => n + a.days, 0) - (chosen.includes("add-rush") ? Math.round((pkg?.deliveryDays ?? 0) * 0.3) : 0);
  const monthly = svc?.slug === "website-maintenance";

  const go = (n: number) => {
    setDir(n > step ? 1 : -1);
    setStep(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const nextFromBrief = () => {
    const e: Record<string, string> = {};
    if (!brief.projectName.trim()) e.projectName = t("co.err.required");
    if (!brief.description.trim()) e.description = t("co.err.required");
    setBriefErr(e);
    if (!Object.keys(e).length) go(2);
  };

  const applyCode = async () => {
    if (!code.trim() || checking) return;
    setChecking(true);
    try {
      const c = await checkCoupon(code, base);
      setCoupon(c);
      setCodeErr(c ? null : t("co.couponBad"));
    } catch {
      setCodeErr(t("auth.err.network"));
    } finally {
      setChecking(false);
    }
  };

  const pay = async () => {
    setBusy(true);
    setPayErr(false);
    try {
      const o = await placeOrder({
        serviceId: svc.id,
        packageId: pkg!.id,
        addonIds: chosen,
        brief,
        couponCode: validCoupon?.code,
        method,
      });
      if (method === "transfer") {
        setDone(o);
        window.scrollTo({ top: 0 });
      } else if (method === "wallet") {
        const err = await payWithWallet(o.id);
        router.push(err ? `/pay/${encodeURIComponent(o.id)}` : `/account/orders/${encodeURIComponent(o.id)}`);
      } else {
        router.push(`/pay/${encodeURIComponent(o.id)}`);
      }
    } catch {
      setPayErr(true);
      setBusy(false);
    }
  };

  if (!svc || !pkg) return null;

  if (done) {
    return (
      <section className="wrap grid gap-12 py-16 md:py-24 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease }} className="flex h-16 w-16 items-center justify-center rounded-full bg-violet text-paper">
            <Landmark size={28} />
          </motion.div>
          <h1 className="display mt-8 text-[clamp(40px,5vw,64px)] font-semibold">{t("co.done")}</h1>
          <p className="mt-5 text-lg text-graphite">{t("co.donePending")}</p>
          <p className="display num mt-3 text-[clamp(34px,5vw,56px)] font-medium text-violet" dir="ltr">{done.id}</p>
          <p className="mt-6 rounded-2xl bg-mist p-5 text-[15px] leading-relaxed text-ink/80">{t("co.bank")}</p>
          <h2 className="mt-10 text-[20px] font-semibold">{t("co.next")}</h2>
          <ol className="mt-5 flex flex-col gap-4">
            {(["co.next1", "co.next2", "co.next3"] as DictKey[]).map((k, i) => (
              <li key={k} className="flex gap-4 text-[16px]">
                <span className="num flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lav text-sm font-medium text-violet">{i + 1}</span>
                <span className="pt-0.5 text-ink/80">{t(k)}</span>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href={`/account/orders/${done.id}#chat`} size="lg" variant="accent">
              <MessagesSquare size={18} /> {t("chat.open")}
            </ButtonLink>
            <ButtonLink href={`/account/orders/${done.id}`} size="lg" variant="outline">
              {t("co.track")} <ArrowIcon />
            </ButtonLink>
          </div>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2, ease }}
          className="overflow-hidden rounded-[var(--radius-card)] bg-ink lg:col-span-6"
        >
          <Workstation stage="received" pct={8} orderId={done.id} className="h-[360px] md:h-[480px]" label={t("stage.received")} />
        </motion.div>
      </section>
    );
  }

  return (
    <section className="wrap pt-10 pb-24 md:pt-14">
      <h1 className="display text-[clamp(36px,4.6vw,60px)] font-semibold">{t("co.title")}</h1>

      {/* Stepper */}
      <ol className="mt-8 flex gap-2 overflow-x-auto pb-1" aria-label="Steps">
        {STEPS.map((s, i) => {
          const state = i < step ? "done" : i === step ? "now" : "next";
          return (
            <li key={s} className="min-w-0 flex-1">
              <button
                type="button"
                disabled={i > step}
                onClick={() => i < step && go(i)}
                aria-current={state === "now" ? "step" : undefined}
                className="group w-full text-start disabled:cursor-default"
              >
                <span className="block h-1 overflow-hidden rounded-full bg-line">
                  <motion.span
                    className="block h-full bg-violet"
                    initial={false}
                    animate={{ width: state === "next" ? "0%" : "100%" }}
                    transition={{ duration: 0.5, ease }}
                  />
                </span>
                <span className={cx("mt-3 flex items-center gap-1.5 truncate text-[13px] sm:gap-2 sm:text-sm", state === "next" ? "text-graphite" : "text-ink font-medium")}>
                  {state === "done" ? <Check size={15} className="text-violet" /> : <span className="num text-graphite">{i + 1}</span>}
                  {t(`co.step.${s}` as DictKey)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-12 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7 xl:col-span-8">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div
              key={step}
              custom={dir}
              initial={{ opacity: 0, x: (locale === "ar" ? -1 : 1) * dir * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: (locale === "ar" ? 1 : -1) * dir * 24 }}
              transition={{ duration: 0.35, ease }}
            >
              {step === 0 && (
                <div className="flex flex-col gap-10">
                  <fieldset>
                    <legend className="text-[20px] font-semibold">{t("co.pickService")}</legend>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      {services.map((s) => (
                        <label key={s.id} className={cx("flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition-colors", s.id === svc.id ? "border-violet bg-lav/50" : "border-line hover:border-ink/40")}>
                          <input
                            type="radio"
                            name="service"
                            className="sr-only"
                            checked={s.id === svc.id}
                            onChange={() => {
                              setServiceId(s.id);
                              setPackageId(s.packages.find((k) => k.popular)?.id ?? s.packages[0]?.id);
                            }}
                          />
                          <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", s.id === svc.id ? "bg-violet text-paper" : "bg-mist text-ink")}>
                            <ServiceIcon name={s.icon} size={19} />
                          </span>
                          <span className="text-[15px] font-medium">{p(s.name)}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend className="text-[20px] font-semibold">{t("co.pickPackage")}</legend>
                    <div className="mt-5 grid gap-3 md:grid-cols-3">
                      {svc.packages.map((k) => (
                        <label key={k.id} className={cx("relative flex cursor-pointer flex-col rounded-2xl border p-5 transition-colors", k.id === pkg.id ? "border-violet bg-lav/50" : "border-line hover:border-ink/40")}>
                          <input type="radio" name="package" className="sr-only" checked={k.id === pkg.id} onChange={() => setPackageId(k.id)} />
                          <span className="flex items-center justify-between">
                            <span className="font-semibold">{p(k.name)}</span>
                            <span className={cx("flex h-5 w-5 items-center justify-center rounded-full border", k.id === pkg.id ? "border-violet bg-violet text-paper" : "border-line")}>
                              {k.id === pkg.id && <Check size={12} strokeWidth={3} />}
                            </span>
                          </span>
                          <span className="display num mt-4 text-[24px] font-medium">{m(k.price)}</span>
                          <span className="mt-1 text-[13px] text-graphite">
                            {monthly ? t("services.monthly") : `${k.deliveryDays} ${t("services.days")}`}
                          </span>
                          <ul className="mt-4 flex flex-col gap-1.5 text-[13.5px] text-ink/75">
                            {k.features[locale].slice(0, 4).map((f) => (
                              <li key={f} className="flex gap-2"><Check size={14} className="mt-0.5 shrink-0 text-violet" />{f}</li>
                            ))}
                          </ul>
                          {k.popular && <span className="mt-4 self-start rounded-md bg-ink px-2 py-0.5 text-[11.5px] text-paper">{t("services.popular")}</span>}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div><Button size="lg" onClick={() => go(1)}>{t("co.continue")} <ArrowIcon /></Button></div>
                </div>
              )}

              {step === 1 && (
                <div className="flex flex-col gap-6">
                  <Field label={t("co.projectName")} error={briefErr.projectName}>
                    {(id, d) => <Input id={id} aria-describedby={d} aria-invalid={!!briefErr.projectName} placeholder={t("co.projectNamePh")} value={brief.projectName} onChange={(e) => setBrief({ ...brief, projectName: e.target.value })} />}
                  </Field>
                  <Field label={t("co.description")} error={briefErr.description}>
                    {(id, d) => <Textarea id={id} aria-describedby={d} aria-invalid={!!briefErr.description} rows={6} placeholder={t("co.descriptionPh")} value={brief.description} onChange={(e) => setBrief({ ...brief, description: e.target.value })} />}
                  </Field>
                  <Field label={t("co.links")}>
                    {(id) => <Textarea id={id} rows={3} className="min-h-24" placeholder={t("co.linksPh")} value={brief.links} onChange={(e) => setBrief({ ...brief, links: e.target.value })} />}
                  </Field>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Field label={t("co.deadline")}>
                      {(id) => <Input id={id} type="date" value={brief.deadline} onChange={(e) => setBrief({ ...brief, deadline: e.target.value })} />}
                    </Field>
                    <fieldset className="flex flex-col gap-2">
                      <legend className="mb-2 text-sm font-medium">{t("co.language")}</legend>
                      <div className="flex h-12 rounded-[var(--radius-field)] border border-line p-1">
                        {(["ar", "en", "both"] as const).map((l) => (
                          <label key={l} className={cx("flex flex-1 cursor-pointer items-center justify-center rounded-[10px] text-[13.5px] transition-colors", brief.language === l ? "bg-ink text-paper" : "text-graphite hover:text-ink")}>
                            <input type="radio" name="lang" className="sr-only" checked={brief.language === l} onChange={() => setBrief({ ...brief, language: l })} />
                            {t(`co.lang.${l}` as DictKey)}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <Button variant="outline" size="lg" onClick={() => go(0)}>{t("co.back")}</Button>
                    <Button size="lg" onClick={nextFromBrief}>{t("co.continue")} <ArrowIcon /></Button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="flex flex-col gap-8">
                  <div>
                    <h2 className="text-[20px] font-semibold">{t("co.extras")}</h2>
                    <p className="mt-1 text-[15px] text-graphite">{t("co.extrasD")}</p>
                    <div className="mt-5 flex flex-col gap-3">
                      {addons.map((a) => {
                        const on = chosen.includes(a.id);
                        return (
                          <label key={a.id} className={cx("flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition-colors", on ? "border-violet bg-lav/50" : "border-line hover:border-ink/40")}>
                            <input type="checkbox" className="sr-only" checked={on} onChange={() => setChosen((c) => (on ? c.filter((x) => x !== a.id) : [...c, a.id]))} />
                            <span className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors", on ? "border-violet bg-violet text-paper" : "border-ink/25")}>
                              {on && <Check size={13} strokeWidth={3} />}
                            </span>
                            <span className="flex-1 text-[15px]">{p(a.name)}</span>
                            <span className="num text-[15px] font-medium">+{m(a.price)}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" size="lg" onClick={() => go(1)}>{t("co.back")}</Button>
                    <Button size="lg" onClick={() => go(3)}>{t("co.continue")} <ArrowIcon /></Button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="flex flex-col gap-8">
                  {!hydrated ? null : !user ? (
                    <div className="rounded-[var(--radius-card)] border border-line p-8">
                      <h2 className="text-[22px] font-semibold">{t("co.signInFirst")}</h2>
                      <p className="mt-1 mb-6 text-graphite">{t("co.signInFirstD")}</p>
                      <AuthForm initialMode="up" />
                    </div>
                  ) : (
                    <>
                      <fieldset>
                        <legend className="text-[20px] font-semibold">{t("co.method")}</legend>

                        {/* NOVIX wallet: the featured option */}
                        <label
                          className={cx(
                            "group relative mt-5 flex cursor-pointer flex-col gap-5 overflow-hidden rounded-[24px] border p-4 transition-all sm:flex-row sm:items-center sm:p-5",
                            method === "wallet" ? "border-violet bg-lav/60 shadow-[0_18px_50px_-20px_rgba(107,44,245,.55)]" : "border-line hover:border-ink/40",
                            !canWallet && "cursor-default",
                          )}
                        >
                          <input type="radio" name="method" className="sr-only" checked={method === "wallet"} disabled={!canWallet} onChange={() => setMethod("wallet")} />
                          <span aria-hidden="true" className="relative flex aspect-[1.586] w-full shrink-0 flex-col justify-between overflow-hidden rounded-2xl bg-black p-3.5 text-white shadow-lg sm:w-[190px]">
                            <span className="absolute -end-8 -top-10 h-28 w-28 rounded-full bg-violet/80 blur-2xl" />
                            <span className="absolute -bottom-12 -start-6 h-24 w-24 rounded-full bg-[#2d0f8f] blur-2xl" />
                            <span className="relative flex items-center justify-between">
                              <Logo inverse className="text-[13px]" />
                              <span className="rounded-full border border-white/25 px-1.5 py-px text-[8.5px] tracking-wider">WALLET</span>
                            </span>
                            <span className="relative">
                              <span className="block text-[9.5px] text-white/60">{t("wal.balance")}</span>
                              <span className="display num block text-[20px] font-semibold leading-tight">{m(walletBal)}</span>
                            </span>
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2 text-[17px] font-semibold">
                              <WalletCards size={19} className="text-violet" /> {t("co.wallet")}
                            </span>
                            {canWallet ? (
                              <>
                                <span className="mt-1 block text-[14px] text-graphite">{t("co.walletD").replace("{x}", m(walletBal))}</span>
                                <span className="num mt-3 inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1 text-[13px] text-ink/80">
                                  {t("co.wAfter").replace("{x}", m(Math.max(0, walletBal - totals.total)))}
                                </span>
                              </>
                            ) : (
                              <span className="mt-2 flex flex-wrap items-center gap-3">
                                <span className="num rounded-full bg-mist px-3 py-1 text-[13px] text-graphite">
                                  {t("co.wNeed").replace("{x}", m(Math.max(0, totals.total - walletBal)))}
                                </span>
                                <Link
                                  href={`/account/wallet?topup=${Math.ceil(Math.max(10, totals.total - walletBal))}`}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-medium text-paper hover:bg-violet"
                                >
                                  <Plus size={15} /> {t("co.wTop")}
                                </Link>
                              </span>
                            )}
                          </span>
                          <span
                            aria-hidden="true"
                            className={cx(
                              "absolute end-4 top-4 flex h-6 w-6 items-center justify-center rounded-full border transition-colors sm:static",
                              method === "wallet" ? "border-violet bg-violet text-white" : "border-line bg-paper text-transparent",
                              !canWallet && "hidden",
                            )}
                          >
                            <Check size={14} strokeWidth={3} />
                          </span>
                        </label>

                        <p className="mt-6 mb-3 text-[13.5px] text-graphite">{t("co.wOr")}</p>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {([
                            ["card", CreditCard, "co.card", "co.cardD"],
                            ["transfer", Landmark, "co.transfer", "co.transferD"],
                          ] as const).filter(([k]) => online || k === "transfer").map(([k, Icon, l, d]) => (
                            <label key={k} className={cx("flex cursor-pointer items-center gap-4 rounded-2xl border p-5 transition-colors", method === k ? "border-violet bg-lav/50" : "border-line hover:border-ink/40")}>
                              <input type="radio" name="method" className="sr-only" checked={method === k} onChange={() => setMethod(k)} />
                              <Icon size={22} strokeWidth={1.6} className={cx("shrink-0", method === k && "text-violet")} />
                              <span className="flex-1">
                                <span className="block font-medium">{t(l)}</span>
                                <span className="mt-0.5 block text-[13px] text-graphite">{t(d)}</span>
                              </span>
                              <span aria-hidden="true" className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", method === k ? "border-violet bg-violet text-white" : "border-line text-transparent")}>
                                <Check size={12} strokeWidth={3} />
                              </span>
                            </label>
                          ))}
                        </div>
                      </fieldset>

                      {method === "card" && <p className="rounded-2xl bg-mist p-5 text-[15px] leading-relaxed text-ink/80">{t("co.cardNext")}</p>}
                      {!online && <p className="text-[13px] text-graphite">{t("co.onlineSoon")}</p>}
                      {method === "transfer" && <p className="rounded-2xl bg-mist p-5 text-[15px] leading-relaxed text-ink/80">{t("co.bank")}</p>}

                      <div className="flex flex-wrap items-center gap-3">
                        <Button variant="outline" size="lg" onClick={() => go(2)} disabled={busy}>{t("co.back")}</Button>
                        <Button size="lg" variant="accent" onClick={pay} disabled={busy} aria-live="polite">
                          {busy ? (
                            <><Loader2 size={18} className="animate-spin" /> {t("co.processing")}</>
                          ) : method === "transfer" ? (
                            t("co.placeOrder")
                          ) : method === "wallet" ? (
                            <><WalletCards size={17} /> {t("co.payWallet")} <span className="num">{m(totals.total)}</span></>
                          ) : (
                            <><Lock size={16} /> {t("co.pay")} <span className="num">{m(totals.total)}</span></>
                          )}
                        </Button>
                      </div>
                      <p className="text-[13px] leading-relaxed text-graphite">
                        {t("co.agree.pre")}
                        <Link href="/terms" target="_blank" className="text-ink underline underline-offset-2 hover:text-violet">{t("co.agree.terms")}</Link>
                        {t("co.agree.and")}
                        <Link href="/refund" target="_blank" className="text-ink underline underline-offset-2 hover:text-violet">{t("co.agree.refund")}</Link>.
                      </p>
                      {payErr && <p role="alert" className="rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">{t("co.err.order")}</p>}
                      <p className="flex items-center gap-2 text-[13px] text-graphite"><Lock size={13} /> {t("co.secure")}</p>
                    </>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5 xl:col-span-4">
          <div className="rounded-[var(--radius-card)] bg-ink p-7 text-paper lg:sticky lg:top-24">
            <h2 className="text-sm text-paper/50">{t("co.summary")}</h2>
            <div className="mt-5 flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet">
                <ServiceIcon name={svc.icon} size={20} />
              </span>
              <div>
                <p className="font-medium leading-snug">{p(svc.name)}</p>
                <p className="mt-0.5 text-sm text-paper/60">{p(pkg.name)}</p>
              </div>
            </div>
            <dl className="mt-6 flex flex-col gap-3 border-t border-paper/10 pt-5 text-[14.5px]">
              <Row label={p(pkg.name)} value={m(pkg.price)} />
              {chosenAddons.map((a) => <Row key={a.id} label={p(a.name)} value={`+${m(a.price)}`} muted />)}
              {totals.discount > 0 && <Row label={`${t("co.discount")} (${validCoupon?.code})`} value={`−${m(totals.discount)}`} accent />}
              <Row label={t("co.vat")} value={m(totals.vat)} muted />
            </dl>
            <div className="mt-5 flex items-baseline justify-between border-t border-paper/10 pt-5">
              <span className="text-paper/70">{t("co.total")}</span>
              <span className="display num text-[28px] font-medium">{m(totals.total)}</span>
            </div>
            {!monthly && (
              <p className="mt-2 text-[13px] text-paper/50">
                {t("co.delivery")}: <span className="num">{Math.max(days, 1)}</span> {t("services.days")}
              </p>
            )}

            {step >= 2 && (
              <div className="mt-6 border-t border-paper/10 pt-5">
                <label htmlFor="coupon" className="text-sm text-paper/70">{t("co.coupon")}</label>
                {validCoupon ? (
                  <div className="mt-2 flex items-center justify-between rounded-xl bg-paper/10 px-4 py-3 text-sm">
                    <span><Check size={14} className="me-1.5 inline text-violet" />{t("co.couponOk")}: <b>{validCoupon.code}</b></span>
                    <button className="text-paper/60 underline hover:text-paper" onClick={() => { setCoupon(null); setCode(""); }}>{t("co.remove")}</button>
                  </div>
                ) : (
                  <>
                    <div className="mt-2 flex gap-2">
                      <input
                        id="coupon"
                        value={code}
                        onChange={(e) => setCode(e.target.value.toUpperCase())}
                        onKeyDown={(e) => e.key === "Enter" && applyCode()}
                        placeholder="NOVIX10"
                        dir="ltr"
                        className="h-11 min-w-0 flex-1 rounded-xl border border-paper/15 bg-transparent px-4 text-sm uppercase text-paper placeholder:text-paper/30 focus:border-violet focus:outline-none"
                        aria-invalid={!!codeErr}
                        aria-describedby={codeErr ? "coupon-err" : undefined}
                      />
                      <Button variant="inverse" onClick={applyCode} disabled={!code.trim() || checking}>{checking ? <Loader2 size={16} className="animate-spin" /> : t("co.apply")}</Button>
                    </div>
                    {codeErr && <p id="coupon-err" role="alert" className="mt-2 text-[13px] text-[#ff9aa0]">{codeErr}</p>}
                  </>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}

function Row({ label, value, muted, accent }: { label: string; value: string; muted?: boolean; accent?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className={muted ? "text-paper/60" : accent ? "text-[#b99bff]" : "text-paper/85"}>{label}</dt>
      <dd className={cx("num shrink-0", accent && "text-[#b99bff]")}>{value}</dd>
    </div>
  );
}
