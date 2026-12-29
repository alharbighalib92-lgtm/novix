"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Tag } from "lucide-react";
import { PageHead } from "@/components/site/page-head";
import { Art } from "@/components/three";
import { PackageCard } from "@/components/site/package-card";
import { PackageSteps } from "@/components/site/package-steps";
import { useStore } from "@/lib/store";
import { useHydrated, useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import { couponError } from "@/lib/pricing";
import type { DictKey } from "@/lib/i18n";

export function Pricing() {
  const { t, p } = useT();
  const all = useStore((s) => s.services);
  const loaded = useHydrated();
  const coupons = useStore((s) => s.coupons);
  const services = all.filter((s) => s.active).sort((a, b) => a.sort - b.sort);
  const [sel, setSel] = useState(services[0]?.id);
  const svc = services.find((s) => s.id === sel) ?? services[0];
  const offer = coupons.find((c) => c.featured && !couponError(c, Number.MAX_SAFE_INTEGER));
  const [open, setOpen] = useState<number | null>(0);

  return (
    <>
      <PageHead title={t("pricing.title")} lead={t("pricing.lead")} art={<Art kind="tiers" className="h-full" />}>
        {offer && (
          <div className="mt-10 inline-flex flex-wrap items-center gap-3 rounded-2xl border border-lav-2 bg-lav px-5 py-3 text-[15px]">
            <Tag size={17} className="text-violet" />
            <span className="text-ink/70">{t("pricing.offer")}:</span>
            <span className="font-medium">{p(offer.label)}</span>
            <span className="text-ink/70">
              {t("pricing.code")} <code className="rounded-md bg-paper px-2 py-0.5 font-semibold text-violet">{offer.code}</code>
            </span>
          </div>
        )}
      </PageHead>

      <section className="wrap pb-20">
        <div className="-mx-5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
          <div className="flex w-max gap-2" role="tablist" aria-label={t("nav.services")}>
            {services.map((s) => (
              <button
                key={s.id}
                role="tab"
                aria-selected={s.id === svc?.id}
                onClick={() => setSel(s.id)}
                className={cx(
                  "h-11 rounded-full border px-5 text-sm whitespace-nowrap transition-colors",
                  s.id === svc?.id ? "border-ink bg-ink text-paper" : "border-line text-graphite hover:border-ink hover:text-ink",
                )}
              >
                {p(s.name)}
              </button>
            ))}
          </div>
        </div>
        {svc && (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={svc.id}
              role="tabpanel"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
              className="mt-10"
            >
              <p className="max-w-2xl text-lg text-graphite">{p(svc.tagline)}</p>
              <div className={cx("mt-8 grid gap-4", svc.packages.length < 3 ? "lg:grid-cols-2" : "lg:grid-cols-3")}>
                {svc.packages.map((k) => (
                  <PackageCard key={k.id} service={svc} pkg={k} as="h2" />
                ))}
                <PackageSteps service={svc} />
              </div>
            </motion.div>
          </AnimatePresence>
        )}
        {/* Keeps the room of the packages while they load, so nothing below jumps. */}
        {!svc && !loaded && <div className="mt-10 min-h-svh" />}
        <p className="mt-5 text-sm text-graphite">{t("pricing.vat")}</p>
      </section>

      <section className="wrap grid gap-10 pb-28 lg:grid-cols-12">
        <h2 className="display text-[clamp(30px,3.6vw,48px)] font-semibold lg:col-span-4">{t("pricing.faq")}</h2>
        <div className="lg:col-span-8 border-t border-line">
          {[1, 2, 3, 4].map((n, i) => (
            <div key={n} className="border-b border-line">
              <h3>
                <button
                  className="flex w-full items-center justify-between gap-6 py-6 text-start text-[18px] font-medium"
                  aria-expanded={open === i}
                  onClick={() => setOpen(open === i ? null : i)}
                >
                  {t(`pricing.q${n}` as DictKey)}
                  <Plus size={20} className={cx("shrink-0 transition-transform duration-300", open === i && "rotate-45")} />
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="max-w-2xl pb-6 text-[16px] leading-relaxed text-graphite">{t(`pricing.a${n}` as DictKey)}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
