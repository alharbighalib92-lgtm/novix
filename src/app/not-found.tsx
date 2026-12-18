"use client";

import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { ButtonLink } from "@/components/ui/button";
import { Mark } from "@/components/site/logo";
import { useT } from "@/lib/use-t";

export default function NotFound() {
  const { t } = useT();
  return (
    <>
      <Header />
      <main id="main" className="wrap flex-1 py-28 md:py-40">
        <Mark className="h-16 w-16 text-ink" />
        <h1 className="display mt-10 text-[clamp(44px,6vw,84px)] font-semibold">{t("common.notFound")}</h1>
        <p className="mt-5 max-w-md text-lg text-graphite">{t("common.notFoundD")}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/" size="lg">{t("co.home")}</ButtonLink>
          <ButtonLink href="/services" size="lg" variant="outline">{t("hero.cta2")}</ButtonLink>
        </div>
      </main>
      <Footer />
    </>
  );
}
