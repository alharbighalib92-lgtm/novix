"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Pause, Play, ShoppingBag } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import type { DictKey } from "@/lib/i18n";
import type { Platform, Service } from "@/lib/types";
import { PlatformLogo, PRODUCT_ART } from "./platform-logo";
import { Mark } from "./logo";
import { minPrice } from "./service-card";

type Key = Platform | "custom";

const TITLE: Record<Key, { en: [string, string]; ar: [string, string] }> = {
  salla: { en: ["Salla", "Store"], ar: ["متجر", "سلة"] },
  zid: { en: ["Zid", "Store"], ar: ["متجر", "زد"] },
  shopify: { en: ["Shopify", "Store"], ar: ["متجر", "شوبيفاي"] },
  custom: { en: ["Custom", "Store"], ar: ["متجر", "مخصص"] },
};
const ACCENT: Record<Key, string> = { salla: "#baf3e6", zid: "#c59bff", shopify: "#b9e06a", custom: "#b69cff" };
const DURATION = 7; // seconds per slide

interface Item {
  id: string;
  slug: string;
  key: Key;
  svc: Service;
}

/**
 * Full-bleed store showcase. The active store fills the frame; the next stores wait as cards.
 * Moving on grows the chosen card into the new background, the way a photo opens up.
 */
