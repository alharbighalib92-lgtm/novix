"use client";

import Link from "next/link";
import { Suspense, useLayoutEffect, useState } from "react";
import { Play } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { PageHead } from "@/components/site/page-head";
import { Art } from "@/components/three";
import { ServiceCard } from "@/components/site/service-card";
import { useStore } from "@/lib/store";
import { useHydrated, useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import type { DictKey } from "@/lib/i18n";
import type { ServiceCategory } from "@/lib/types";
import { ButtonLink } from "@/components/ui/button";

const FILTERS: ("all" | ServiceCategory)[] = ["all", "build", "commerce", "intelligence", "brand"];

/** Opens the group named in the address. On its own, so that the list itself is part of the page that arrives. */
function FromAddress({ show }: { show: (c: ServiceCategory) => void }) {
  const q = useSearchParams().get("cat");
  useLayoutEffect(() => {
    if (FILTERS.includes(q as ServiceCategory)) show(q as ServiceCategory);
  }, [q, show]);
  return null;
}

export function ServicesIndex() {
  const { t } = useT();
  const all = useStore((s) => s.services);
  // Until the services arrive, their room is kept so that nothing below jumps.
  const loaded = useHydrated();
  const [f, setF] = useState<(typeof FILTERS)[number]>("all");
  const list = all
    .filter((s) => s.active && (f === "all" || s.category === f))
    .sort((a, b) => a.sort - b.sort);

  return (
    <>
      <Suspense><FromAddress show={setF} /></Suspense>
      <PageHead title={t("services.title")} lead={t("services.lead")} art={<Art kind="shapes" className="h-full" />}>
        <div className="mt-10 flex flex-wrap gap-2" role="group" aria-label="Filter services">
          {FILTERS.map((k) => (
            <button
              key={k}
              onClick={() => setF(k)}
              aria-pressed={f === k}
              className={cx(
                "h-10 rounded-full border px-5 text-sm transition-colors",
                f === k ? "border-ink bg-ink text-paper" : "border-line text-graphite hover:border-ink hover:text-ink",
              )}
            >
              {k === "all" ? t("services.filter.all") : t(`cat.${k}` as DictKey)}
            </button>
          ))}
        </div>
      </PageHead>
      <section className="wrap pb-24">
        <motion.div layout className={cx("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", !loaded && !all.length && "min-h-svh")}>
          <AnimatePresence mode="popLayout" initial={false}>
            {list.map((s) => (
              <motion.div
                key={s.id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3 }}
              >
                <ServiceCard service={s} large as="h2" />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        <Link href="/demo" className="group mt-4 flex items-center justify-between gap-6 rounded-[var(--radius-card)] bg-violet p-8 text-paper transition-colors hover:bg-violet-deep md:p-10">
          <span>
            <span className="block text-[24px] font-semibold">{t("demo.title")}</span>
            <span className="mt-2 block text-paper/90">{t("demo.lead")}</span>
          </span>
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-paper text-violet transition-transform group-hover:scale-105"><Play size={20} fill="currentColor" /></span>
        </Link>

        <div className="mt-16 flex flex-col items-start gap-6 rounded-[var(--radius-card)] bg-mist p-8 md:flex-row md:items-center md:justify-between md:p-10">
          <div>
            <h2 className="text-[24px] font-semibold">{t("services.custom")}</h2>
            <p className="mt-2 text-graphite">{t("services.customD")}</p>
          </div>
          <ButtonLink href="/contact" variant="outline">{t("services.customBtn")}</ButtonLink>
        </div>
      </section>
    </>
  );
}
