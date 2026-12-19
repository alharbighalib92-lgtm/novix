"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PreviewFrame, DeviceSwitch, type Device } from "@/components/site/preview-frame";
import { useNarrow } from "@/components/site/project-stage";
import { Logo } from "@/components/site/logo";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";

/** The live site on its own page, under NOVIX's address, with a slim bar to get back. */
export function FullPreview({ slug }: { slug: string }) {
  const { t, locale } = useT();
  const project = useStore((s) => s.projects.find((x) => x.slug === slug));
  const narrow = useNarrow();
  const [device, setDevice] = useState<Device>("desktop");
  const [reload, setReload] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(0);
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setH(e.contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  if (!project) return null;
  const Back = locale === "ar" ? ArrowRight : ArrowLeft;

  return (
    <div className="fixed inset-0 flex flex-col bg-mist">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-paper px-3 sm:px-5">
        <Link href={`/work/${project.slug}`} aria-label={t("work.back")} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5">
          <Back size={18} />
        </Link>
        <Link href="/" aria-label="NOVIX home" className="hidden text-[17px] sm:block">
          <Logo />
        </Link>
        <span className="mx-auto flex min-w-0 items-center gap-2 text-[14px] font-medium">
          {project.logo && <Image src={project.logo} alt="" width={26} height={26} className="h-[26px] w-[26px] rounded-lg ring-1 ring-line" />}
          <span className="truncate">{project.client}</span>
        </span>
        {!narrow ? (
          <DeviceSwitch device={device} onChange={setDevice} onReload={() => setReload((n) => n + 1)} />
        ) : (
          <span className="w-10" />
        )}
      </header>
      <div ref={area} className="relative min-h-0 flex-1">
        {h > 0 &&
          (narrow ? (
            <PreviewFrame project={project} device="desktop" native chrome={false} reloadKey={reload} height={h} />
          ) : device === "desktop" ? (
            <PreviewFrame project={project} device="desktop" native chrome={false} reloadKey={reload} height={h} />
          ) : (
            <PreviewFrame project={project} device="mobile" reloadKey={reload} height={h} className="py-4" />
          ))}
      </div>
    </div>
  );
}
