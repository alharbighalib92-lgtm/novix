"use client";

import Link from "next/link";
import { PageHead } from "@/components/site/page-head";
import { Art } from "@/components/three";
import { ProjectVisual } from "@/components/site/mockups";
import { Reveal } from "@/components/motion/reveal";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";

export function Work() {
  const { t, p } = useT();
  const projects = useStore((s) => s.projects);
  const services = useStore((s) => s.services);
  return (
    <>
      <PageHead title={t("work.title")} lead={t("work.lead")} art={<Art kind="windows" className="h-full" />} />
      <section className="wrap grid gap-x-6 gap-y-16 pb-28 md:grid-cols-2">
        {projects.map((pr, i) => (
          <Reveal key={pr.id} className={`group ${i % 3 === 0 ? "md:col-span-2" : ""}`}>
          <article>
            <div className="overflow-hidden rounded-[var(--radius-card)]">
              <ProjectVisual project={pr} tall className={i % 3 === 0 ? "md:px-[18%] md:py-[6%]" : ""} />
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-12">
              <div className="md:col-span-7">
                <p className="text-sm text-graphite">
                  {pr.client}, <span className="num">{pr.year}</span>
                </p>
                <h2 className="mt-2 text-[24px] font-semibold leading-tight">{p(pr.title)}</h2>
                <p className="mt-3 max-w-lg text-[16px] leading-relaxed text-graphite">{p(pr.summary)}</p>
              </div>
              <div className="md:col-span-5">
                <h3 className="sr-only">{t("work.services")}</h3>
                <ul className="flex flex-wrap gap-2 md:justify-end">
                  {pr.serviceSlugs.map((slug) => {
                    const s = services.find((x) => x.slug === slug);
                    return s ? (
                      <li key={slug}>
                        <Link href={`/services/${slug}`} className="inline-block rounded-full border border-line px-3.5 py-1.5 text-[13px] text-graphite hover:border-ink hover:text-ink">
                          {p(s.name)}
                        </Link>
                      </li>
                    ) : null;
                  })}
                </ul>
              </div>
            </div>
          </article>
          </Reveal>
        ))}
      </section>
    </>
  );
}
