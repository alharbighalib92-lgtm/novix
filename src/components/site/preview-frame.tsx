"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Lock, RotateCw } from "lucide-react";
import type { Project } from "@/lib/types";
import { cx } from "@/lib/format";
import { useT } from "@/lib/use-t";

export type Device = "desktop" | "mobile";

const DESKTOP_W = 1366;
const PHONE_W = 390;
const PHONE_H = 844;
const STATUS = 44;

const SANDBOX = "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads";

/** Width of an element, kept current as it resizes. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/**
 * The real site, running inside a browser or phone frame. The frame shows the project's name where
 * a browser would show the address, so the site's own domain never appears on the page.
 * A desktop site is laid out at 1366px and scaled to fit, so it looks right on any screen.
 */
export function PreviewFrame({
  project,
  device,
  reloadKey = 0,
  height,
  chrome = true,
  native = false,
  className,
}: {
  project: Project;
  device: Device;
  reloadKey?: number;
  /** Visible height of the desktop frame in CSS pixels. */
  height: number;
  chrome?: boolean;
  /** Lay the site out at the frame's own width (no scaling), for full-screen use on a phone. */
  native?: boolean;
  className?: string;
}) {
  const { t, p } = useT();
  const [box, width] = useWidth<HTMLDivElement>();
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const key = `${device}-${reloadKey}`;
  const loading = loadedKey !== key;

  const frameable = project.frameable && project.live;
  const name = p(project.title).split(/[,،]/)[0];

  const overlay = loading && frameable && (
    <div className="absolute inset-0 grid place-items-center" style={{ background: project.colors.bg, color: project.colors.fg }}>
      <div className="flex flex-col items-center gap-4">
        {project.logo && <Image src={project.logo} alt="" width={56} height={56} className="h-14 w-14 animate-pulse rounded-2xl" />}
        <span className="text-[14px] opacity-70">{t("work.loading")}</span>
      </div>
    </div>
  );

  const body = (w: number, h: number, scale: number) =>
    frameable ? (
      <>
        <iframe
          key={key}
          src={project.live}
          title={name}
          sandbox={SANDBOX}
          allow="fullscreen; clipboard-write"
          onLoad={() => setLoadedKey(key)}
          className="absolute left-0 top-0 origin-top-left border-0 bg-white"
          style={{ width: w, height: h / scale, transform: `scale(${scale})` }}
        />
        {overlay}
      </>
    ) : project.shots?.full ? (
      <div className="absolute inset-0 overflow-y-auto overscroll-contain" style={{ background: project.colors.bg }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a very tall capture, served as is */}
        <img
          src={device === "mobile" || (native && width > 0 && width < 768) ? (project.shots.fullMobile ?? project.shots.mobile) : project.shots.full}
          alt={name}
          loading="lazy"
          decoding="async"
          className="block h-auto w-full"
        />
      </div>
    ) : null;

  if (device === "mobile") {
    const scale = Math.min(1, width ? (width - 24) / (PHONE_W + 24) : 1, (height - 24) / (PHONE_H + 24));
    const fw = PHONE_W * scale;
    const fh = PHONE_H * scale;
    return (
      <div ref={box} className={cx("grid place-items-center", className)} style={{ height }}>
        <div
          className="relative overflow-hidden rounded-[44px] bg-[#111] p-[11px] shadow-[0_40px_80px_-30px_rgba(0,0,0,.55)] ring-1 ring-black/10"
          style={{ width: fw + 22, height: fh + 22 }}
        >
          <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[34px]" style={{ background: project.colors.bg }}>
            {/* status bar, so the notch never covers the site */}
            <div className="shrink-0" style={{ height: STATUS * scale }} />
            <div className="relative min-h-0 flex-1">{width > 0 && body(PHONE_W, fh - STATUS * scale, scale)}</div>
          </div>
          <span className="pointer-events-none absolute left-1/2 top-[18px] h-[22px] w-[90px] -translate-x-1/2 rounded-full bg-black" />
        </div>
      </div>
    );
  }

  const bar = chrome ? 40 : 0;
  const scale = width && !native ? Math.min(1, width / DESKTOP_W) : 1;
  return (
    <div
      ref={box}
      className={cx("relative overflow-hidden bg-white", chrome && "rounded-[18px] shadow-[0_40px_90px_-40px_rgba(0,0,0,.5)] ring-1 ring-black/10", className)}
      style={{ height }}
    >
      {chrome && (
        <div className="flex h-10 items-center gap-3 border-b border-black/5 bg-[#f4f4f6] px-4" dir="ltr">
          <span className="flex gap-1.5">
            <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
            <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
            <span className="h-3 w-3 rounded-full bg-[#28c840]" />
          </span>
          <span className="mx-auto inline-flex min-w-0 max-w-[60%] items-center gap-1.5 rounded-lg bg-white px-4 py-1 text-[12.5px] text-black/60 ring-1 ring-black/5">
            <Lock size={11} className="shrink-0" />
            <span className="truncate">{project.client}</span>
          </span>
          <span className="w-[52px]" />
        </div>
      )}
      <div className="relative" style={{ height: height - bar }}>
        {width > 0 && body(native || width >= DESKTOP_W ? width : DESKTOP_W, height - bar, scale)}
      </div>
    </div>
  );
}

export function DeviceSwitch({ device, onChange, onReload, dark = false }: { device: Device; onChange: (d: Device) => void; onReload?: () => void; dark?: boolean }) {
  const { t } = useT();
  return (
    <div className="flex items-center gap-2">
      <div role="group" aria-label={t("work.device")} className={cx("flex rounded-full p-1", dark ? "bg-paper/10" : "bg-mist ring-1 ring-line")}>
        {(["desktop", "mobile"] as const).map((d) => (
          <button
            key={d}
            onClick={() => onChange(d)}
            aria-pressed={device === d}
            className={cx(
              "h-8 rounded-full px-4 text-[13.5px] font-medium transition-colors",
              device === d ? (dark ? "bg-paper text-ink" : "bg-ink text-paper") : dark ? "text-paper/70 hover:text-paper" : "text-graphite hover:text-ink",
            )}
          >
            {t(d === "desktop" ? "work.desktop" : "work.mobile")}
          </button>
        ))}
      </div>
      {onReload && (
        <button
          onClick={onReload}
          aria-label={t("work.reload")}
          className={cx("grid h-10 w-10 place-items-center rounded-full transition-colors", dark ? "text-paper/70 hover:bg-paper/10 hover:text-paper" : "text-graphite ring-1 ring-line hover:text-ink")}
        >
          <RotateCw size={16} />
        </button>
      )}
    </div>
  );
}
