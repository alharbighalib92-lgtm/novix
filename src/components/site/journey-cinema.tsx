"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import { JourneyFilm } from "../three";
import type { FilmClock } from "../three/journey-film";
import { ArrowIcon } from "./arrow";
import { CHAPTER_S, INTRO_S, type Journey } from "@/lib/journeys";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";

const EASE = [0.2, 0.7, 0.2, 1] as const;

/** The full-screen film: title card, a chapter at a time with its caption, then the closing card. */
export function JourneyCinema({ journey, onClose, onOther }: { journey: Journey; onClose: () => void; onOther: () => void }) {
  const { t, p, locale, dir } = useT();
  const reduce = !!useReducedMotion();
  const n = journey.chapters.length;
  const clock = useRef<FilmClock>({ phase: "intro", chapter: 0, t: 0 });
  const [phase, setPhase] = useState<FilmClock["phase"]>("intro");
  const [chapter, setChapter] = useState(0);
  const [playing, setPlaying] = useState(true);
  const playingRef = useRef(true);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  // The clock. Captions and the timeline follow it even if the 3D can't run.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const c = clock.current;
      if (playingRef.current) {
        c.t += dt;
        if (c.phase === "intro" && c.t >= INTRO_S) {
          c.phase = "play";
          c.t = 0;
          setPhase("play");
        } else if (c.phase === "play" && c.t >= CHAPTER_S) {
          if (c.chapter < n - 1) {
            c.chapter += 1;
            c.t = 0;
            setChapter(c.chapter);
          } else {
            c.phase = "end";
            c.t = 0;
            setPhase("end");
          }
        }
      }
      bars.current.forEach((el, i) => {
        if (!el) return;
        const f = c.phase === "end" || i < c.chapter ? 1 : c.phase === "play" && i === c.chapter ? Math.min(1, c.t / CHAPTER_S) : 0;
        el.style.transform = `scaleX(${f})`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [n]);

  const play = (v: boolean) => {
    playingRef.current = v;
    setPlaying(v);
  };
  const jump = (i: number) => {
    const c = clock.current;
    c.phase = "play";
    c.chapter = Math.max(0, Math.min(n - 1, i));
    c.t = 0;
    setPhase("play");
    setChapter(c.chapter);
    play(true);
  };
  const replay = () => {
    clock.current = { phase: "intro", chapter: 0, t: 0 };
    setPhase("intro");
    setChapter(0);
    play(true);
  };

  // Keyboard, focus and page scroll while the film is open.
  const keys = useRef({ onClose, jump, play, playing });
  useEffect(() => {
    keys.current = { onClose, jump, play, playing };
  });
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      const k = keys.current;
      if (e.key === "Escape") return k.onClose();
      if (e.key === " " && (e.target as HTMLElement)?.tagName !== "BUTTON") {
        e.preventDefault();
        return k.play(!k.playing);
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const fwd = (e.key === "ArrowLeft") === (document.documentElement.dir === "rtl");
        const c = clock.current;
        const cur = c.phase === "intro" ? -1 : c.phase === "end" ? n : c.chapter;
        return k.jump(fwd ? cur + 1 : cur - 1);
      }
      if (e.key === "Tab" && root.current) {
        const f = [...root.current.querySelectorAll<HTMLElement>("button, a[href]")].filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = prev;
      opener?.focus?.();
    };
  }, [n]);

  const ch = journey.chapters[chapter];

  return createPortal(
    <motion.div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-labelledby="jr-title"
      dir={dir}
      className="fixed inset-0 z-[100] overflow-hidden bg-paper text-ink"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <JourneyFilm journey={journey} clock={clock} locale={locale} reduce={reduce} className="absolute inset-0" />

      {/* paper washes so the words always sit on calm ground */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-paper via-paper/80 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-paper via-paper/85 to-transparent" />

      <header className="absolute inset-x-0 top-0 flex items-start justify-between gap-4 px-5 pt-5 md:px-10 md:pt-7">
        <div className="min-w-0">
          <p className="text-[12.5px] text-graphite">{t("journey.kicker")}</p>
          <h2 id="jr-title" className="mt-0.5 truncate text-[16px] font-semibold md:text-[18px]">
            {p(journey.title)}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {phase !== "end" && (
            <Pill onClick={() => play(!playing)} label={playing ? t("journey.pause") : t("journey.play")}>
              {playing ? <Pause size={16} strokeWidth={2} /> : <Play size={16} strokeWidth={2} />}
            </Pill>
          )}
          <Pill onClick={replay} label={t("journey.replay")}>
            <RotateCcw size={16} strokeWidth={2} />
          </Pill>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-[14px] font-medium text-paper transition hover:bg-violet"
          >
            <X size={16} strokeWidth={2} aria-hidden="true" />
            <span className="hidden sm:inline">{t("journey.close")}</span>
            <span className="sr-only sm:hidden">{t("journey.close")}</span>
          </button>
        </div>
      </header>

      <AnimatePresence>
        {phase === "intro" && (
          <motion.div
            key="intro"
            className="pointer-events-none absolute inset-0 grid place-items-center px-6 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -16, transition: { duration: 0.6 } }}
          >
            <div className="relative">
              <div className="absolute -inset-x-16 -inset-y-12 -z-10 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.96),rgba(255,255,255,0))]" />
              <motion.p
                className="display mx-auto max-w-[14ch] text-[clamp(40px,7.2vw,104px)] font-semibold leading-[1.02]"
                initial={{ y: 28, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.15, duration: 0.9, ease: EASE }}
              >
                {p(journey.title)}
              </motion.p>
              <motion.p
                className="mt-5 text-[clamp(16px,1.6vw,20px)] text-graphite"
                initial={{ y: 16, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.55, duration: 0.8, ease: EASE }}
              >
                {p(journey.tagline)}
              </motion.p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pointer-events-none absolute inset-x-0 bottom-[84px] px-5 md:bottom-[112px] md:px-10" aria-live="polite">
        <AnimatePresence mode="wait">
          {phase === "play" && (
            <motion.div
              key={chapter}
              className="max-w-xl"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.55, ease: EASE }}
            >
              <p className="text-[13px] font-medium text-violet">
                {t("journey.chapter")} <span className="num">{chapter + 1}</span> / <span className="num">{n}</span>
              </p>
              <h3 className="display mt-2 text-[clamp(28px,3.8vw,52px)] font-semibold leading-[1.06]">{p(ch.title)}</h3>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-graphite md:text-[17px]">{p(ch.caption)}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <nav aria-label={t("journey.chapters")} className="absolute inset-x-0 bottom-0 px-5 pb-5 md:px-10 md:pb-8">
        <ol className="grid gap-2 md:gap-4" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {journey.chapters.map((c, i) => {
            const on = phase === "play" && i === chapter;
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => jump(i)}
                  aria-current={on ? "step" : undefined}
                  aria-label={`${t("journey.chapter")} ${i + 1}: ${p(c.title)}`}
                  className="group block w-full py-2 text-start"
                >
                  <span className="relative block h-[3px] overflow-hidden rounded-full bg-ink/10">
                    <span
                      ref={(el) => {
                        bars.current[i] = el;
                      }}
                      className="absolute inset-0 origin-left rounded-full bg-violet rtl:origin-right"
                      style={{ transform: "scaleX(0)" }}
                    />
                  </span>
                  <span className="mt-3 hidden items-baseline gap-2 md:flex">
                    <span className={cx("num text-[12px]", on ? "text-violet" : "text-graphite")}>{i + 1}</span>
                    <span className={cx("text-[13.5px] leading-snug transition-colors", on ? "font-medium text-ink" : "text-graphite group-hover:text-ink")}>
                      {p(c.title)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <AnimatePresence>
        {phase === "end" && (
          <motion.div
            key="end"
            className="absolute inset-x-0 top-[13vh] flex justify-center px-6 md:top-[15vh]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.6, duration: 0.8 }}
          >
            <div className="relative text-center">
              <div className="absolute -inset-x-20 -inset-y-16 -z-10 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.97),rgba(255,255,255,0))]" />
              <motion.p
                className="display mx-auto max-w-[16ch] text-[clamp(36px,6vw,84px)] font-semibold leading-[1.04]"
                initial={{ y: 24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.8, duration: 0.9, ease: EASE }}
              >
                {p(journey.end)}
              </motion.p>
              <motion.div
                className="mt-9 flex flex-wrap justify-center gap-3"
                initial={{ y: 14, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.2, duration: 0.7, ease: EASE }}
              >
                <Link
                  href={`/services/${journey.service}`}
                  onClick={onClose}
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[15px] font-medium text-paper transition hover:bg-violet"
                >
                  {t("journey.start")} <ArrowIcon />
                </Link>
                <button type="button" onClick={replay} className="inline-flex h-12 items-center gap-2 rounded-full bg-paper px-6 text-[15px] font-medium ring-1 ring-ink/15 transition hover:ring-ink">
                  <RotateCcw size={16} strokeWidth={2} aria-hidden="true" /> {t("journey.replay")}
                </button>
                <button type="button" onClick={onOther} className="inline-flex h-12 items-center rounded-full bg-paper px-6 text-[15px] font-medium ring-1 ring-ink/15 transition hover:ring-ink">
                  {t("journey.other")}
                </button>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>,
    document.body,
  );
}

function Pill({ onClick, label, children }: { onClick: () => void; label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-10 items-center gap-2 rounded-full bg-paper/90 px-3.5 text-[14px] font-medium ring-1 ring-ink/15 backdrop-blur transition hover:ring-ink sm:px-4"
    >
      <span aria-hidden="true">{children}</span>
      <span className="hidden sm:inline">{label}</span>
      <span className="sr-only sm:hidden">{label}</span>
    </button>
  );
}
