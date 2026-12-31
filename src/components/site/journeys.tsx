"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Clapperboard, Play, ShoppingCart, Smartphone } from "lucide-react";
import { JourneyFilm } from "../three";
import type { FilmClock } from "../three/film-kit";
import { JourneyCinema } from "./journey-cinema";
import { PlatformLogo } from "./platform-logo";
import { RevealWords, Reveal } from "../motion/reveal";
import { JOURNEYS, isPlatform, type JourneyId } from "@/lib/journeys";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";

/** The leaf mark from the brand film, as a small icon for the brand option. */
function BrandGlyph() {
  return (
    <span
      className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px] bg-lav ring-1 ring-line"
      aria-hidden="true"
    >
      <svg viewBox="-1.3 -1.3 2.6 2.6" className="h-7 w-7 rotate-45">
        <path
          d="M0 -0.953 A1.1 1.1 0 0 1 0 0.953 A1.1 1.1 0 0 1 0 -0.953 Z"
          fill="#6b2cf5"
          fillOpacity="0.14"
          stroke="#6b2cf5"
          strokeWidth="0.16"
        />
        <circle r="0.17" fill="#6b2cf5" />
      </svg>
    </span>
  );
}

const ICON = { app: Smartphone, motion: Clapperboard, store: ShoppingCart } as const;

function Glyph({ id }: { id: keyof typeof ICON }) {
  const I = ICON[id];
  return (
    <span
      className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px] bg-lav text-violet ring-1 ring-line"
      aria-hidden="true"
    >
      <I size={24} strokeWidth={1.75} />
    </span>
  );
}

function useNear<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setNear(e.isIntersecting);
        if (e.isIntersecting) setSeen(true);
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, near, seen] as const;
}

/** "How we build your project": pick a journey, see its whole path drawn, then watch the film. */
export function Journeys({ headingId = "journey-h" }: { headingId?: string }) {
  const { t, p, locale } = useT();
  const reduce = !!useReducedMotion();
  const [sel, setSel] = useState<JourneyId>("salla");
  const [open, setOpen] = useState<JourneyId | null>(null);
  const [panel, near, seen] = useNear<HTMLDivElement>();
  const section = useRef<HTMLElement>(null);
  const overview = useRef<FilmClock>({ phase: "end", chapter: 0, t: 0 });
  const j = JOURNEYS.find((x) => x.id === sel) ?? JOURNEYS[0];
  const playing = JOURNEYS.find((x) => x.id === open);

  const move = (d: number) => {
    const i = JOURNEYS.findIndex((x) => x.id === sel);
    const next = JOURNEYS[(i + d + JOURNEYS.length) % JOURNEYS.length];
    setSel(next.id);
    document.getElementById(`jr-opt-${next.id}`)?.focus();
  };

  return (
    <section
      ref={section}
      className="wrap py-24 md:py-32"
      aria-labelledby={headingId}
    >
      <div className="max-w-2xl">
        <RevealWords
          id={headingId}
          text={t("journey.title")}
          className="display text-[clamp(36px,5vw,64px)] font-semibold"
        />
        <Reveal delay={0.2}>
          <p className="mt-5 text-lg leading-relaxed text-graphite">
            {t("journey.lead")}
          </p>
        </Reveal>
      </div>

      <Reveal className="mt-14 grid gap-5 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-5">
          <p id="jr-pick" className="mb-4 text-[15px] font-medium">
            {t("journey.pick")}
          </p>
          <div
            role="radiogroup"
            aria-labelledby="jr-pick"
            className="flex flex-col gap-2.5"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                move(e.key === "ArrowDown" ? 1 : -1);
              }
            }}
          >
            {JOURNEYS.map((x) => {
              const on = x.id === sel;
              return (
                <button
                  key={x.id}
                  id={`jr-opt-${x.id}`}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  tabIndex={on ? 0 : -1}
                  onClick={() => setSel(x.id)}
                  className={cx(
                    "flex w-full items-center gap-4 rounded-[22px] bg-paper p-3 pe-5 text-start transition",
                    on
                      ? "ring-2 ring-ink"
                      : "ring-1 ring-line hover:ring-ink/40",
                  )}
                >
                  {isPlatform(x.id) ? (
                    <PlatformLogo
                      platform={x.id}
                      decorative
                      className="h-12 w-12 rounded-[14px] ring-1 ring-line"
                    />
                  ) : x.id === "brand" ? (
                    <BrandGlyph />
                  ) : (
                    <Glyph id={x.id} />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-semibold">
                      {p(x.name)}
                    </span>
                    <span className="mt-0.5 block text-[14px] leading-snug text-graphite">
                      {p(x.blurb)}
                    </span>
                  </span>
                  <span
                    className={cx(
                      "shrink-0 text-[13px]",
                      on ? "text-violet" : "text-graphite",
                    )}
                  >
                    <span className="num">{x.chapters.length}</span>{" "}
                    {t("journey.stages")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col overflow-hidden rounded-[28px] bg-paper ring-1 ring-line lg:col-span-7">
          <div
            ref={panel}
            className="relative h-[230px] border-b border-line sm:h-[280px] lg:h-auto lg:min-h-[300px] lg:flex-1"
          >
            {seen && (
              <JourneyFilm
                key={`${sel}-${locale}`}
                journey={j}
                clock={overview}
                locale={locale}
                preview
                reduce={reduce}
                running={near && !open && !reduce}
                className="absolute inset-0"
              />
            )}
          </div>
          <div className="flex flex-1 flex-col p-6 md:p-8 lg:flex-none">
            <AnimatePresence mode="wait">
              <motion.div
                key={sel}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.35 }}
              >
                <h3 className="display text-[clamp(24px,2.6vw,34px)] font-semibold leading-[1.1]">
                  {p(j.title)}
                </h3>
                <p className="mt-2 text-[15.5px] text-graphite">
                  {p(j.tagline)}
                </p>
                <ol
                  className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-[13.5px] text-ink/80"
                  aria-label={t("journey.chapters")}
                >
                  {j.chapters.map((c, i) => (
                    <li key={i} className="flex items-baseline gap-1.5">
                      <span className="num text-[12px] text-violet">
                        {i + 1}
                      </span>
                      {p(c.title)}
                    </li>
                  ))}
                </ol>
              </motion.div>
            </AnimatePresence>
            <button
              type="button"
              onClick={() => setOpen(sel)}
              className="mt-7 inline-flex h-12 self-start items-center gap-2.5 rounded-full bg-ink ps-2 pe-6 text-[15px] font-medium text-paper transition hover:bg-violet"
            >
              <span
                className="grid h-8 w-8 place-items-center rounded-full bg-paper text-ink"
                aria-hidden="true"
              >
                <Play
                  size={14}
                  strokeWidth={2.4}
                  className="translate-x-px fill-current"
                />
              </span>
              {t("journey.watch")}
            </button>
          </div>
        </div>
      </Reveal>

      {playing && (
        <JourneyCinema
          key={playing.id}
          journey={playing}
          onClose={() => setOpen(null)}
          onOther={() => {
            setOpen(null);
            section.current?.scrollIntoView({
              behavior: reduce ? "auto" : "smooth",
              block: "start",
            });
          }}
        />
      )}
    </section>
  );
}
