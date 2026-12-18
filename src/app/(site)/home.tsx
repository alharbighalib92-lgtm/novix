"use client";

import Link from "next/link";
import { Hero } from "@/components/site/hero";
import { ServiceCard } from "@/components/site/service-card";
import { ProjectArt } from "@/components/site/project-art";
import { ButtonLink } from "@/components/ui/button";
import { ArrowIcon } from "@/components/site/arrow";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import type { DictKey } from "@/lib/i18n";
import type { ServiceCategory } from "@/lib/types";

const CATS: ServiceCategory[] = ["build", "intelligence", "brand"];

export function Home() {
  const { t, p } = useT();
  const services = useStore((s) => s.services);
  const projects = useStore((s) => s.projects);
  const active = services.filter((s) => s.active).sort((a, b) => a.sort - b.sort);
  const minDays = Math.min(...active.flatMap((s) => s.packages.filter((k) => k.deliveryDays < 30).map((k) => k.deliveryDays)));

  return (
    <>
      <Hero />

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
                <span className="display num block text-[clamp(34px,4vw,52px)] font-medium">{n}</span>
                <span className="mt-2 block text-[14.5px] text-graphite">{t(k as DictKey)}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Services */}
      <section className="wrap py-24 md:py-32" aria-labelledby="svc-h">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h2 id="svc-h" className="display text-[clamp(36px,5vw,64px)] font-semibold">{t("home.services.title")}</h2>
            <p className="mt-5 text-lg leading-relaxed text-graphite">{t("home.services.lead")}</p>
          </div>
          <Link href="/services" className="inline-flex items-center gap-2 text-[15px] font-medium hover:text-violet">
            {t("home.services.all")} <ArrowIcon />
          </Link>
        </div>

        <div className="mt-16 flex flex-col gap-14">
          {CATS.map((c) => {
            const list = active.filter((s) => s.category === c);
            if (!list.length) return null;
            return (
              <div key={c} className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-3 lg:pt-2">
                  <h3 className="text-[22px] font-semibold">{t(`cat.${c}` as DictKey)}</h3>
                  <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-graphite">{t(`cat.${c}.d` as DictKey)}</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:col-span-9">
                  {list.map((s) => (
                    <ServiceCard key={s.id} service={s} large />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-lav" aria-labelledby="how-h">
        <div className="wrap py-24 md:py-32">
          <div className="max-w-2xl">
            <h2 id="how-h" className="display text-[clamp(36px,5vw,64px)] font-semibold">{t("home.how.title")}</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink/70">{t("home.how.lead")}</p>
          </div>
          <ol className="mt-16 grid gap-px overflow-hidden rounded-[var(--radius-card)] bg-lav-2 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <li key={n} className="flex flex-col bg-lav p-8 lg:min-h-[280px]">
                <span className="display num text-[44px] font-medium text-violet">{n}</span>
                <h3 className="mt-auto pt-12 text-[20px] font-semibold">{t(`home.how.${n}` as DictKey)}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-ink/70">{t(`home.how.${n}d` as DictKey)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Work */}
      <section className="wrap py-24 md:py-32" aria-labelledby="work-h">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 id="work-h" className="display text-[clamp(36px,5vw,64px)] font-semibold">{t("home.work.title")}</h2>
          <Link href="/work" className="inline-flex items-center gap-2 text-[15px] font-medium hover:text-violet">
            {t("home.work.all")} <ArrowIcon />
          </Link>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-12">
          {projects.slice(0, 3).map((pr, i) => (
            <Link
              key={pr.id}
              href="/work"
              className={`group block ${i === 0 ? "md:col-span-7 md:row-span-2" : "md:col-span-5"}`}
            >
              <div className="overflow-hidden rounded-[var(--radius-card)] border border-line">
                <ProjectArt
                  project={pr}
                  className={`w-full transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.03] ${i === 0 ? "aspect-[4/3] md:aspect-auto md:h-[560px]" : "aspect-[16/9] md:h-[232px]"}`}
                />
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
          <svg className="pointer-events-none absolute -end-20 -top-20 h-[420px] w-[420px] opacity-15" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 3 L21 21 M21 3 L3 21" stroke="#fff" strokeWidth="2.2" />
          </svg>
          <h2 className="display relative max-w-3xl text-[clamp(36px,5.4vw,72px)] font-semibold">{t("home.cta.title")}</h2>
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
