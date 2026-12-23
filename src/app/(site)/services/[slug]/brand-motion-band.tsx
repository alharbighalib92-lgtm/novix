"use client";

import dynamic from "next/dynamic";
import { Check, Play } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { ProductBadge } from "@/components/site/product-badge";
import { MOTION_BADGE } from "@/lib/brand";
import { useT } from "@/lib/use-t";

const Motion = dynamic(() => import("@/components/three/brand-motion"), { ssr: false, loading: () => null });
const LOOK = { mark: 3, a: "#6b2cf5", b: "#c9b5ff", c: "#f1ecff", ink: "#ffffff" };

/** The clip that comes with ULTIMATE, playing live on a made-up brand. */
export function BrandMotionBand({ slug }: { slug: string }) {
  const { t, locale } = useT();
  return (
    <section className="wrap pb-24" aria-labelledby="bm-h">
      <div className="grid overflow-hidden rounded-[36px] bg-ink text-paper lg:grid-cols-[1.55fr_1fr]">
        <Motion look={{ ...LOOK, name: locale === "ar" ? "مدار" : "Madar", line: locale === "ar" ? "علامة تتحرك" : "A brand in motion" }} className="aspect-square sm:aspect-[16/10] lg:aspect-auto lg:min-h-[520px]" />
        <div className="flex flex-col justify-center p-7 md:p-11">
          <ProductBadge badge={{ ...MOTION_BADGE, look: "light" }} className="self-start !shadow-none" />
          <h2 id="bm-h" className="display mt-6 text-[clamp(28px,3vw,42px)] font-semibold">{t("motion.title")}</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-paper/80">{t("motion.lead")}</p>
          <ul className="mt-6 flex flex-col gap-3">
            {(["motion.f1", "motion.f2", "motion.f3"] as const).map((k) => (
              <li key={k} className="flex gap-3 text-[16px] leading-snug"><Check size={19} strokeWidth={2.2} className="mt-px shrink-0 text-lav" /> {t(k)}</li>
            ))}
          </ul>
          <ButtonLink href={`/demo/${slug}?m=brand-motion`} variant="accent" size="lg" className="mt-8 self-start"><Play size={16} fill="currentColor" /> {t("motion.try")}</ButtonLink>
        </div>
      </div>
    </section>
  );
}
