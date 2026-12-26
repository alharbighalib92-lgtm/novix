"use client";

import Link from "next/link";
import { Hero } from "@/components/site/hero";
import { Banners } from "@/components/site/banners";
import { ServiceCard } from "@/components/site/service-card";
import { ProjectStage } from "@/components/site/project-stage";
import { ProjectVisual } from "@/components/site/mockups";
import { RevealWords, Reveal } from "@/components/motion/reveal";
import { CountUp } from "@/components/motion/count-up";
import { Marquee } from "@/components/motion/marquee";
import { HowItWorks } from "@/components/site/how-it-works";
import { Journeys } from "@/components/site/journeys";
import { ShortsStage } from "@/components/site/shorts-stage";
import { Art } from "@/components/three";
import { StoreShowcase } from "@/components/site/store-showcase";
import { ButtonLink } from "@/components/ui/button";
import { ArrowIcon } from "@/components/site/arrow";
import { useStore } from "@/lib/store";
import { servicesInWords } from "@/lib/words";
import { useT } from "@/lib/use-t";
import type { DictKey } from "@/lib/i18n";
import type { Service, ServiceCategory } from "@/lib/types";

const CATS: ServiceCategory[] = ["build", "commerce", "intelligence", "brand"];
/** Motion Graphics is shown third, right after E-commerce Development, so on this page it sits in the first group. */
const groupOf = (s: Service): ServiceCategory => (s.slug === "motion-graphics" ? "build" : s.category);

export function Home() {
  const { t, p, locale } = useT();
  const services = useStore((s) => s.services);
  const projects = useStore((s) => s.projects);
  const active = services.filter((s) => s.active).sort((a, b) => a.sort - b.sort);
  const minDays = Math.min(...active.flatMap((s) => s.packages.filter((k) => k.deliveryDays < 30).map((k) => k.deliveryDays)));

  return (
    <>
      <Hero />

      <Banners />

      {/* Facts strip */}
      <section className="border-y border-line">
        <dl className="wrap grid grid-cols-2 md:grid-cols-4">
          {[
            [String(active.length), "home.stats.services"],
            [String(minDays), "home.stats.days"],
            ["2", "home.stats.lang"],
            ["24/7", "home.stats.track"],
          ].map(([n, k], i) => (
            <div key={k} className={`py-8 md:py-10 ${i % 2 ? "ps-6 md:ps-8" : ""} ${i > 0 ? "md:border-s md:border-line md:ps-8" : ""} ${i > 1 ? "border-t border-line md:border-t-0" : ""}`}>
              <dt className="sr-only">{t(k as DictKey)}</dt>
              <dd>
                <CountUp value={n} className="display num block text-[clamp(34px,4vw,52px)] font-medium" />
                <span className="mt-2 block text-[14.5px] text-graphite">{t(k as DictKey)}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <ShortsStage />

      {/* Services */}
      <section className="wrap py-24 md:py-32" aria-labelledby="svc-h">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <RevealWords id="svc-h" text={t("home.services.title").replace("{n}", servicesInWords(active.length, locale))} className="display text-[clamp(36px,5vw,64px)] font-semibold" />
            <Reveal delay={0.2}><p className="mt-5 text-lg leading-relaxed text-graphite">{t("home.services.lead")}</p></Reveal>
          </div>
          <Link href="/services" className="inline-flex items-center gap-2 text-[15px] font-medium hover:text-violet">
            {t("home.services.all")} <ArrowIcon />
          </Link>
        </div>

        <div className="mt-16 flex flex-col gap-14">
          {CATS.map((c) => {
            const list = active.filter((s) => groupOf(s) === c);
            if (!list.length) return null;
            return (
              <Reveal key={c} className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-3 lg:pt-2">
                  <h3 className="text-[22px] font-semibold">{t(`cat.${c}` as DictKey)}</h3>
                  <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-graphite">{t(`cat.${c}.d` as DictKey)}</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:col-span-9">
                  {list.map((s) => (
                    <ServiceCard key={s.id} service={s} large />
                  ))}
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="wrap pb-24 md:pb-32" aria-labelledby="prod-h">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <RevealWords id="prod-h" text={t("prod.title")} className="display text-[clamp(36px,5vw,64px)] font-semibold" />
            <Reveal><p className="mt-4 text-lg text-graphite">{t("prod.lead")}</p></Reveal>
          </div>
          <ArrowLinkToCommerce label={t("cat.commerce")} />
        </div>
        <Reveal><StoreShowcase /></Reveal>
        <p className="mt-4 text-[12.5px] text-graphite">{t("prod.tm")}</p>
      </section>

      <Journeys />

      <HowItWorks />

      {/* Capabilities strip */}
      <section aria-label={t("nav.services")} className="border-y border-line py-7">
        <Marquee items={active.map((x) => p(x.name))} className="display text-[clamp(26px,3.4vw,44px)] font-medium text-ink" />
      </section>

      {/* Work */}
      <section className="wrap py-24 md:py-32" aria-labelledby="work-h">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <RevealWords id="work-h" text={t("home.work.title")} className="display text-[clamp(36px,5vw,64px)] font-semibold" />
          <Link href="/work" className="inline-flex items-center gap-2 text-[15px] font-medium hover:text-violet">
            {t("home.work.all")} <ArrowIcon />
          </Link>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-12">
          {projects.slice(0, 3).map((pr, i) => (
            <Link
              key={pr.id}
              href={`/work/${pr.slug}`}
              className={`group flex flex-col ${projects.length === 1 ? "md:col-span-12" : i === 0 ? "md:col-span-7 md:row-span-2" : "md:col-span-5"}`}
            >
              <div className="flex flex-1 overflow-hidden rounded-[var(--radius-card)]">
                {pr.shots ? (
                  <ProjectStage project={pr} compact={projects.length > 1} className={`w-full ${projects.length === 1 ? "aspect-square sm:aspect-[16/8]" : "aspect-square sm:aspect-[4/3]"}`} />
                ) : (
                  <ProjectVisual project={pr} tall={i === 0} className="w-full" />
                )}
              </div>
              <div className="mt-4 flex items-baseline justify-between gap-4">
                <h3 className="text-[19px] font-semibold">{p(pr.title)}</h3>
                <span className="shrink-0 text-sm text-graphite">{pr.client}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="wrap pb-24 md:pb-32">
        <div className="relative overflow-hidden rounded-[36px] bg-violet px-8 py-16 text-paper md:px-16 md:py-24">
          <div className="pointer-events-none absolute -end-10 top-1/2 hidden h-[460px] w-[460px] -translate-y-1/2 md:block lg:end-6">
            <Art kind="mark-on-violet" className="h-full w-full" />
          </div>
          <RevealWords text={t("home.cta.title")} className="display relative max-w-3xl text-[clamp(36px,5.4vw,72px)] font-semibold" />
          <p className="relative mt-6 max-w-xl text-lg leading-relaxed text-paper/80">{t("home.cta.lead")}</p>
          <div className="relative mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/checkout" size="lg" variant="inverse">
              {t("home.cta.btn")} <ArrowIcon />
            </ButtonLink>
            <ButtonLink href="/contact" size="lg" className="border border-paper/30 bg-transparent text-paper hover:bg-paper/10">
              {t("home.cta.btn2")}
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}

function ArrowLinkToCommerce({ label }: { label: string }) {
  return (
    <Link href="/services?cat=commerce" className="group inline-flex items-center gap-2 text-[15px] font-medium hover:text-violet">
      {label}
      <span className="transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1"><ArrowIcon size={18} /></span>
    </Link>
  );
}
