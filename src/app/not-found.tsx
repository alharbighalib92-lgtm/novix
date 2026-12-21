"use client";

import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { ButtonLink } from "@/components/ui/button";
import { Sequence } from "@/components/site/object";
import { useT } from "@/lib/use-t";

export default function NotFound() {
  const { t } = useT();
  return (
    <>
      <Header />
      <main id="main" className="wrap grid flex-1 items-center gap-8 py-16 md:py-24 lg:grid-cols-2">
        <div className="mx-auto w-full max-w-[300px] rounded-[36px] bg-ink lg:order-2 lg:max-w-[480px]"><Sequence name="lost" size={[720, 720]} className="h-auto w-full" /></div>
        <div>
        <h1 className="display text-[clamp(44px,6vw,84px)] font-semibold">{t("common.notFound")}</h1>
        <p className="mt-5 max-w-md text-lg text-graphite">{t("common.notFoundD")}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/" size="lg">{t("co.home")}</ButtonLink>
          <ButtonLink href="/services" size="lg" variant="outline">{t("hero.cta2")}</ButtonLink>
        </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
