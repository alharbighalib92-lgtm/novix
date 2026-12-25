"use client";

import dynamic from "next/dynamic";
import { Check, Gift, Play } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { useT } from "@/lib/use-t";

const Motion = dynamic(() => import("@/components/three/brand-motion"), { ssr: false, loading: () => null });
const LOOK = { mark: 4, name: "NOVIX", a: "#121017", b: "#6b2cf5", c: "#f1ecff", ink: "#ffffff" };

/** The free clip offer and its conditions, beside an example playing live on our own identity. */
export function BrandMotionBand({ slug }: { slug: string }) {
  const { t, locale } = useT();
  return (
    <section className="wrap pb-24" aria-labelledby="bm-h">
      <div className="grid overflow-hidden rounded-[36px] bg-ink text-paper lg:grid-cols-[1.55fr_1fr]">
        <Motion look={{ ...LOOK, line: locale === "ar" ? "نصمّم. نطوّر. نؤتمت." : "Design. Develop. Automate." }} className="aspect-square sm:aspect-[16/10] lg:aspect-auto lg:min-h-[520px]" />
        <div className="flex flex-col justify-center p-7 md:p-11">
          <p className="inline-flex items-center gap-2 self-start rounded-full bg-paper px-4 py-2 text-[14.5px] font-semibold text-violet"><Gift size={16} /> {t("motion.offer")}</p>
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
