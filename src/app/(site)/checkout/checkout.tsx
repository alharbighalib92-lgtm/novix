"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Check, Landmark, Lock, Loader2, MessagesSquare, Plus } from "lucide-react";
import { GIFT_CLIP, GIFT_PACKAGE, giftUsed } from "@/lib/brand";
import { useStore, useSessionUser } from "@/lib/store";
import { CrossedPrice, OffTag } from "@/components/site/off-tag";
import { ProductBadge } from "@/components/site/product-badge";
import { useT, useHydrated } from "@/lib/use-t";
import { computeTotals, couponError, regularPrice } from "@/lib/pricing";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ServiceIcon } from "@/components/ui/icon";
import { AuthForm } from "@/components/account/auth-form";
import { ArrowIcon } from "@/components/site/arrow";
import { Workstation } from "@/components/three";
import { PlatformLogo } from "@/components/site/platform-logo";
import { ProductShot, productFor } from "@/components/site/object";
import { PayCards, Receipt, SlideToPay, type PayKey } from "@/components/site/pay-stage";
import { BankDetails } from "@/components/site/bank-details";
import { NeedsForm, needsDone, type NeedAnswers } from "@/components/site/needs";
import { PayScreen, type PayPhase } from "@/components/site/pay-screen";
import { showFirstError } from "@/lib/form";
import { HOLD, wait } from "@/lib/pay-trip";
import { useApplePay } from "@/lib/apple-pay";
import { coveredExtras } from "@/lib/extras";
import { readDraft, reloaded, saveDraft } from "@/lib/checkout-draft";
import { PAY_ADDON, termsFor } from "@/lib/requirements";
import { cx, dayCount } from "@/lib/format";
import type { DictKey } from "@/lib/i18n";
import type { Coupon, Order, PaymentMethod } from "@/lib/types";

const STEPS = ["package", "brief", "extras", "terms", "payment"] as const;
const ease = [0.16, 1, 0.3, 1] as const;

/** Waits for the catalogue, so the service and package in the link can be picked. */
export function Checkout() {
  const loaded = useStore((s) => s.loaded);
  // Opening another service from the cart starts its own steps.
  const link = useSearchParams().toString();
  return loaded ? <CheckoutSteps key={link} link={link} /> : <div className="wrap py-32 text-graphite">…</div>;
}

