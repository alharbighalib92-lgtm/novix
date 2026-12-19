"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Captions, CaptionsOff, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { RevealWords, Reveal } from "../motion/reveal";
import { ButtonLink } from "../ui/button";
import { ArrowIcon } from "./arrow";
import { useT } from "@/lib/use-t";
import type { DictKey } from "@/lib/i18n";
import { cx } from "@/lib/format";

const SRC = "/video/novix-showreel.mp4";
const POSTER = "/video/novix-showreel-poster.webp";
const END = 50.4; // after this the film is the closing card, not a service

/** Where each service starts in the film, in seconds. */
const CHAPTERS: { at: number; key: DictKey }[] = [
  { at: 6.0, key: "reel.c.idea" },
  { at: 10.8, key: "reel.c.ux" },
  { at: 17.4, key: "reel.c.web" },
  { at: 24.0, key: "reel.c.store" },
  { at: 32.4, key: "reel.c.ai" },
  { at: 40.8, key: "reel.c.brand" },
  { at: 45.6, key: "reel.c.care" },
];

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** The NOVIX film: a one-minute 3D tour of the services, with chapters that jump to each one. */
export function Showreel() {
  const { t, locale } = useT();
  const reduce = !!useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [load, setLoad] = useState(false); // fetch the file only when the section is close
  const [inView, setInView] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [heard, setHeard] = useState(false); // the visitor turned the sound on at least once
  const [cc, setCc] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(59.4);
  const userPaused = useRef(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const near = new IntersectionObserver(([e]) => e.isIntersecting && setLoad(true), { rootMargin: "600px" });
    const seen = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.45 });
    near.observe(el);
    seen.observe(el);
    return () => {
      near.disconnect();
      seen.disconnect();
    };
  }, []);

  // Muted preview plays while the film is on screen; it never starts itself for reduced motion.
  useEffect(() => {
    const v = video.current;
    if (!v || !load) return;
    if (inView && !reduce && !userPaused.current) v.play().catch(() => {});
    if (!inView && !v.paused) v.pause();
  }, [inView, load, reduce]);

  // Captions follow the site language.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    for (const tr of Array.from(v.textTracks)) tr.mode = cc && tr.language === locale ? "showing" : "hidden";
  }, [cc, locale, load]);

  const play = () => {
    const v = video.current;
    if (!v) return;
    userPaused.current = false;
    if (v.ended) v.currentTime = 0;
    v.play().catch(() => {});
  };

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) play();
    else {
      userPaused.current = true;
      v.pause();
    }
  };

  const sound = () => {
    const v = video.current;
    if (!v) return;
    if (!heard) {
      // First time with sound: start over so the voice-over is heard from its first line.
      v.currentTime = 0;
      setHeard(true);
    }
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted) play();
  };

  /** The big play button: the film from the start, with its voice. */
  const watch = () => {
    const v = video.current;
    if (!v) return;
    v.currentTime = 0;
    v.muted = false;
    setMuted(false);
    setHeard(true);
    play();
  };

  const jump = (at: number) => {
    const v = video.current;
    if (!v) return;
    if (!load) setLoad(true);
    v.currentTime = at;
    play();
  };

  const active = time < END ? CHAPTERS.reduce((a, c, i) => (time >= c.at ? i : a), -1) : -1;

  return (
    <section className="wrap py-24 md:py-32" aria-labelledby="reel-h">
      <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="order-2 lg:order-1 lg:col-span-6">
          <RevealWords id="reel-h" text={t("reel.title")} className="display text-[clamp(36px,5vw,64px)] font-semibold" />
          <Reveal delay={0.2}>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-graphite">{t("reel.lead")}</p>
          </Reveal>

          <Reveal delay={0.3}>
            <p id="reel-ch" className="mt-12 mb-3 text-[15px] font-medium">
              {t("reel.chapters")}
            </p>
            <ol aria-labelledby="reel-ch" className="border-t border-line">
              {CHAPTERS.map((c, i) => {
                const on = i === active;
                const next = CHAPTERS[i + 1]?.at ?? END;
                const k = on ? Math.min(1, (time - c.at) / (next - c.at)) : 0;
                return (
                  <li key={c.key} className="border-b border-line">
                    <button
                      type="button"
                      onClick={() => jump(c.at)}
                      aria-current={on ? "step" : undefined}
                      className="group relative flex w-full items-center gap-5 py-3.5 text-start"
                    >
                      <span className={cx("num w-10 shrink-0 text-[13px] tabular-nums", on ? "text-violet" : "text-graphite")}>
                        {clock(c.at)}
                      </span>
                      <span className={cx("flex-1 text-[17px] transition-colors", on ? "font-semibold text-ink" : "text-ink/75 group-hover:text-ink")}>
                        {t(c.key)}
                      </span>
                      <Play
                        size={14}
                        strokeWidth={2.4}
                        aria-hidden="true"
                        className={cx("shrink-0 fill-current transition-opacity", on ? "text-violet opacity-100" : "opacity-0 group-hover:opacity-60")}
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-px start-0 h-[2px] bg-violet"
                        style={{ width: `${k * 100}%` }}
                      />
                    </button>
                  </li>
                );
              })}
            </ol>
          </Reveal>

          <Reveal delay={0.35} className="mt-10">
            <ButtonLink href="/checkout" size="lg">
              {t("home.cta.btn")} <ArrowIcon />
            </ButtonLink>
          </Reveal>
        </div>

        <Reveal className="order-1 lg:order-2 lg:col-span-6">
          <div
            ref={box}
            className="relative mx-auto aspect-[9/16] w-full max-w-[400px] overflow-hidden rounded-[32px] bg-[#0d0a1c] ring-1 ring-line"
          >
            <video
              ref={video}
              src={load ? SRC : undefined}
              poster={POSTER}
              muted={muted}
              loop={!heard}
              playsInline
              preload={load ? "metadata" : "none"}
              aria-label={t("reel.video")}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => setPlaying(false)}
              onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 59.4)}
              onClick={toggle}
              className="reel-video absolute inset-0 h-full w-full cursor-pointer object-cover"
            >
              <track kind="captions" src="/video/novix-showreel.ar.vtt" srcLang="ar" label="العربية" />
              <track kind="captions" src="/video/novix-showreel.en.vtt" srcLang="en" label="English" />
            </video>

            {/* Before the first play: one clear way in. */}
            {!playing && time === 0 && (
              <button
                type="button"
                onClick={watch}
                className="absolute inset-0 grid place-items-center"
                aria-label={t("reel.watch")}
              >
                <span className="grid h-16 w-16 place-items-center rounded-full bg-paper text-ink shadow-[0_10px_40px_rgba(0,0,0,.35)]">
                  <Play size={22} strokeWidth={2.4} className="translate-x-px fill-current" aria-hidden="true" />
                </span>
              </button>
            )}

            <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/45 to-transparent p-3 pt-10">
              <button
                type="button"
                onClick={sound}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-paper ps-3 pe-4 text-[14px] font-medium text-ink transition hover:bg-lav"
              >
                {muted ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
                {muted ? t(heard ? "reel.unmute" : "reel.sound") : t("reel.mute")}
              </button>
              <span className="flex-1" />
              <button
                type="button"
                onClick={() => setCc((x) => !x)}
                aria-pressed={cc}
                aria-label={t("reel.cc")}
                className={cx("grid h-10 w-10 place-items-center rounded-full transition", cc ? "bg-paper text-ink" : "bg-black/35 text-paper hover:bg-black/50")}
              >
                {cc ? <Captions size={18} aria-hidden="true" /> : <CaptionsOff size={18} aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={toggle}
                aria-label={t(playing ? "journey.pause" : "journey.play")}
                className="grid h-10 w-10 place-items-center rounded-full bg-black/35 text-paper transition hover:bg-black/50"
              >
                {playing ? <Pause size={17} className="fill-current" aria-hidden="true" /> : <Play size={17} className="translate-x-px fill-current" aria-hidden="true" />}
              </button>
            </div>

            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/15" aria-hidden="true">
              <div className="h-full bg-violet" style={{ width: `${Math.min(100, (time / dur) * 100)}%` }} />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
