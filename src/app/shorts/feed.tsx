"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, ChevronDown, ChevronUp, Heart, Music2, Pause, Play, Share2, ShoppingBag, Volume2, VolumeX, X } from "lucide-react";
import { Logo, Mark } from "@/components/site/logo";
import type { ShortItem as Short } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";

const LIKES_KEY = "novix-shorts-likes";

function useLikes() {
  const [likes, setLikes] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem(LIKES_KEY) || "[]");
    } catch {
      return [];
    }
  });
  const set = useCallback((id: string, on: boolean) => {
    setLikes((cur) => {
      const next = on ? [...new Set([...cur, id])] : cur.filter((x) => x !== id);
      try {
        localStorage.setItem(LIKES_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);
  return [likes, set] as const;
}

type Burst = { id: number; x: number; y: number };

function Slide({
  s,
  index,
  active,
  near,
  muted,
  liked,
  onMute,
  onLike,
  onShare,
}: {
  s: Short;
  index: number;
  active: boolean;
  near: boolean;
  muted: boolean;
  liked: boolean;
  onMute: () => void;
  onLike: (on: boolean) => void;
  onShare: () => void;
}) {
  const { t, p, locale } = useT();
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [flash, setFlash] = useState<"play" | "pause" | null>(null);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const lastTap = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Play the slide in view from the start; stop the others.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active) {
      v.currentTime = 0;
      v.play().catch(() => {
        // Autoplay with sound can be refused; fall back to muted.
        v.muted = true;
        v.play().catch(() => {});
      });
    } else {
      v.pause();
    }
  }, [active]);

  useEffect(() => {
    if (video.current) video.current.muted = muted;
  }, [muted]);

  // Progress bar, written straight to the DOM to stay smooth.
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const tick = () => {
      const v = video.current;
      if (v && bar.current && v.duration) bar.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setFlash("play");
    } else {
      v.pause();
      setFlash("pause");
    }
    setTimeout(() => setFlash(null), 600);
  };

  const tap = (e: React.PointerEvent<HTMLDivElement>) => {
    const now = Date.now();
    const r = e.currentTarget.getBoundingClientRect();
    if (now - lastTap.current < 280) {
      // double tap: like, with a heart where the finger is
      if (tapTimer.current) clearTimeout(tapTimer.current);
      lastTap.current = 0;
      onLike(true);
      const b = { id: now, x: e.clientX - r.left, y: e.clientY - r.top };
      setBursts((cur) => [...cur, b]);
      setTimeout(() => setBursts((cur) => cur.filter((x) => x.id !== b.id)), 900);
      return;
    }
    lastTap.current = now;
    tapTimer.current = setTimeout(toggle, 280);
  };

  const seek = (e: React.PointerEvent<HTMLDivElement>) => {
    const v = video.current;
    if (!v || !v.duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    const f = (e.clientX - r.left) / r.width;
    v.currentTime = Math.max(0, Math.min(1, f)) * v.duration;
  };

  const rail = (
    <div className="flex flex-col items-center gap-5 text-white">
      <Link href="/" aria-label="NOVIX" className="relative mb-2">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-white">
          <Mark className="h-6 w-6 text-black" />
        </span>
        <span className="absolute -bottom-2 left-1/2 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full bg-violet text-[14px] leading-none">+</span>
      </Link>
      <button type="button" onClick={() => onLike(!liked)} aria-pressed={liked} aria-label={t("sh.like")} className="flex flex-col items-center gap-1">
        <motion.span whileTap={{ scale: 0.8 }} animate={liked ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.35 }} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/12 backdrop-blur">
          <Heart size={26} className={liked ? "fill-[#ff2e63] text-[#ff2e63]" : ""} />
        </motion.span>
        <span className="text-[12px] font-medium drop-shadow">{t("sh.like")}</span>
      </button>
      <button type="button" onClick={onShare} aria-label={t("sh.share")} className="flex flex-col items-center gap-1">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/12 backdrop-blur"><Share2 size={23} /></span>
        <span className="text-[12px] font-medium drop-shadow">{t("sh.share")}</span>
      </button>
      <Link href={s.href} className="flex flex-col items-center gap-1">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-violet shadow-[0_0_24px_rgba(107,44,245,.7)]"><ShoppingBag size={22} /></span>
        <span className="text-[12px] font-medium drop-shadow">{t("sh.order")}</span>
      </Link>
      <button type="button" onClick={onMute} aria-label={muted ? t("sh.sound") : t("sh.mute")} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/12 backdrop-blur">
        {muted ? <VolumeX size={22} /> : <Volume2 size={22} />}
      </button>
      <span aria-hidden="true" className={cx("mt-1 flex h-11 w-11 items-center justify-center rounded-full border-[7px] border-[#222] bg-gradient-to-br from-violet to-[#1a0a4a]", active && !paused && "animate-[spin_4s_linear_infinite]")}>
        <Mark className="h-3.5 w-3.5 text-white" />
      </span>
    </div>
  );

  return (
    <section
      data-index={index}
      aria-roledescription="slide"
      aria-label={p(s.title)}
      className="relative flex h-[100dvh] w-full snap-start snap-always items-center justify-center overflow-hidden"
    >
      {/* blurred backdrop for wide screens */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={s.poster || undefined} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-40 blur-3xl" />
      <div className="absolute inset-0 bg-black/40" />

      <div className="relative flex h-full w-full items-center justify-center gap-5 md:h-[calc(100dvh-40px)] md:w-auto">
        <div className="relative h-full w-full overflow-hidden bg-black md:aspect-[9/16] md:w-auto md:rounded-[28px] md:shadow-[0_30px_80px_rgba(0,0,0,.6)] md:ring-1 md:ring-white/10">
          <video
            ref={video}
            src={near ? s.src : undefined}
            poster={s.poster || undefined}
            playsInline
            loop
            muted={muted}
            preload={active ? "auto" : near ? "metadata" : "none"}
            onPlay={() => setPaused(false)}
            onPause={() => setPaused(true)}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0" onPointerUp={tap} aria-label={paused ? t("sh.play") : t("sh.pause")} role="button" tabIndex={-1} />

          <AnimatePresence>
            {flash && (
              <motion.span
                key={flash}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.3 }}
                className="pointer-events-none absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur"
              >
                {flash === "play" ? <Play size={34} className="ms-1 fill-white" /> : <Pause size={34} className="fill-white" />}
              </motion.span>
            )}
          </AnimatePresence>
          {paused && !flash && (
            <span className="pointer-events-none absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white/90">
              <Play size={34} className="ms-1 fill-white/90" />
            </span>
          )}
          {bursts.map((b) => (
            <motion.span
              key={b.id}
              initial={{ opacity: 0, scale: 0.4, rotate: -15 }}
              animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.3, 1.1, 1.6], y: [0, -10, -20, -70] }}
              transition={{ duration: 0.9, ease: "easeOut" }}
              className="pointer-events-none absolute -ml-12 -mt-12"
              style={{ left: b.x, top: b.y }}
            >
              <Heart size={96} className="fill-[#ff2e63] text-[#ff2e63] drop-shadow-[0_6px_20px_rgba(255,46,99,.6)]" />
            </motion.span>
          ))}

          {/* caption */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pb-6 pt-28 text-white md:pb-7">
            <div className="pointer-events-auto max-w-[calc(100%-76px)] md:max-w-none">
              <p className="flex items-center gap-1.5 text-[15px] font-semibold">
                <span dir="ltr">@novix.sa</span>
                <BadgeCheck size={16} className="fill-[#20d5ec] text-black" />
              </p>
              <h2 className="mt-1.5 text-[17px] font-bold leading-snug">{p(s.title)}</h2>
              <p className="mt-1 text-[14px] leading-relaxed text-white/85">{p(s.caption)}</p>
              <p className="mt-1.5 flex flex-wrap gap-x-2 text-[14px] font-semibold text-[#c9b5ff]">
                {s.tags.map((x) => <span key={x}>#{x}</span>)}
              </p>
              <p className="mt-3 flex items-center gap-2 overflow-hidden text-[13px] text-white/85">
                <Music2 size={14} className="shrink-0" />
                <span className="relative block w-48 overflow-hidden whitespace-nowrap">
                  <span className={cx("inline-block", active && !paused && "animate-[shorts-marquee_9s_linear_infinite]")}>
                    {locale === "ar" ? "الصوت الأصلي · NOVIX · الصوت الأصلي · NOVIX" : "Original sound · NOVIX · Original sound · NOVIX"}
                  </span>
                </span>
              </p>
            </div>
          </div>

          {/* rail over the video on phones */}
          <div className="absolute bottom-24 end-3 md:hidden">{rail}</div>

          {/* progress */}
          <div className="absolute inset-x-0 bottom-0 h-4 cursor-pointer" onPointerDown={seek} aria-hidden="true">
            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/20">
              <div ref={bar} className="h-full origin-left bg-white" style={{ transform: "scaleX(0)" }} />
            </div>
          </div>
        </div>
        {/* rail beside the video on wide screens */}
        <div className="hidden self-end pb-10 md:block">{rail}</div>
      </div>
    </section>
  );
}

export function ShortsFeed({ items: SHORTS }: { items: Short[] }) {
  const { t, p } = useT();
  const locale = useStore((s) => s.locale);
  const setLocale = useStore((s) => s.setLocale);
  const box = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const [likes, setLike] = useLikes();
  const [toast, setToast] = useState<string | null>(null);

  // Which slide is on screen.
  useEffect(() => {
    const root = box.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
      },
      { root, threshold: 0.6 },
    );
    root.querySelectorAll("section[data-index]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Open the video named in ?v= and keep the address in step, so a shared link lands on it.
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("v");
    const i = SHORTS.findIndex((s) => s.id === v);
    if (i > 0) box.current?.querySelector<HTMLElement>(`section[data-index="${i}"]`)?.scrollIntoView({ behavior: "instant" as ScrollBehavior });
  }, [SHORTS]);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (SHORTS[active]) url.searchParams.set("v", SHORTS[active].id);
    window.history.replaceState(null, "", url);
  }, [active, SHORTS]);

  const go = useCallback((d: number) => {
    const i = Math.max(0, Math.min(SHORTS.length - 1, active + d));
    box.current?.querySelector<HTMLElement>(`section[data-index="${i}"]`)?.scrollIntoView({ behavior: "smooth" });
  }, [active, SHORTS.length]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        go(-1);
      }
      else if (e.key === "m") setMuted((m) => !m);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go]);

  const share = async (s: Short) => {
    const url = `${window.location.origin}/shorts?v=${s.id}`;
    try {
      if (navigator.share) return await navigator.share({ title: `NOVIX · ${p(s.title)}`, text: p(s.caption), url });
      await navigator.clipboard.writeText(url);
      setToast(t("sh.copied"));
      setTimeout(() => setToast(null), 1800);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-0 bg-black">
      <div ref={box} className="h-[100dvh] snap-y snap-mandatory overflow-y-scroll overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {SHORTS.map((s, i) => (
          <Slide
            key={s.id}
            s={s}
            index={i}
            active={i === active}
            near={Math.abs(i - active) <= 1}
            muted={muted}
            liked={likes.includes(s.id)}
            onMute={() => setMuted((m) => !m)}
            onLike={(on) => setLike(s.id, on)}
            onShare={() => share(s)}
          />
        ))}
      </div>

      {/* top bar */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent px-4 pb-8 pt-4 text-white">
        <Link href="/" className="pointer-events-auto text-[20px]" aria-label="NOVIX">
          <Logo inverse />
        </Link>
        <p className="font-semibold">{t("sh.title")}</p>
        <div className="pointer-events-auto flex items-center gap-2">
          <button type="button" onClick={() => setLocale(locale === "ar" ? "en" : "ar")} className="h-9 rounded-full bg-white/12 px-3 text-[13px] backdrop-blur">
            {t("nav.lang")}
          </button>
          <Link href="/" aria-label={t("nav.close")} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/12 backdrop-blur">
            <X size={18} />
          </Link>
        </div>
      </div>

      {/* sound prompt until the visitor turns it on */}
      <AnimatePresence>
        {muted && (
          <motion.button
            type="button"
            onClick={() => setMuted(false)}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed left-1/2 top-20 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white px-4 py-2 text-[14px] font-medium text-black shadow-lg"
          >
            <VolumeX size={16} /> {t("sh.tapSound")}
          </motion.button>
        )}
      </AnimatePresence>

      {/* swipe hint on the first video */}
      <AnimatePresence>
        {active === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 1.2 }} className="pointer-events-none fixed inset-x-0 top-[44%] z-10 flex flex-col items-center text-white md:hidden">
            <motion.span animate={{ y: [0, -12, 0] }} transition={{ repeat: Infinity, duration: 1.4 }}>
              <ChevronUp size={30} />
            </motion.span>
            <span className="text-[13px] font-medium drop-shadow">{t("sh.swipe")}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* up / down on wide screens */}
      <div className="fixed end-6 top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-3 md:flex">
        <button type="button" onClick={() => go(-1)} disabled={active === 0} aria-label={t("sh.prev")} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur transition-colors hover:bg-white/25 disabled:opacity-30">
          <ChevronUp size={24} />
        </button>
        <button type="button" onClick={() => go(1)} disabled={active === SHORTS.length - 1} aria-label={t("sh.next")} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur transition-colors hover:bg-white/25 disabled:opacity-30">
          <ChevronDown size={24} />
        </button>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.p role="status" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="fixed bottom-10 left-1/2 z-20 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-[14px] font-medium text-black">
            {toast}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
