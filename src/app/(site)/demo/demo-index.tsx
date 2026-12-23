"use client";

import Link from "next/link";
import { ServiceIcon } from "@/components/ui/icon";
import { PlatformLogo } from "@/components/site/platform-logo";
import { ArrowIcon } from "@/components/site/arrow";
import { PageHead } from "@/components/site/page-head";
import { demosFor } from "@/lib/demos";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { Shot } from "./shot";

/** Step one of the live demo: choose a service. */
export function DemoIndex() {
  const { t, p } = useT();
  const services = useStore((s) => s.services)
    .filter((s) => s.active && demosFor(s.slug).length)
    .sort((a, b) => a.sort - b.sort);
  // The platform stores all open the same shop, so they share one line under the services with their own models.
  const own = services.filter((s) => !s.platform);
  const platforms = services.filter((s) => s.platform);
  return (
    <>
      <PageHead title={t("demo.title")} lead={t("demo.lead")} />
      <section className="wrap pb-24">
        <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {own.map((s) => (
            <li key={s.id}>
              <Link href={`/demo/${s.slug}`} className="group block">
                <Shot id={demosFor(s.slug)[0].id} />
                <span className="mt-4 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 text-[20px] font-semibold"><ServiceIcon name={s.icon} size={21} className="text-violet" /> {p(s.name)}</span>
                  <ArrowIcon />
                </span>
                <span className="mt-1.5 block text-[15px] leading-relaxed text-graphite">{demosFor(s.slug).map((d) => p(d.name)).join(t("demo.sep"))}</span>
              </Link>
            </li>
          ))}
        </ul>
        {platforms.length > 0 && (
          <div className="mt-14 flex flex-wrap gap-3">
            {platforms.map((s) => (
              <Link key={s.id} href={`/demo/${s.slug}`} className="flex h-16 items-center gap-3 rounded-2xl bg-mist pe-6 ps-4 text-[16px] font-medium transition-colors hover:bg-lav">
                <PlatformLogo platform={s.platform!} decorative className="h-8 w-8 rounded-lg" /> {p(s.name)}
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
