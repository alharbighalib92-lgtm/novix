"use client";

import Link from "next/link";
import { Check, Play, ShoppingBag } from "lucide-react";
import { PackageCard } from "@/components/site/package-card";
import { PackageSteps } from "@/components/site/package-steps";
import { Sequence, productFor } from "@/components/site/object";
import { StoreArt } from "@/components/site/store-art";
import { ServiceCard } from "@/components/site/service-card";
import { ServiceIcon } from "@/components/ui/icon";
import Image from "next/image";
import { PlatformLogo, PRODUCT_ART } from "@/components/site/platform-logo";
import { ButtonLink } from "@/components/ui/button";
import { ArrowIcon } from "@/components/site/arrow";
import { AiCost, AiFeatures } from "./ai-extras";
import { BrandMotionBand } from "./brand-motion-band";
import { DesignServices, DesignWhy } from "./design-extras";
import { MotionCompare, MotionMaking } from "./motion-extras";
import { WebsiteExtras } from "./website-extras";
import { demosFor } from "@/lib/demos";
import { seedServices } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { useHydrated, useT } from "@/lib/use-t";
import { cx, timesOrdered } from "@/lib/format";
import { BRAND_SERVICES } from "@/lib/brand";
import { FIX_SERVICES } from "@/lib/fixing";
import { LANDING_SERVICES } from "@/lib/landing";
import { UX_SERVICES } from "@/lib/uiux";
import type { DictKey } from "@/lib/i18n";

/** What the service is, in the place it will have, until today's packages arrive. Search engines read this first too. */
function Opening({ slug }: { slug: string }) {
  const { t, p } = useT();
  const s = seedServices.find((x) => x.slug === slug);
  return (
    <section className="wrap min-h-svh pt-10 pb-16 md:pt-14 md:pb-24">
      <Link href="/services" className="inline-flex items-center gap-2 text-sm text-graphite hover:text-ink">
        <span className="rotate-180 inline-flex"><ArrowIcon size={16} /></span>
        {t("services.back")}
      </Link>
      {s && (
        <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 text-sm text-violet">
              {s.platform ? <PlatformLogo platform={s.platform} decorative className="h-6 w-6 rounded-md ring-1 ring-line" /> : <ServiceIcon name={s.icon} size={18} />}
              {t(`cat.${s.category}` as DictKey)}
            </span>
            <h1 className="display mt-5 text-[clamp(40px,5.6vw,80px)] font-semibold">{p(s.name)}</h1>
            <p className="mt-6 max-w-xl text-xl leading-snug font-medium">{p(s.tagline)}</p>
            <p className="mt-5 max-w-xl whitespace-pre-line text-[17px] leading-relaxed text-graphite">{p(s.description)}</p>
          </div>
        </div>
      )}
    </section>
  );
}

