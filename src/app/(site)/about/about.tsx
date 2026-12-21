"use client";

import { Art } from "@/components/three";
import { Object3D, type ObjectName } from "@/components/site/object";
import { ButtonLink } from "@/components/ui/button";
import { useT } from "@/lib/use-t";
import type { DictKey } from "@/lib/i18n";

const VALUES: ObjectName[] = ["clear", "craft", "aim", "twin"];

export function About() {
  const { t } = useT();
  return (
    <>
      <section className="wrap grid items-center gap-6 pt-16 pb-20 md:pt-24 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-8">
          <h1 className="display text-[clamp(44px,6.4vw,92px)] font-semibold">{t("about.title")}</h1>
          <p className="mt-8 max-w-2xl text-xl leading-snug font-medium">{t("about.lead")}</p>
        </div>
        <div className="-mx-4 h-[260px] sm:h-[320px] lg:col-span-4 lg:mx-0 lg:h-[400px]">
          <Art kind="mark" className="h-full" />
        </div>
      </section>
      <section className="border-y border-line">
        <div className="wrap grid gap-10 py-20 md:grid-cols-2">
          <p className="text-[18px] leading-[1.7] text-ink/80">{t("about.p1")}</p>
          <p className="text-[18px] leading-[1.7] text-ink/80">{t("about.p2")}</p>
        </div>
      </section>
      <section className="wrap py-24">
        <h2 className="display text-[clamp(30px,3.6vw,48px)] font-semibold">{t("about.values")}</h2>
        <div className="mt-12 grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} data-turn className="flex flex-col-reverse gap-2 bg-paper p-8 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:py-6 lg:pe-4 lg:ps-10">
              <div>
                <h3 className="text-[21px] font-semibold">{t(`about.v${n}` as DictKey)}</h3>
                <p className="mt-3 max-w-sm text-[16px] leading-relaxed text-graphite">{t(`about.v${n}d` as DictKey)}</p>
              </div>
              <Object3D name={VALUES[n - 1]} className="-ms-6 w-[220px] shrink-0 lg:ms-0 lg:w-[260px]" />
            </div>
          ))}
        </div>
        <div className="mt-16 flex flex-wrap gap-3">
          <ButtonLink href="/checkout" size="lg">{t("nav.start")}</ButtonLink>
          <ButtonLink href="/contact" size="lg" variant="outline">{t("home.cta.btn2")}</ButtonLink>
        </div>
      </section>
    </>
  );
}
