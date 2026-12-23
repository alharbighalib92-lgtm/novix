"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Pause, Play } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { money, cx } from "@/lib/format";
import type { DictKey } from "@/lib/i18n";

/** Home banners: three services, each a 3D scene rendered in Blender (scripts/banners). */
const SLIDES = [
  { id: "web", slug: "website-development", tone: "light", bg: "#efeaff", glow: "#c9b6ff", chips: ["ban.web.c1", "ban.web.c2", "ban.web.c3"] },
  { id: "shop", slug: "ecommerce-development", tone: "dark", bg: "#6b3ae2", glow: "#9d78ff", chips: ["ban.shop.c1", "ban.shop.c2", "ban.shop.c3"] },
  { id: "ai", slug: "ai-solutions", tone: "dark", bg: "#3a2aa0", glow: "#7a64ff", chips: ["ban.ai.c1", "ban.ai.c2", "ban.ai.c3"] },
] as const;

const FRAMES = 20;
const HOLD = 7000;
const W = 960;
const H = 768;
const ease = [0.16, 1, 0.3, 1] as const;

type Pics = (HTMLImageElement | undefined)[];

/** Downloads a scene's frames once, coarse ones first, so it can already turn while the rest arrive. */
function useFrames(mask: number) {
  const [pics, setPics] = useState<Record<string, Pics>>({});
  const started = useRef<Record<string, boolean>>({});
  useEffect(() => {
    SLIDES.forEach((s, k) => {
      if (!(mask & (1 << k)) || started.current[s.id]) return;
      started.current[s.id] = true;
      const step = window.innerWidth < 768 ? 2 : 1;
      const all = Array.from({ length: FRAMES }, (_, i) => i).filter((i) => i % step === 0 || i === FRAMES - 1);
      const order = [...all.filter((_, i) => i % 4 === 0), ...all.filter((_, i) => i % 4 !== 0)];
      const next = async () => {
        for (let i = order.shift(); i !== undefined; i = order.shift()) {
          const img = new window.Image();
          img.src = `/3d/banners2/${s.id}/${String(i).padStart(2, "0")}.webp`;
          try {
            await img.decode();
          } catch {
            continue;
          }
          const n = i;
          setPics((p) => {
            const list = [...(p[s.id] ?? [])];
            list[n] = img;
            return { ...p, [s.id]: list };
          });
        }
      };
      for (let c = 0; c < 3; c++) next();
    });
  }, [mask]);
  return pics;
}