export function StoreShowcase() {
  const { t, p, m, locale } = useT();
  const services = useStore((s) => s.services);
  const reduce = useReducedMotion();

  const items: Item[] = [
    ...services.filter((s) => s.active && s.platform).sort((a, b) => a.sort - b.sort).map((s) => ({ id: s.id, slug: s.slug, key: s.platform as Key, svc: s })),
    ...services.filter((s) => s.active && s.slug === "ecommerce-development").map((s) => ({ id: s.id, slug: s.slug, key: "custom" as Key, svc: s })),
  ];

  const [order, setOrder] = useState<string[]>(() => items.map((x) => x.id));
  const [fly, setFly] = useState<{ id: string; x: number; y: number; w: number; h: number } | null>(null);
  const [userPaused, setUserPaused] = useState<boolean | null>(null);
  const [hover, setHover] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLElement>());
  const inView = useInView(box, { amount: 0.4 });

  // Keep order in step with the catalogue (services added or hidden in admin).
  const ids = items.map((x) => x.id);
  const live = [...order.filter((id) => ids.includes(id)), ...ids.filter((id) => !order.includes(id))];
  const byId = (id: string) => items.find((x) => x.id === id)!;
  if (!live.length) return null;

  const current = byId(live[0]);
  const rest = live.slice(1);
  const index = ids.indexOf(current.id);
  // Reduced motion: no autoplay until the visitor presses play.
  const paused = userPaused ?? !!reduce;
  const playing = !paused && inView && !hover && !fly && live.length > 1;

  const rotateTo = (id: string) =>
    setOrder(() => {
      const k = live.indexOf(id);
      return [...live.slice(k), ...live.slice(0, k)];
    });

  const go = (id: string) => {
    if (fly || id === current.id) return;
    const el = cards.current.get(id);
    const b = box.current?.getBoundingClientRect();
    if (reduce || !el || !b) return rotateTo(id);
    const r = el.getBoundingClientRect();
    setFly({ id, x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height });
  };
  const next = () => rest[0] && go(rest[0]);
  const prev = () => rest.length && go(rest[rest.length - 1]);

  const name = (it: Item) => (it.key === "custom" ? t("plat.custom") : t(`plat.${it.key}` as DictKey));
  const title = (it: Item) => TITLE[it.key][locale];
  const days = (it: Item) => Math.min(...it.svc.packages.map((k) => k.deliveryDays));
  const accent = ACCENT[current.key];

  return (
    <div
      ref={box}
      role="region"
      aria-roledescription={locale === "ar" ? "عرض متتابع" : "carousel"}
      aria-label={t("cat.commerce")}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setHover(false)}
      className="relative isolate h-[760px] overflow-hidden rounded-[28px] bg-ink text-paper md:h-[min(86vh,780px)] md:min-h-[640px]"
    >
      {/* background: the active store */}
      <div className="absolute inset-0 -z-10">
        <Image key={current.id} src={PRODUCT_ART[current.key].wide} alt="" fill sizes="100vw" className="object-cover object-[100%_50%] md:object-[0%_50%] md:rtl:object-[100%_50%]" priority={false} />
      </div>

      {/* the card that opens into the next background */}
      {fly && (
        <motion.div
          className="absolute z-0 overflow-hidden"
          initial={{ left: fly.x, top: fly.y, width: fly.w, height: fly.h, borderRadius: 18 }}
          animate={{ left: 0, top: 0, width: "100%", height: "100%", borderRadius: 0 }}
          transition={{ duration: 0.9, ease: [0.7, 0, 0.2, 1] }}
          onAnimationComplete={() => {
            rotateTo(fly.id);
            setFly(null);
          }}
        >
          <Image src={PRODUCT_ART[byId(fly.id).key].wide} alt="" fill sizes="100vw" className="object-cover object-[100%_50%] md:object-[0%_50%] md:rtl:object-[100%_50%]" />
          <motion.span className="absolute inset-0" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.45 }}>
            <Image src={PRODUCT_ART[byId(fly.id).key].card} alt="" fill sizes="200px" className="object-cover object-[16%_50%]" />
          </motion.span>
        </motion.div>
      )}

      {/* shade sits above the growing card too, so brightness never jumps */}
      <div className="pointer-events-none absolute inset-0 z-[1] bg-linear-to-b from-black/30 via-transparent to-black/75 md:from-black/10" />
      <div className="pointer-events-none absolute inset-0 z-[1] bg-black/35 md:hidden" />
      <div className="pointer-events-none absolute inset-0 z-[1] bg-linear-to-r from-black/80 from-10% via-black/35 via-40% to-transparent to-60% rtl:bg-linear-to-l" />

      {/* autoplay progress */}
      <div className="absolute inset-x-0 top-0 z-10 h-[3px] bg-paper/10" aria-hidden="true">
        <span
          key={`${current.id}-${live.join()}`}
          className="nvx-progress block h-full origin-left rtl:origin-right"
          style={{ background: accent, ["--dur" as string]: `${DURATION}s`, animationPlayState: playing ? "running" : "paused" }}
          onAnimationEnd={next}
        />
      </div>

      {/* copy for the active store */}
      <div className="absolute inset-x-5 top-8 z-10 md:inset-x-auto md:start-[6%] md:top-auto md:bottom-[150px] md:w-[40%] md:max-w-[520px]" aria-live={playing ? "off" : "polite"}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={current.id} initial="in" animate="show" exit="out" className={cx(fly && "opacity-60 transition-opacity duration-500")}>
            <motion.span variants={line(0)} className="mb-4 block h-0.5 w-8" style={{ background: accent }} />
            <motion.p variants={line(0.02)} className="flex items-center gap-2.5 text-[15px] text-paper/90">
              {current.key === "custom" ? (
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-paper"><Mark className="h-4 w-4 text-ink" /></span>
              ) : (
                <PlatformLogo platform={current.key} decorative className="h-7 w-7 rounded-lg" />
              )}
              {t("prod.on").replace("{x}", name(current))}
            </motion.p>
            <h3 className="condensed mt-3 text-[clamp(64px,8.4vw,128px)] uppercase">
              {title(current).map((w, i) => (
                <span key={w} className="block overflow-hidden pb-[0.04em]">
                  <motion.span variants={rise(0.06 + i * 0.08)} className="block">{w}</motion.span>
                </span>
              ))}
            </h3>
            <motion.p variants={line(0.22)} className="mt-4 max-w-[440px] text-[15.5px] leading-relaxed text-paper/80">{p(current.svc.tagline)}</motion.p>
            <motion.div variants={line(0.3)} className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={`/services/${current.slug}`}
                className="grid h-12 w-12 place-items-center rounded-full text-ink transition-transform hover:scale-110"
                style={{ background: accent }}
                aria-label={`${t("prod.choose")}: ${p(current.svc.name)}`}
              >
                <ShoppingBag size={19} />
              </Link>
              <Link href={`/services/${current.slug}`} className="inline-flex h-12 items-center rounded-full px-6 text-[14.5px] font-medium ring-1 ring-paper/60 transition hover:bg-paper hover:text-ink">
                {t("prod.choose")}
              </Link>
            </motion.div>
            <motion.p variants={line(0.36)} className="mt-5 flex flex-wrap gap-2 text-[13px]">
              <span className="rounded-full bg-paper/12 px-3 py-1 backdrop-blur">{t("prod.from").replace("{p}", m(minPrice(current.svc)))}</span>
              <span className="rounded-full bg-paper/12 px-3 py-1 backdrop-blur">{t("prod.days").replace("{n}", String(days(current)))}</span>
            </motion.p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* upcoming stores */}
      <ul className="absolute bottom-[104px] start-5 z-10 flex gap-3 md:bottom-[130px] md:start-[calc(50%+8px)] md:gap-5">
        <AnimatePresence initial={false} mode="popLayout">
          {rest.map((id) => {
            const it = byId(id);
            return (
              <motion.li
                key={id}
                layout
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: fly?.id === id ? 0 : 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ layout: { duration: 0.7, ease: [0.7, 0, 0.2, 1] }, opacity: { duration: fly?.id === id ? 0.01 : 0.5, delay: fly?.id === id ? 0 : 0.35 } }}
              >
                <button
                  type="button"
                  ref={(el) => {
                    if (el) cards.current.set(id, el);
                    else cards.current.delete(id);
                  }}
                  onClick={() => go(id)}
                  aria-label={t("prod.show").replace("{x}", p(it.svc.name))}
                  className="group relative block h-[190px] w-[132px] overflow-hidden rounded-[18px] text-start shadow-[0_30px_50px_-20px_rgba(0,0,0,.7)] ring-1 ring-paper/15 transition-transform duration-500 hover:-translate-y-2 md:h-[300px] md:w-[200px]"
                >
                  <Image src={PRODUCT_ART[it.key].card} alt="" fill sizes="(min-width: 768px) 400px, 260px" className="object-cover object-[16%_50%] transition-transform duration-700 group-hover:scale-105" />
                  <span className="absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-transparent" />
                  <span className="absolute inset-x-3.5 bottom-3.5 md:inset-x-4 md:bottom-4">
                    <span className="mb-2 block h-0.5 w-5" style={{ background: ACCENT[it.key] }} />
                    <span className="block text-[11.5px] text-paper/80">{name(it)}</span>
                    <span className="condensed mt-1 block text-[24px] uppercase md:text-[30px]">
                      {title(it)[0]}
                      <br />
                      {title(it)[1]}
                    </span>
                  </span>
                </button>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      {/* controls */}
      <div className="absolute inset-x-5 bottom-6 z-10 flex items-center gap-3 md:start-[calc(50%+8px)] md:end-[5%] md:inset-x-auto md:bottom-[40px] md:gap-4">
        <button type="button" onClick={prev} aria-label={t("prod.prev")} className="grid h-12 w-12 place-items-center rounded-full ring-1 ring-paper/45 transition hover:bg-paper hover:text-ink">
          <ChevronLeft size={19} className="flip-rtl" />
        </button>
        <button type="button" onClick={next} aria-label={t("prod.next")} className="grid h-12 w-12 place-items-center rounded-full ring-1 ring-paper/45 transition hover:bg-paper hover:text-ink">
          <ChevronRight size={19} className="flip-rtl" />
        </button>
        <button type="button" onClick={() => setUserPaused(!paused)} aria-label={paused ? t("prod.play") : t("prod.pause")} className="grid h-10 w-10 place-items-center rounded-full text-paper/80 transition hover:bg-paper/15 hover:text-paper">
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
        <span className="relative mx-2 h-px flex-1 bg-paper/30" aria-hidden="true">
          <span className="absolute -top-px h-[3px] rounded-full transition-[inset-inline-start] duration-700" style={{ background: accent, width: `${100 / ids.length}%`, insetInlineStart: `${(index / ids.length) * 100}%` }} />
        </span>
        <span className="condensed relative h-[1em] w-[2ch] overflow-hidden text-[44px] md:text-[60px]" aria-hidden="true">
          <AnimatePresence initial={false}>
            <motion.span key={index} className="absolute inset-0" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "-100%" }} transition={{ duration: 0.6, ease: [0.7, 0, 0.2, 1] }}>
              {String(index + 1).padStart(2, "0")}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
    </div>
  );
}

const ease = [0.2, 0.8, 0.2, 1] as const;
function line(delay: number) {
  return {
    in: { opacity: 0, y: 18 },
    show: { opacity: 1, y: 0, transition: { duration: 0.6, delay, ease } },
    out: { opacity: 0, y: -12, transition: { duration: 0.25 } },
  };
}
function rise(delay: number) {
  return {
    in: { y: "105%" },
    show: { y: 0, transition: { duration: 0.75, delay, ease } },
    out: { y: "-105%", transition: { duration: 0.3 } },
  };
}
