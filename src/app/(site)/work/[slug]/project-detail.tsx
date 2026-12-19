"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Maximize2 } from "lucide-react";
import { ProjectStage, useNarrow } from "@/components/site/project-stage";
import { PreviewFrame, DeviceSwitch, type Device } from "@/components/site/preview-frame";
import { ButtonLink } from "@/components/ui/button";
import { ArrowIcon } from "@/components/site/arrow";
import { ProjectMeta } from "../work";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";

export function ProjectDetail({ slug }: { slug: string }) {
  const { t, p, locale } = useT();
  const project = useStore((s) => s.projects.find((x) => x.slug === slug));
  const services = useStore((s) => s.services);
  const narrow = useNarrow();
  const [chosen, setChosen] = useState<Device | null>(null);
  const [reload, setReload] = useState(0);
  if (!project) return null;
  const device: Device = chosen ?? (narrow ? "mobile" : "desktop");
  const Back = locale === "ar" ? ArrowRight : ArrowLeft;

  return (
    <>
      <section className="wrap pt-10 md:pt-14">
        <Link href="/work" className="inline-flex items-center gap-2 text-[14px] text-graphite hover:text-ink">
          <Back size={16} /> {t("work.back")}
        </Link>
        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ProjectMeta project={project} />
            <h1 className="display mt-5 text-[clamp(36px,5.2vw,72px)] font-semibold leading-[1.02]">{p(project.title)}</h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-graphite">{p(project.summary)}</p>
          </div>
          <div className="lg:col-span-5 lg:pt-14">
            {project.highlights && (
              <ul className="divide-y divide-line border-y border-line">
                {project.highlights.map((h) => (
                  <li key={h.en} className="py-3 text-[15px]">
                    {p(h)}
                  </li>
                ))}
              </ul>
            )}
            <ul className="mt-5 flex flex-wrap gap-2">
              {project.serviceSlugs.map((s) => {
                const svc = services.find((x) => x.slug === s);
                return svc ? (
                  <li key={s}>
                    <Link href={`/services/${s}`} className="inline-block rounded-full border border-line px-3.5 py-1.5 text-[13px] text-graphite hover:border-ink hover:text-ink">
                      {p(svc.name)}
                    </Link>
                  </li>
                ) : null;
              })}
            </ul>
          </div>
        </div>
      </section>

      {project.shots && (
        <section className="wrap mt-12">
          <ProjectStage project={project} className="aspect-[4/5] rounded-[var(--radius-card)] sm:aspect-[16/10] lg:aspect-[16/7.5]" />
        </section>
      )}

      {project.live && (
        <section className="wrap mt-20 md:mt-28" aria-labelledby="preview-h">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 id="preview-h" className="display text-[clamp(28px,3.4vw,44px)] font-semibold">
                {t("work.preview")}
              </h2>
              <p className="mt-3 max-w-xl text-[16px] text-graphite">{t(project.frameable ? "work.hint" : "work.hintShot")}</p>
            </div>
            <div className="flex items-center gap-2">
              <DeviceSwitch device={device} onChange={setChosen} onReload={() => setReload((n) => n + 1)} />
              <Link
                href={`/preview/${project.slug}`}
                aria-label={t("work.full")}
                className="grid h-10 w-10 place-items-center rounded-full text-graphite ring-1 ring-line transition-colors hover:text-ink"
              >
                <Maximize2 size={16} />
              </Link>
            </div>
          </div>
          <div className="mt-8">
            <PreviewFrame project={project} device={device} reloadKey={reload} height={device === "mobile" ? 880 : narrow ? 320 : 760} />
          </div>
        </section>
      )}

      <section className="wrap py-24 md:py-32">
        <div className="flex flex-col items-start gap-6 rounded-[var(--radius-card)] bg-lav px-7 py-12 md:flex-row md:items-center md:justify-between md:px-12">
          <h2 className="display max-w-xl text-[clamp(24px,2.8vw,36px)] font-semibold leading-tight">{t("work.like")}</h2>
          <ButtonLink href="/checkout" size="lg">
            {t("nav.start")}
            <ArrowIcon />
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