function Scene({ id, pics, active, reduce }: { id: string; pics: Pics | undefined; active: boolean; reduce: boolean | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const aim = useRef(0);
  const shown = useRef<HTMLImageElement | null>(null);
  const has = !!pics?.some(Boolean);

  useEffect(() => {
    const cv = ref.current;
    if (!cv || !pics) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const t0 = performance.now();
    const draw = (now: number) => {
      // a slow camera orbit, nudged by the pointer
      const drift = reduce || !active ? 0 : Math.sin(((now - t0) / 9000) * Math.PI * 2) * 0.42;
      const u = Math.min(1, Math.max(0, 0.5 + drift + aim.current * 0.12));
      const at = Math.round(u * (FRAMES - 1));
      let pic: HTMLImageElement | undefined;
      for (let d = 0; d < FRAMES && !pic; d++) pic = pics[at - d] ?? pics[at + d];
      if (pic && pic !== shown.current) {
        shown.current = pic;
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(pic, 0, 0, W, H);
      }
      if (active && !reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [pics, active, reduce, has]);

  useEffect(() => {
    if (!active || reduce) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      aim.current = (e.clientX / window.innerWidth) * 2 - 1;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [active, reduce]);

  return (
    <canvas
      ref={ref}
      width={W}
      height={H}
      data-scene={id}
      aria-hidden
      className={cx("ban-scene h-auto w-full transition-opacity duration-700", has ? "opacity-100" : "opacity-0")}
    />
  );
}

export function Banners() {
  const { t, locale, dir } = useT();
  const reduce = useReducedMotion();
  const services = useStore((s) => s.services);
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false);
  // which scenes to download: the shown one and the next, so a swipe never waits
  const [mask, setMask] = useState(0);
  const [near, setNear] = useState(false);
  const box = useRef<HTMLElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const rtl = dir === "rtl";

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setNear(e.isIntersecting);
        if (e.isIntersecting) setMask((m) => m | 3);
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const pics = useFrames(mask);

  const go = useCallback((n: number) => {
    const k = ((n % 3) + 3) % 3;
    setAt(k);
    setMask((m) => m | (1 << k) | (1 << ((k + 1) % 3)));
  }, []);

  const running = !paused && !hold && near && !reduce;
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => go(at + 1), HOLD);
    return () => clearTimeout(id);
  }, [running, at, go]);

  const s = SLIDES[at];
  const svc = services.find((x) => x.slug === s.slug);
  const from = svc?.packages.length ? Math.min(...svc.packages.map((p) => p.price)) : undefined;
  const dark = s.tone === "dark";
  const key = (k: string) => t(k as DictKey);

  return (
    <section
      ref={box}
      aria-roledescription={locale === "ar" ? "عرض متتالٍ" : "carousel"}
      aria-label={t("ban.label")}
      className="wrap pt-6 md:pt-10"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHold(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(at + (rtl ? 1 : -1));
        if (e.key === "ArrowRight") go(at + (rtl ? -1 : 1));
      }}
    >
      <div
        className="ban relative isolate overflow-hidden rounded-[32px] transition-[background-color] duration-700"
        style={{ backgroundColor: s.bg, ["--glow" as string]: s.glow }}
        onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const p = swipe.current;
          swipe.current = null;
          if (!p) return;
          const dx = e.clientX - p.x;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - p.y)) go(at + ((dx < 0) !== rtl ? 1 : -1));
        }}
      >
        <div aria-hidden className="ban-glow pointer-events-none absolute inset-0 -z-10" />
        <div aria-hidden className={cx("ban-grid pointer-events-none absolute inset-0 -z-10", dark ? "opacity-[0.16]" : "opacity-[0.5]")} />

        <div className="grid items-center lg:h-[600px] lg:grid-cols-12">
          {/* words */}
          <div className={cx("relative z-10 min-h-[502px] px-6 pt-8 pb-2 sm:min-h-[420px] sm:px-10 lg:col-span-5 lg:min-h-0 lg:pt-12 lg:pb-24 lg:ps-14 lg:pe-0", dark ? "text-paper" : "text-ink")}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={s.id}
                role="group"
                aria-roledescription={locale === "ar" ? "شريحة" : "slide"}
                aria-label={`${at + 1} / 3`}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 26 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.7, ease } }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -14, transition: { duration: 0.3 } }}
              >
                <span className={cx("inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-medium", dark ? "bg-paper/12 text-paper" : "bg-paper text-violet-deep shadow-[0_1px_0_rgb(0_0_0/0.04)]")}>
                  <span className={cx("size-1.5 rounded-full", dark ? "bg-paper" : "bg-violet")} />
                  {key(`ban.${s.id}.tag`)}
                </span>
                <h2 className={cx("display mt-5 font-semibold", locale === "ar" ? "text-[clamp(34px,3.9vw,54px)]" : "text-[clamp(30px,3.5vw,50px)]")}>{key(`ban.${s.id}.title`)}</h2>
                <p className={cx("mt-4 max-w-md text-[17px] leading-relaxed", dark ? "text-paper/80" : "text-graphite")}>{key(`ban.${s.id}.lead`)}</p>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {s.chips.map((c) => (
                    <li key={c} className={cx("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13.5px]", dark ? "border-paper/25 text-paper" : "border-ink/10 bg-paper/60 text-ink")}>
                      <Check className={cx("size-3.5", dark ? "text-paper" : "text-violet")} strokeWidth={2.4} aria-hidden />
                      {key(c)}
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Link
                    href={`/services/${s.slug}`}
                    className={cx(
                      "group inline-flex h-14 items-center gap-2 rounded-full px-7 text-base font-medium transition-[background-color,color,transform] duration-200 active:scale-[0.98]",
                      dark ? "bg-paper text-ink hover:bg-lav" : "bg-ink text-paper hover:bg-violet",
                    )}
                  >
                    {key(`ban.${s.id}.cta`)}
                    {rtl ? <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden /> : <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />}
                  </Link>
                  {from !== undefined && (
                    <span className={cx("text-[14.5px]", dark ? "text-paper/80" : "text-graphite")}>
                      {t("ban.from")} <span className={cx("num font-semibold", dark ? "text-paper" : "text-ink")}>{money(from, locale)}</span>
                    </span>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* the scene */}
          <div className="relative lg:col-span-7">
            <div className="relative mx-auto -mt-2 aspect-[5/4] w-[112%] max-w-[760px] -translate-x-[6%] rtl:translate-x-[6%] sm:w-full sm:translate-x-0 rtl:sm:translate-x-0 lg:mt-0">
              {SLIDES.map((x, i) => (
                <div
                  key={x.id}
                  className={cx("absolute inset-0 transition-[opacity,transform] duration-[900ms] ease-[cubic-bezier(.16,1,.3,1)]", i === at ? "opacity-100" : "pointer-events-none opacity-0", i === at || reduce ? "translate-x-0 scale-100" : "scale-[0.96]")}
                  style={i === at || reduce ? undefined : { transform: `translateX(${(i < at) !== rtl ? -6 : 6}%) scale(0.96)` }}
                >
                  {!!(mask & (1 << i)) && <Scene id={x.id} pics={pics[x.id]} active={i === at} reduce={reduce} />}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* controls */}
        <div className={cx("relative z-20 -mt-4 flex items-center justify-between gap-4 px-6 pb-5 sm:px-10 lg:absolute lg:inset-x-0 lg:bottom-0 lg:mt-0 lg:pb-6 lg:ps-14", dark ? "text-paper" : "text-ink")}>
          <div className="flex items-center gap-2">
            {SLIDES.map((x, i) => (
              <button
                key={x.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`${t("ban.show")} ${i + 1}: ${key(`ban.${x.id}.tag`)}`}
                aria-current={i === at}
                className="group relative flex h-8 items-center"
              >
                <span className={cx("relative block h-1.5 overflow-hidden rounded-full transition-[width] duration-500", i === at ? "w-14" : "w-6", dark ? "bg-paper/25" : "bg-ink/12")}>
                  {i === at && (
                    <span
                      key={`${at}-${running}`}
                      className={cx("ban-fill absolute inset-y-0 start-0 rounded-full", dark ? "bg-paper" : "bg-ink")}
                      style={{ animationDuration: `${HOLD}ms`, animationPlayState: running ? "running" : "paused", width: running ? undefined : "100%" }}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? t("ban.play") : t("ban.pause")}
              className={cx("grid size-11 place-items-center rounded-full transition-colors", dark ? "hover:bg-paper/12" : "hover:bg-ink/5")}
            >
              {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
            </button>
            <button
              type="button"
              onClick={() => go(at - 1)}
              aria-label={t("ban.prev")}
              className={cx("grid size-11 place-items-center rounded-full border transition-colors", dark ? "border-paper/30 hover:bg-paper hover:text-ink" : "border-ink/15 bg-paper/50 hover:bg-ink hover:text-paper")}
            >
              {rtl ? <ArrowRight className="size-4" aria-hidden /> : <ArrowLeft className="size-4" aria-hidden />}
            </button>
            <button
              type="button"
              onClick={() => go(at + 1)}
              aria-label={t("ban.next")}
              className={cx("grid size-11 place-items-center rounded-full border transition-colors", dark ? "border-paper/30 hover:bg-paper hover:text-ink" : "border-ink/15 bg-paper/50 hover:bg-ink hover:text-paper")}
            >
              {rtl ? <ArrowLeft className="size-4" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
