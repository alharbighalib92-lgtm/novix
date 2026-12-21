"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useAnimationFrame, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { Heart, Play, Share2, ShoppingBag, Volume2, VolumeX } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { SHORTS } from "@/lib/shorts";
import { Mark } from "./logo";
import type { ShortItem } from "@/lib/types";

const FALLBACK: ShortItem[] = SHORTS.map((s, i) => ({ ...s, src: `/shorts/${s.id}.mp4`, poster: `/shorts/${s.id}.jpg`, hidden: false, order: i, createdAt: "" }));

/**
 * Home-page doorway to the Shorts feed: a phone playing NOVIX's videos at the centre of a
 * slowly turning 3D ring of the others. Every card opens that video in the feed.
 */
export function ShortsStage() {
  const { t, p } = useT();
  const reduce = !!useReducedMotion();
  const stored = useStore((s) => s.shorts);
  const items = (stored.length ? stored.filter((s) => !s.hidden) : FALLBACK).slice(0, 10);
  const box = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [inView, setInView] = useState(false);
  const [current, setCurrent] = useState(0);
  const [muted, setMuted] = useState(true);
  const live = items[current % Math.max(items.length, 1)];

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const a = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "500px" });
    const b = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    a.observe(el);
    b.observe(el);
    return () => {
      a.disconnect();
      b.disconnect();
    };
  }, []);

  useEffect(() => {
    const v = video.current;
    if (!v || !near) return;
    if (inView && !reduce) v.play().catch(() => {});
    else v.pause();
  }, [inView, near, reduce, current]);

  // Pointer tilt for the whole stage, and the ring's own slow turn.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const tiltY = useSpring(useTransform(px, [-1, 1], [-12, 12]), { stiffness: 70, damping: 18 });
  const tiltX = useSpring(useTransform(py, [-1, 1], [8, -8]), { stiffness: 70, damping: 18 });
  const spin = useMotionValue(0);
  useAnimationFrame((_, dt) => {
    if (!reduce && inView) spin.set(spin.get() + dt * 0.006);
  });
  const ring = useTransform(spin, (v) => `rotateY(${v}deg)`);
  const spinVar = useTransform(spin, (v) => `${v}deg`);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width) * 2 - 1);
    py.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };

  const others = items.filter((_, i) => i !== current % items.length);
  const n = Math.max(others.length, 1);

  if (!live) return null;

  return (
    <section ref={box} aria-labelledby="shorts-h" className="relative overflow-hidden bg-black text-white" onPointerMove={onMove} onPointerLeave={() => (px.set(0), py.set(0))}>
      {/* aurora + floor grid */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute start-1/2 top-[18%] h-[620px] w-[620px] -translate-x-1/2 rounded-full bg-violet/45 blur-[140px] rtl:translate-x-1/2" />
        <div className="absolute -bottom-40 end-[-10%] h-[420px] w-[420px] rounded-full bg-[#2d0f8f]/70 blur-[120px]" />
        <div
          className="absolute inset-x-0 bottom-0 h-[46%] opacity-40 [mask-image:linear-gradient(to_top,black,transparent)]"
          style={{
            backgroundImage: "linear-gradient(rgba(170,140,255,.35) 1px, transparent 1px), linear-gradient(90deg, rgba(170,140,255,.35) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            transform: "perspective(600px) rotateX(62deg)",
            transformOrigin: "bottom",
          }}
        />
      </div>

      <div className="wrap relative grid items-center gap-12 py-24 md:py-32 grid-cols-1 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="relative z-10 min-w-0 max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[13px] text-white/80 backdrop-blur">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff2e63]" /> {t("hs.badge").replace("{x}", String(items.length))}
          </p>
          <h2 id="shorts-h" className="display mt-6 text-[clamp(38px,5.4vw,72px)] font-semibold leading-[1.08]">
            {t("hs.title")}
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-white/70">{t("hs.lead")}</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href={`/shorts?v=${live.id}`} className="group inline-flex h-14 items-center gap-3 rounded-full bg-white pe-6 ps-2 text-[16px] font-semibold text-black transition-transform hover:scale-[1.03]">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-violet text-white transition-transform group-hover:rotate-[-8deg]">
                <Play size={18} className="ms-0.5 fill-white" />
              </span>
              {t("hs.cta")}
            </Link>
            <span className="text-[14px] text-white/55">{t("hs.hint")}</span>
          </div>

          {/* quick picks for phones, where the ring is smaller */}
          <ul className="mt-10 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] lg:hidden">
            {items.map((s, i) => (
              <li key={s.id} className="shrink-0">
                <button type="button" onClick={() => setCurrent(i)} aria-pressed={i === current % items.length} aria-label={p(s.title)} className="block w-[72px] overflow-hidden rounded-xl ring-2 ring-transparent aria-pressed:ring-violet">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.poster} alt="" loading="lazy" className="aspect-[9/16] w-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* the 3D stage */}
        <div className="relative mx-auto h-[560px] w-full max-w-[640px] md:h-[640px]" style={{ perspective: "1500px" }}>
          {/* orbit: its own 3D layer, always painted behind the phone */}
          <motion.div className="absolute inset-0" style={{ rotateX: tiltX, rotateY: tiltY, transformStyle: "preserve-3d" }}>
            <div className="absolute left-1/2 top-1/2 h-0 w-0" style={{ transform: "translateZ(-330px) rotateX(-6deg)", transformStyle: "preserve-3d" }}>
            <motion.div className="absolute h-0 w-0" style={{ transform: ring, transformStyle: "preserve-3d", ["--spin" as string]: spinVar }}>
              {others.map((s, i) => {
                const angle = (360 / n) * i;
                return (
                  <div
                    key={s.id}
                    className="absolute"
                    style={{ transform: `rotateY(${angle}deg) translateZ(clamp(230px, 30vw, 330px)) translateY(${i % 2 ? 40 : -50}px)`, transformStyle: "preserve-3d" }}
                  >
                    {/* turn back by the ring's angle so each card keeps facing the viewer */}
                    <div style={{ transform: `rotateY(calc(-1 * (${angle}deg + var(--spin, 0deg))))` }}>
                    <Link
                      href={`/shorts?v=${s.id}`}
                      aria-label={p(s.title)}
                      className="group block w-[108px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[18px] border border-white/15 bg-black shadow-[0_20px_60px_rgba(80,30,220,.45)] transition-[border-color] hover:border-violet md:w-[128px]"
                      onMouseEnter={() => setCurrent(items.indexOf(s))}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.poster} alt="" loading="lazy" className="aspect-[9/16] w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-2 pb-2 pt-6 text-[11px] font-medium leading-tight">{p(s.title)}</span>
                    </Link>
                    </div>
                  </div>
                );
              })}
            </motion.div>
            </div>
          </motion.div>

          {/* phone: a separate layer on top */}
          <motion.div className="absolute inset-0 z-10" style={{ rotateX: tiltX, rotateY: tiltY }}>
            <motion.div
              className="absolute left-1/2 top-1/2 w-[236px] md:w-[262px]"
              style={{ x: "-50%", y: "-50%" }}
              animate={reduce ? undefined : { y: ["-50%", "-52.5%", "-50%"] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            >
              <div className="relative rounded-[44px] bg-gradient-to-b from-[#3a3a44] via-[#121216] to-[#2a2a33] p-[9px] shadow-[0_50px_120px_rgba(107,44,245,.55),inset_0_0_0_1px_rgba(255,255,255,.12)]">
                <div className="relative aspect-[9/19.5] overflow-hidden rounded-[36px] bg-black">
                  <video
                    key={live.id}
                    ref={video}
                    src={near ? live.src : undefined}
                    poster={live.poster}
                    muted={muted}
                    loop
                    playsInline
                    preload="none"
                    onEnded={() => setCurrent((c) => c + 1)}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <span aria-hidden="true" className="absolute left-1/2 top-2.5 z-10 h-[22px] w-[78px] -translate-x-1/2 rounded-full bg-black" />
                  <Link href={`/shorts?v=${live.id}`} aria-label={`${t("hs.cta")}: ${p(live.title)}`} className="absolute inset-0 z-[1]" />
                  {/* mini feed chrome */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] bg-gradient-to-t from-black/85 to-transparent p-3 pt-16">
                    <p className="text-[11px] font-semibold" dir="ltr">@novix.sa</p>
                    <p className="mt-0.5 line-clamp-1 text-[12.5px] font-bold">{p(live.title)}</p>
                    <div className="mt-2 h-[2px] overflow-hidden rounded-full bg-white/25">
                      <motion.div key={live.id} className="h-full origin-left bg-white" initial={{ scaleX: 0 }} animate={inView && !reduce ? { scaleX: 1 } : { scaleX: 0 }} transition={{ duration: 14, ease: "linear" }} />
                    </div>
                  </div>
                  <div className="pointer-events-none absolute bottom-16 end-2.5 z-[2] flex flex-col items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white"><Mark className="h-4 w-4 text-black" /></span>
                    <Heart size={20} className="fill-white/90 text-white/90" />
                    <Share2 size={18} />
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet"><ShoppingBag size={15} /></span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? t("sh.sound") : t("sh.mute")}
                    className="absolute end-2.5 top-10 z-[3] flex h-8 w-8 items-center justify-center rounded-full bg-black/45 backdrop-blur"
                  >
                    {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                  </button>
                </div>
              </div>
              {/* reflection glow on the floor */}
              <div aria-hidden="true" className="mx-auto mt-6 h-6 w-3/4 rounded-[50%] bg-violet/50 blur-xl" />
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