function CheckoutSteps({ link }: { link: string }) {
  const { t, p, m, locale } = useT();
  const hydrated = useHydrated();
  const q = useSearchParams();
  const all = useStore((s) => s.services);
  const addons = useStore((s) => s.addons);
  const placeOrder = useStore((s) => s.placeOrder);
  const cart = useStore((s) => s.cart);
  const putCart = useStore((s) => s.putCart);
  const dropCart = useStore((s) => s.dropCart);
  const checkCoupon = useStore((s) => s.checkCoupon);
  const online = useStore((s) => s.pay.online);
  const walletBal = useStore((s) => s.wallets.find((w) => w.userId === s.sessionUserId)?.balance ?? 0);
  const payWithWallet = useStore((s) => s.payWithWallet);
  const router = useRouter();
  const user = useSessionUser();
  const gifted = useStore((s) => giftUsed(s.orders, s.sessionUserId ?? undefined));
  const services = all.filter((s) => s.active).sort((a, b) => a.sort - b.sort);

  const initSvc = services.find((s) => s.slug === q.get("service"));
  // What was filled in here before. After a reload all of it comes back, on the same step; when the visitor opens a
  // service again from its page, the link says what they want and only what they wrote about the project is kept.
  const [past] = useState(() => {
    const d = readDraft();
    const again = !!d && d.link === link && reloaded();
    if (!d || !services.some((s) => s.id === d.serviceId)) return null;
    return initSvc && !again && d.serviceId !== initSvc.id ? null : { ...d, again, all: again || !initSvc };
  });
  const [line] = useState(() => cart.find((x) => x.serviceId === initSvc?.id));
  const [serviceId, setServiceId] = useState((past?.all ? past.serviceId : initSvc?.id) ?? services[0]?.id);
  const svc = services.find((s) => s.id === serviceId) ?? services[0];
  // No package is chosen for the customer: one picked on the service page comes in the link, one picked here before is
  // remembered with its extras, otherwise they choose it here.
  const linked = (initSvc?.packages.length === 1 ? initSvc.packages[0] : initSvc?.packages.find((k) => k.id === q.get("package")))?.id;
  const [packageId, setPackageId] = useState(past?.all ? past.packageId : linked ?? line?.packageId);
  const pkg = svc?.packages.find((k) => k.id === packageId);
  const [step, setStep] = useState(() => {
    if (!past?.again) return initSvc && linked ? 1 : 0;
    if (!pkg) return 0;
    return past.brief.projectName.trim() && past.brief.description.trim() ? Math.min(past.step, STEPS.length - 1) : Math.min(past.step, 1);
  });
  const [needPkg, setNeedPkg] = useState(false);
  const packagesRef = useRef<HTMLFieldSetElement>(null);
  // Coming from a service's "Order now", the service is already chosen: show its packages.
  useEffect(() => {
    if (initSvc && !past?.again && !linked) packagesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [dir, setDir] = useState(1);
  const [brief, setBrief] = useState<Order["brief"]>({ projectName: "", description: "", links: "", deadline: "", language: "ar", languageOther: "", ...past?.brief });
  // The project starts in the language the visitor is reading, until they pick one.
  const [lang, setLang] = useState<Order["brief"]["language"] | null>(past?.lang ?? null);
  const language = lang ?? locale;
  const [briefErr, setBriefErr] = useState<Record<string, string>>({});
  const [ticked, setChosen] = useState<string[]>(() => ((past?.all ? past.addonIds : line?.addonIds) ?? []).filter((x) => x !== PAY_ADDON && addons.some((a) => a.id === x)));
  // What the package already has isn't offered again, even if it was ticked for another package before.
  const covered = coveredExtras(svc, packageId, addons);
  // Extras belong to a package: without one there's nothing to add them to, so they aren't counted.
  const chosen = pkg ? ticked.filter((x) => !covered.includes(x)) : [];
  // A service opened from a link, or one whose package was picked here, stays in the cart if the visitor leaves.
  const [keep, setKeep] = useState(!!initSvc || !!past?.keep);
  useEffect(() => {
    if (keep && serviceId) putCart({ serviceId, packageId, addonIds: ticked });
  }, [keep, serviceId, packageId, ticked, putCart]);
  // What the customer has of what this service needs, and whether they accepted its conditions.
  const [answers, setAnswers] = useState<NeedAnswers>(past?.answers ?? {});
  const [agreed, setAgreed] = useState(!!past?.again && past.agreed);
  const [needMore, setNeedMore] = useState(false);
  const briefRef = useRef<HTMLDivElement>(null);
  // Today where the customer is, as the date field writes it.
  const [today] = useState(() => new Date().toLocaleDateString("en-CA"));
  const needsRef = useRef<HTMLDivElement>(null);
  const terms = termsFor(svc, pkg?.id);
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [codeErr, setCodeErr] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const apple = useApplePay();
  const [picked, setMethod] = useState<PayKey | null>((past?.again ? (past.method as PayKey | null) : null));
  const [busy, setBusy] = useState(false);
  const [screen, setScreen] = useState<PayPhase | null>(null);
  const [payErr, setPayErr] = useState(false);
  const [done, setDone] = useState<Order | null>(null);
  /** Once the order is in, what was filled in is no longer kept. */
  const placed = useRef(false);

  const chosenAddons = addons.filter((a) => chosen.includes(a.id));
  const base = (pkg?.price ?? 0) + chosenAddons.reduce((n, a) => n + a.price, 0);
  const validCoupon = coupon && !couponError(coupon, base) ? coupon : null;
  // A discount code that was applied before a reload is checked again, not just trusted.
  useEffect(() => {
    if (!past?.again || !past.coupon) return;
    const again = past.coupon;
    checkCoupon(again, base).then((c) => { if (c) { setCode(again); setCoupon(c); } }, () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (serviceId && !placed.current) saveDraft({ link, serviceId, packageId, keep, step, brief, lang, addonIds: ticked, answers, agreed, coupon: coupon?.code, method: picked });
  }, [link, serviceId, packageId, keep, step, brief, lang, ticked, answers, agreed, coupon, picked]);
  const totals = computeTotals(pkg?.price ?? 0, chosenAddons, validCoupon);
  const canWallet = totals.total > 0 && walletBal + 0.005 >= totals.total;
  const sel: PayKey = (picked === "applepay" && !apple ? null : picked) ?? (canWallet ? "wallet" : online ? "card" : "transfer");
  // Tabby and Tamara are shown as coming soon until their API keys arrive.
  // An open price is paid later, once the owner has set it.
  const open = !!svc?.openPrice;
  const method: PaymentMethod | null = open ? "transfer" : sel === "tabby" || sel === "tamara" ? null : sel;
  const ready = method === null ? false : method === "wallet" ? canWallet : method === "transfer" ? true : online;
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
    if (language === "other" && !brief.languageOther?.trim()) e.languageOther = t("co.err.required");
    if (brief.deadline && brief.deadline < today) e.deadline = t("co.err.past");
    setBriefErr(e);
    if (!Object.keys(e).length) return go(2);
    showFirstError(briefRef.current);
  };

  const nextFromTerms = () => {
    if (needsDone(terms, answers) && agreed) return go(4);
    setNeedMore(true);
    requestAnimationFrame(() => needsRef.current?.querySelector("[data-missing]")?.scrollIntoView({ behavior: "smooth", block: "center" }));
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

  const pay = async (): Promise<boolean> => {
    if (!ready || !method) return false;
    setBusy(true);
    setPayErr(false);
    try {
      const o = await placeOrder({
        serviceId: svc.id,
        packageId: pkg!.id,
        addonIds: chosenAddons.map((a) => a.id),
        brief: { ...brief, language },
        needs: terms.needs.flatMap((n) => (answers[n.id] ? [{ id: n.id, ...answers[n.id] }] : [])),
        accepted: agreed,
        couponCode: validCoupon?.code,
        method,
      });
      // Paid online: the service stays in the cart until the money arrives.
      if (method === "transfer") {
        placed.current = true;
        dropCart(svc.id);
        setTimeout(() => {
          setDone(o);
          window.scrollTo({ top: 0 });
        }, 900);
      } else if (method === "wallet") {
        const err = await payWithWallet(o.id);
        setScreen(err ? "no" : "ok");
        await wait(HOLD);
        if (!err) {
          placed.current = true;
          dropCart(svc.id);
        }
        router.push(err ? `/pay/${encodeURIComponent(o.id)}` : `/account/orders/${encodeURIComponent(o.id)}`);
      } else {
        router.push(`/pay/${encodeURIComponent(o.id)}?go=1`);
      }
      return true;
    } catch {
      setPayErr(true);
      setBusy(false);
      return false;
    }
  };

  if (!svc) return null;

  if (done) {
    return (
      <section className="wrap grid gap-12 py-16 md:py-24 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease }} className="flex h-16 w-16 items-center justify-center rounded-full bg-violet text-paper">
            {done.quote ? <Check size={28} /> : <Landmark size={28} />}
          </motion.div>
          <h1 className="display mt-8 text-[clamp(40px,5vw,64px)] font-semibold">{t(done.quote ? "open.done" : "co.done")}</h1>
          <p className="mt-5 text-lg text-graphite">{t(done.quote ? "open.doneD" : "co.donePending")}</p>
          <p className="display num mt-3 text-[clamp(34px,5vw,56px)] font-medium text-violet" dir="ltr">{done.id}</p>
          {!done.quote && <BankDetails orderId={done.id} amount={done.total} className="mt-6" />}
          <h2 className="mt-10 text-[20px] font-semibold">{t("co.next")}</h2>
          <ol className="mt-5 flex flex-col gap-4">
            {((done.quote ? ["open.how2d", "open.how3d", "co.next3"] : ["co.next1", "co.next2", "co.next3"]) as DictKey[]).map((k, i) => (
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
      <PayScreen phase={screen} note={t(screen === "ok" ? "pay.toOrder" : "pay.toPay")} />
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
                  {open && s === "payment" ? t("open.step") : t(`co.step.${s}` as DictKey)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7 xl:col-span-8">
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
                            required
                            className="sr-only"
                            checked={s.id === svc.id}
                            onChange={() => {
                              setKeep(false);
                              setServiceId(s.id);
                              setAnswers({});
                              setAgreed(false);
                              setNeedMore(false);
                              setPackageId(s.packages.length === 1 ? s.packages[0].id : undefined);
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
                  <fieldset ref={packagesRef} className="scroll-mt-24" aria-describedby={needPkg ? "need-pkg" : undefined}>
                    <legend className="text-[20px] font-semibold">{t("co.pickPackage")}</legend>
                    {/* Beside the packages, where the page scrolls to. */}
                    <p id="need-pkg" role="alert" className="mt-3 text-[15.5px] font-medium text-bad empty:hidden">{needPkg && !pkg ? t("co.err.package") : ""}</p>
                    <div className={cx("mt-5 grid gap-3", svc.packages.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3")}>
                      {svc.packages.map((k) => (
                        <label key={k.id} className={cx("relative flex cursor-pointer flex-col rounded-2xl border p-5 transition-colors", k.id === pkg?.id ? "border-violet bg-lav/50" : "border-line hover:border-ink/40")}>
                          <input type="radio" name="package" required className="sr-only" checked={k.id === pkg?.id} onChange={() => { setPackageId(k.id); setAgreed(false); setNeedPkg(false); setKeep(true); }} />
                          <span className="flex items-center justify-between">
                            <span className="font-semibold">{p(k.name)}</span>
                            <span className={cx("flex h-5 w-5 items-center justify-center rounded-full border", k.id === pkg?.id ? "border-violet bg-violet text-paper" : "border-line")}>
                              {k.id === pkg?.id && <Check size={12} strokeWidth={3} />}
                            </span>
                          </span>
                          {open && <span className="mt-4 text-[13px] text-graphite">{t("open.starts")}</span>}
                          <span className={cx("display num text-[24px] font-medium", !open && "mt-4")}>{m(k.price)}<CrossedPrice price={k.price} off={svc.off} className="ms-2.5 font-sans text-[16px] text-graphite" /></span>
                          {!!svc.off && <OffTag off={svc.off} className="my-1.5 self-start" />}
                          {!!svc.off && <span className="num text-[13px] text-graphite">{t("off.then").replace("{x}", m(regularPrice(k.price, svc.off)))}</span>}
                          <span className="mt-1 text-[13px] text-graphite">
                            {monthly ? t("services.monthly") : dayCount(k.deliveryDays, locale)}{open && ` ${t("open.more")}`}
                          </span>
                          <ul className="mt-4 flex flex-col gap-1.5 text-[13.5px] text-ink/75">
                            {k.features[locale].slice(0, 4).map((f) => (
                              <li key={f} className="flex gap-2"><Check size={14} className="mt-0.5 shrink-0 text-violet" />{f}</li>
                            ))}
                          </ul>
                          {k.popular && <span className="mt-4 self-start rounded-md bg-ink px-2 py-0.5 text-[11.5px] text-paper">{t("services.popular")}</span>}
                          {k.badge && <ProductBadge badge={k.badge} still className="mt-4 self-start !shadow-none" />}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div>
                    <Button size="lg" onClick={() => (pkg ? (setKeep(true), go(1)) : (setNeedPkg(true), packagesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })))}>{t("co.continue")} <ArrowIcon /></Button>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div ref={briefRef} className="flex flex-col gap-6">
                  <Field label={t("co.projectName")} error={briefErr.projectName}>
                    {(id, d) => <Input id={id} name="projectName" required aria-describedby={d} aria-invalid={!!briefErr.projectName} placeholder={t("co.projectNamePh")} value={brief.projectName} onChange={(e) => setBrief({ ...brief, projectName: e.target.value })} />}
                  </Field>
                  <Field label={t("co.description")} error={briefErr.description}>
                    {(id, d) => <Textarea id={id} name="description" required aria-describedby={d} aria-invalid={!!briefErr.description} rows={6} placeholder={t("co.descriptionPh")} value={brief.description} onChange={(e) => setBrief({ ...brief, description: e.target.value })} />}
                  </Field>
                  <Field label={t("co.links")}>
                    {(id) => <Textarea id={id} name="links" rows={3} className="min-h-24" placeholder={t("co.linksPh")} value={brief.links} onChange={(e) => setBrief({ ...brief, links: e.target.value })} />}
                  </Field>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Field label={t("co.deadline")} error={briefErr.deadline}>
                      {(id, d) => <Input id={id} name="deadline" type="date" min={today} aria-describedby={d} aria-invalid={!!briefErr.deadline} value={brief.deadline} onChange={(e) => setBrief({ ...brief, deadline: e.target.value })} />}
                    </Field>
                    <fieldset className="flex flex-col gap-2">
                      <legend className="mb-2 text-sm font-medium">{t("co.language")}</legend>
                      <div className="grid grid-cols-[1fr_1fr_auto] gap-1 rounded-[var(--radius-field)] border border-line p-1">
                        {(["one", "both", "other"] as const).map((l) => {
                          const one = language === "ar" || language === "en";
                          const on = l === "one" ? one : language === l;
                          return (
                            <label key={l} className={cx("flex h-11 cursor-pointer items-center justify-center rounded-[10px] px-2 text-center text-[13.5px] leading-tight transition-colors", on ? "bg-ink text-paper" : "text-graphite hover:text-ink")}>
                              <input type="radio" name="lang" className="sr-only" checked={on} onChange={() => setLang(l === "one" ? locale : l)} />
                              {t(`co.lang.${l}` as DictKey)}
                            </label>
                          );
                        })}
                      </div>
                      {(language === "ar" || language === "en") && (
                        <div role="radiogroup" aria-label={t("co.lang.which")} className="mt-2 flex items-center gap-2">
                          <span aria-hidden="true" className="me-1 text-sm font-medium">{t("co.lang.which")}</span>
                          {(["ar", "en"] as const).map((l) => (
                            <label key={l} className={cx("flex h-11 cursor-pointer items-center justify-center rounded-full border px-5 text-[13.5px] transition-colors", language === l ? "border-violet bg-lav/50 text-ink" : "border-line text-graphite hover:border-ink/40")}>
                              <input type="radio" name="lang-one" className="sr-only" checked={language === l} onChange={() => setLang(l)} />
                              {t(`co.lang.${l}` as DictKey)}
                            </label>
                          ))}
                        </div>
                      )}
                      {language === "other" && (
                        <Field label={t("co.lang.otherF")} error={briefErr.languageOther} className="mt-2">
                          {(id, d) => <Input id={id} name="languageOther" required aria-describedby={d} aria-invalid={!!briefErr.languageOther} maxLength={80} placeholder={t("co.lang.otherPh")} value={brief.languageOther} onChange={(e) => setBrief({ ...brief, languageOther: e.target.value })} />}
                        </Field>
                      )}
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
                      {addons.filter((a) => a.id !== PAY_ADDON && !covered.includes(a.id)).map((a) => {
                        const on = chosen.includes(a.id);
                        return (
                          <label key={a.id} className={cx("flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition-colors", on ? "border-violet bg-lav/50" : "border-line hover:border-ink/40")}>
                            <input type="checkbox" name="addons" value={a.id} className="sr-only" checked={on} onChange={() => setChosen((c) => (on ? c.filter((x) => x !== a.id) : [...c, a.id]))} />
                            <span className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors", on ? "border-violet bg-violet text-paper" : "border-ink/25")}>
                              {on && <Check size={13} strokeWidth={3} />}
                            </span>
                            <span className="flex-1 text-[15px]">{p(a.name)}</span>
                            <span className="num text-[15px] font-medium">{m(a.price, "+")}</span>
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
                <div ref={needsRef} className="flex flex-col gap-6">
                  <div>
                    <h2 className="text-[24px] font-semibold">{t("needs.title")}</h2>
                    <p className="mt-1.5 text-[15.5px] leading-relaxed text-graphite">{t("needs.lead").replace("{x}", p(svc.name))}</p>
                  </div>
                  <NeedsForm
                    terms={terms}
                    answers={answers}
                    onAnswer={(id, a) => setAnswers((x) => ({ ...x, [id]: a }))}
                    agreed={agreed}
                    onAgree={setAgreed}
                    missing={needMore}
                  />
                  <div>
                    <div className="flex gap-3">
                      <Button variant="outline" size="lg" onClick={() => go(2)}>{t("co.back")}</Button>
                      <Button size="lg" onClick={nextFromTerms}>{t("co.continue")} <ArrowIcon /></Button>
                    </div>
                    <p role="alert" className="mt-3 text-[14.5px] text-bad empty:hidden">{needMore && !(needsDone(terms, answers) && agreed) ? t("needs.err") : ""}</p>
                  </div>
                </div>
              )}

              {step === 4 && pkg && (
                <div className="flex flex-col gap-8">
                  {!hydrated ? null : !user ? (
                    <div className="rounded-[var(--radius-card)] border border-line p-8">
                      <h2 className="text-[22px] font-semibold">{t("co.signInFirst")}</h2>
                      <p className="mt-1 mb-6 text-graphite">{t("co.signInFirstD")}</p>
                      <AuthForm initialMode="up" />
                    </div>
                  ) : (
                    <>
                      {open ? (
                        <div className="rounded-[var(--radius-card)] bg-lav p-7">
                          <h2 className="text-[20px] font-semibold">{t("open.payT")}</h2>
                          <p className="mt-2 text-[15.5px] leading-relaxed text-ink/80">{t("open.payD").replace("{x}", m(pkg.price))}</p>
                        </div>
                      ) : (
                      <PayCards
                        label={t("co.method")}
                        value={sel}
                        onChange={(k) => setMethod(k)}
                        balance={m(walletBal)}
                        options={[
                          {
                            key: "wallet",
                            title: t("co.wallet"),
                            ready: canWallet,
                            note: canWallet ? (
                              <p className="num flex items-center justify-between gap-3 rounded-2xl bg-lav/60 px-5 py-4 text-[14.5px]">
                                <span className="text-ink/75">{t("co.walletD").replace("{x}", m(walletBal))}</span>
                                <span className="shrink-0 font-semibold text-violet">{t("co.wAfter").replace("{x}", m(Math.max(0, walletBal - totals.total)))}</span>
                              </p>
                            ) : (
                              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-mist px-5 py-4">
                                <span className="num text-[14.5px] text-ink/75">{t("co.wNeed").replace("{x}", m(Math.max(0, totals.total - walletBal)))}</span>
                                <Link
                                  href={`/account/wallet?topup=${Math.ceil(Math.max(5, totals.total - walletBal))}`}
                                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-5 text-[14px] font-medium text-paper transition-colors hover:bg-violet"
                                >
                                  <Plus size={15} /> {t("co.wTop")}
                                </Link>
                              </div>
                            ),
                          },
                          { key: "card", title: t("co.card"), ready: online, badge: t("co.soon"), note: <p className="rounded-2xl bg-mist px-5 py-4 text-[14.5px] leading-relaxed text-ink/75">{online ? t("co.cardNext") : t("co.onlineSoon")}</p> },
                          ...(apple ? [{ key: "applepay" as const, title: "Apple Pay", ready: online, badge: t("co.soon"), note: <p className="rounded-2xl bg-mist px-5 py-4 text-[14.5px] leading-relaxed text-ink/75">{online ? t("co.cardNext") : t("co.onlineSoon")}</p> }] : []),
                          ...(["tabby", "tamara"] as const).map((k) => ({
                            key: k,
                            title: t(`co.${k}`),
                            ready: false,
                            badge: t("co.soon"),
                            note: <p className="rounded-2xl bg-mist px-5 py-4 text-[14.5px] leading-relaxed text-ink/75">{t("co.laterSoon").replace("{x}", t(`co.${k}`))}</p>,
                          })),
                          { key: "transfer", title: t("co.transfer"), ready: true, note: <BankDetails amount={totals.total} note={t("co.bank")} /> },
                        ]}
                      />
                      )}

                      <Receipt
                        title={t("co.confirm")}
                        sub={`${p(svc.name)} · ${p(pkg.name)}`}
                        totalLabel={t(open ? "open.starts" : "co.total")}
                        total={m(totals.total)}
                        rows={[
                          { label: p(pkg.name), value: m(pkg.price) },
                          ...chosenAddons.map((a) => ({ label: p(a.name), value: m(a.price, "+"), tone: "muted" as const })),
                          ...(totals.discount > 0 ? [{ label: `${t("co.discount")} (${validCoupon?.code})`, value: m(totals.discount, "−"), tone: "accent" as const }] : []),
                          { label: t("co.vat"), value: m(totals.vat), tone: "muted" as const },
                          ...(!monthly ? [{ label: t("co.delivery"), value: `${dayCount(Math.max(days, 1), locale)}${open ? ` ${t("open.more")}` : ""}`, tone: "muted" as const }] : []),
                        ]}
                      />

                      <div className="flex flex-col gap-4">
                        <SlideToPay
                          key={open ? "open" : sel}
                          disabled={!ready}
                          label={open ? t("open.slide") : sel === "transfer" ? t("co.slideOrder") : t("co.slidePay").replace("{x}", m(totals.total))}
                          busyLabel={t(open ? "open.sending" : "co.processing")}
                          doneLabel={t("co.paidOk")}
                          onDone={pay}
                        />
                        <button type="button" onClick={() => go(3)} disabled={busy} className="self-center text-[14px] text-graphite underline-offset-4 hover:text-ink hover:underline">{t("co.back")}</button>
                      </div>
                      <p className="text-[13px] leading-relaxed text-graphite">
                        {t("co.agree.pre")}
                        <Link href="/terms" target="_blank" className="text-ink underline underline-offset-2 hover:text-violet">{t("co.agree.terms")}</Link>
                        {t("co.agree.and")}
                        <Link href="/refund" target="_blank" className="text-ink underline underline-offset-2 hover:text-violet">{t("co.agree.refund")}</Link>.
                      </p>
                      {payErr && <p role="alert" className="rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">{t("co.err.order")}</p>}
                      {!open && <p className="flex items-center gap-2 text-[13px] text-graphite"><Lock size={13} /> {t("co.secure")}</p>}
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
            <div className="mt-5 flex items-center gap-3">
              {svc.platform ? (
                <PlatformLogo platform={svc.platform} decorative className="h-[72px] w-[72px] rounded-[22px]" />
              ) : (
                  <span className="relative block h-[72px] w-[90px] shrink-0 overflow-hidden rounded-xl"><ProductShot key={svc.id} name={productFor(svc)} still sizes="90px" /></span>
              )}
              <div>
                <p className="font-medium leading-snug">{p(svc.name)}</p>
                <p className="mt-0.5 text-sm text-paper/60">{pkg ? p(pkg.name) : t("co.pickPackage")}</p>
              </div>
            </div>
            <dl className="mt-6 flex flex-col gap-3 border-t border-paper/10 pt-5 text-[14.5px]">
              {pkg && <Row label={p(pkg.name)} value={m(pkg.price)} />}
              {pkg && !!svc.off && <Row label={t("off.launch")} value={t("off.tag").replace("{n}", String(svc.off))} accent />}
              {pkg?.id === GIFT_PACKAGE && <Row label={p(GIFT_CLIP)} value={t(gifted ? "gift.used" : "gift.free")} accent={!gifted} muted={gifted} />}
              {chosenAddons.map((a) => <Row key={a.id} label={p(a.name)} value={m(a.price, "+")} muted />)}
              {totals.discount > 0 && <Row label={`${t("co.discount")} (${validCoupon?.code})`} value={m(totals.discount, "−")} accent />}
              <Row label={t("co.vat")} value={m(totals.vat)} muted />
            </dl>
            <div data-total className="mt-5 flex items-baseline justify-between border-t border-paper/10 pt-5">
              <span className="text-paper/70">{t(open ? "open.starts" : "co.total")}</span>
              <span className="display num text-[28px] font-medium">{m(totals.total)}</span>
            </div>
            {!monthly && pkg && (
              <p className="mt-2 text-[13px] text-paper/50">
                {t("co.delivery")}: <span className="num">{dayCount(Math.max(days, 1), locale)}</span>{open && ` ${t("open.more")}`}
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
                        name="coupon"
                        value={code}
                        onChange={(e) => setCode(e.target.value.toUpperCase())}
                        onKeyDown={(e) => e.key === "Enter" && applyCode()}
                        placeholder={t("co.coupon")}
                        dir={code ? "ltr" : undefined}
                        className="h-11 min-w-0 flex-1 rounded-xl border border-paper/15 bg-transparent px-4 text-sm uppercase text-paper placeholder:normal-case placeholder:text-paper/30 focus:border-violet focus:outline-none"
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