export function ServiceDetail({ slug }: { slug: string }) {
  const { t, p, locale } = useT();
  const services = useStore((s) => s.services);
  const svc = services.find((s) => s.slug === slug && s.active);
  const loaded = useHydrated();

  if (!svc && !loaded) return <Opening slug={slug} />;
  if (!svc) {
    return (
      <section className="wrap py-32">
        <h1 className="display text-[44px] font-semibold">{t("services.notFound")}</h1>
        <p className="mt-4 text-graphite">{t("services.notFoundD")}</p>
        <ButtonLink href="/services" className="mt-8">{t("services.back")}</ButtonLink>
      </section>
    );
  }

  const related = services.filter((s) => s.active && s.id !== svc.id && s.category === svc.category).slice(0, 2);
  const fill = related.length < 2 ? services.filter((s) => s.active && s.id !== svc.id && !related.includes(s)).slice(0, 2 - related.length) : [];

  return (
    <>
      <section className="wrap pt-10 pb-16 md:pt-14 md:pb-24">
        <Link href="/services" className="inline-flex items-center gap-2 text-sm text-graphite hover:text-ink">
          <span className="rotate-180 inline-flex"><ArrowIcon size={16} /></span>
          {t("services.back")}
        </Link>
        <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 text-sm text-violet">
              {svc.platform ? <PlatformLogo platform={svc.platform} decorative className="h-6 w-6 rounded-md ring-1 ring-line" /> : <ServiceIcon name={svc.icon} size={18} />}
              {t(`cat.${svc.category}` as DictKey)}
            </span>
            <h1 className="display mt-5 text-[clamp(40px,5.6vw,80px)] font-semibold">{p(svc.name)}</h1>
            <p className="mt-6 max-w-xl text-xl leading-snug font-medium">{p(svc.tagline)}</p>
            {!!svc.sold && (
              <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-lav px-4 py-1.5 text-[14.5px] font-medium text-violet-deep">
                <ShoppingBag size={16} className="text-violet" /> {timesOrdered(svc.sold, locale)}
              </p>
            )}
            <p className="mt-5 max-w-xl whitespace-pre-line text-[17px] leading-relaxed text-graphite">{p(svc.description)}</p>
            {demosFor(svc.slug).length > 0 && (
              <ButtonLink href={`/demo/${svc.slug}`} variant="accent" size="lg" className="mt-8"><Play size={17} fill="currentColor" /> {t("demo.open")}</ButtonLink>
            )}
          </div>
          {/* the service itself, to pick up and turn */}
          <div data-turn className="group relative isolate flex min-h-[280px] items-center justify-center overflow-hidden rounded-[36px] bg-mist lg:col-span-5">
            {svc.platform ? <StoreArt platform={svc.platform} large /> : <Sequence key={svc.id} name={productFor(svc)} frames={16} size={[960, 768]} mode="follow" span={[0.1, 0.9]} className="h-full w-full object-cover" />}
          </div>
          <div className="lg:col-span-12">
            <div className="rounded-[var(--radius-card)] bg-lav p-8">
              <h2 className="text-sm text-ink/60">{t("services.included")}</h2>
              <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {svc.highlights[locale].map((h) => (
                  <li key={h} className="flex items-start gap-3 text-[16px] font-medium">
                    <Check size={20} className="mt-px shrink-0 text-violet" strokeWidth={2} />
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        {svc.platform && (
          <div className="relative mt-12 aspect-[16/9] overflow-hidden rounded-[var(--radius-card)] bg-ink md:aspect-[21/9]">
            <Image src={PRODUCT_ART[svc.platform]} alt="" fill sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover object-[50%_32%]" />
          </div>
        )}
      </section>

      {svc.slug === "ai-solutions" && <AiFeatures service={svc} />}
      {svc.slug === "ui-ux-design" && <DesignServices slug={svc.slug} title="ux.services" rows={UX_SERVICES} />}
      {svc.slug === "brand-identity" && <DesignServices slug={svc.slug} title="brand.services" rows={BRAND_SERVICES} />}
      {svc.slug === "landing-pages" && <DesignServices slug={svc.slug} title="brand.services" rows={LANDING_SERVICES} />}
      {svc.slug === "website-fixing" && <DesignServices slug={svc.slug} title="brand.services" rows={FIX_SERVICES} />}

      {svc.slug === "motion-graphics" && <MotionMaking />}

      <section className="wrap pb-24" aria-labelledby="pk-h">
        <h2 id="pk-h" className="display text-[clamp(30px,3.6vw,48px)] font-semibold">{t(svc.packages.length === 1 && !svc.openPrice ? "services.package" : "services.packages")}</h2>
        <div className={cx("mt-10 grid gap-4", svc.packages.length < 3 ? "lg:grid-cols-2" : "lg:grid-cols-3")}>
          {svc.packages.map((k) => (
            <PackageCard key={k.id} service={svc} pkg={k} />
          ))}
          <PackageSteps service={svc} />
        </div>
        <p className="mt-5 text-sm text-graphite">{t("pricing.vat")}</p>
      </section>

      {svc.slug === "website-development" && <WebsiteExtras service={svc} />}
      {svc.slug === "ai-solutions" && <AiCost service={svc} />}
      {svc.slug === "ui-ux-design" && <DesignWhy why="ux.whyD" notes={["ux.noteD"]} />}
      {svc.slug === "landing-pages" && <DesignWhy why="landing.whyD" notes={["landing.n1", "landing.n2", "landing.n3"]} />}
      {svc.slug === "website-fixing" && <DesignWhy why="fix.whyD" notes={["fix.n1", "fix.n2", "fix.n3", "fix.n4"]} />}
      {svc.slug === "motion-graphics" && (
        <>
          <MotionCompare service={svc} />
          <DesignWhy why="mg.whyD" notes={["mg.n1", "mg.n2", "mg.n3"]} />
        </>
      )}
      {svc.slug === "brand-identity" && (
        <>
          <BrandMotionBand slug={svc.slug} />
          <DesignWhy why="brand.whyD" notes={["brand.n1", "brand.n2", "brand.n3"]} />
        </>
      )}

      <section className="wrap pb-28" aria-labelledby="rel-h">
        <h2 id="rel-h" className="text-[22px] font-semibold">{t("services.related")}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[...related, ...fill].map((s) => (
            <ServiceCard key={s.id} service={s} />
          ))}
        </div>
      </section>
    </>
  );
}
