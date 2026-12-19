"use client";

import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/site/page-head";
import { Art } from "@/components/three";
import { ProjectStage } from "@/components/site/project-stage";
import { ProjectVisual } from "@/components/site/mockups";
import { ArrowIcon } from "@/components/site/arrow";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import type { Project } from "@/lib/types";

export function Work() {
  const { t } = useT();
  const projects = useStore((s) => s.projects);
  return (
    <>
      <PageHead title={t("work.title")} lead={t("work.lead")} art={<Art kind="windows" className="h-full" />} />
      <section className="wrap flex flex-col gap-24 pb-28 md:gap-32">
        {projects.map((pr) => (
          <Reveal key={pr.id}>
            <ProjectCard project={pr} />
          </Reveal>
        ))}
      </section>
    </>
  );
}

export function ProjectMeta({ project }: { project: Project }) {
  return (
    <div className="flex items-center gap-3 text-[14px] text-graphite">
      {project.logo && <Image src={project.logo} alt="" width={36} height={36} className="h-9 w-9 rounded-[10px] ring-1 ring-line" />}
      <span className="font-medium text-ink">{project.client}</span>
      <span className="num">{project.year}</span>
    </div>
  );
}

function ProjectCard({ project: pr }: { project: Project }) {
  const { t, p } = useT();
  const services = useStore((s) => s.services);
  const href = `/work/${pr.slug}`;
  return (
    <article className="group">
      <Link href={href} aria-label={p(pr.title)} className="block overflow-hidden rounded-[var(--radius-card)]">
        {pr.shots ? (
          <ProjectStage project={pr} className="aspect-square sm:aspect-[16/10] lg:aspect-[16/8]" />
        ) : (
          <ProjectVisual project={pr} tall />
        )}
      </Link>
      <div className="mt-8 grid gap-6 md:grid-cols-12">
        <div className="md:col-span-7">
          <ProjectMeta project={pr} />
          <h2 className="display mt-4 text-[clamp(26px,3.2vw,40px)] font-semibold leading-[1.1]">{p(pr.title)}</h2>
          <p className="mt-4 max-w-xl text-[16.5px] leading-relaxed text-graphite">{p(pr.summary)}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href={href} size="lg">
              {t("work.open")}
              <ArrowIcon />
            </ButtonLink>
          </div>
        </div>
        <div className="md:col-span-5">
          {pr.highlights && (
            <ul className="divide-y divide-line border-y border-line">
              {pr.highlights.map((h) => (
                <li key={h.en} className="py-3 text-[15px]">
                  {p(h)}
                </li>
              ))}
            </ul>
          )}
          <h3 className="sr-only">{t("work.services")}</h3>
          <ul className="mt-5 flex flex-wrap gap-2">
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
  );
}
