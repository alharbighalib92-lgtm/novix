"use client";

import Link from "next/link";
import { useRef } from "react";
import { Clock3, Layers } from "lucide-react";
import { ServiceIcon } from "../ui/icon";
import { useT } from "@/lib/use-t";
import type { Service } from "@/lib/types";
import { cx } from "@/lib/format";
import { ArrowIcon } from "./arrow";
import { PlatformLogo } from "./platform-logo";
import { OrderButton } from "./order-button";

export function minPrice(s: Service) {
  return s.packages.length ? Math.min(...s.packages.map((p) => p.price)) : 0;
}

/** Each category gets its own shade of the NOVIX night sky. */
const SKY: Record<string, [string, string]> = {
  build: ["#6b2cf5", "#2a0f86"],
  commerce: ["#8b5cff", "#3b1aa8"],
  intelligence: ["#3d12b8", "#8a4dff"],
  brand: ["#a27bff", "#4c14d0"],
};

export function ServiceCard({ service, large = false, as: H = "h3" }: { service: Service; large?: boolean; as?: "h2" | "h3" }) {
  const { t, p, m } = useT();
  const box = useRef<HTMLElement>(null);
  const monthly = service.slug === "website-maintenance";
  const fastest = service.packages.length ? Math.min(...service.packages.map((k) => k.deliveryDays)) : 0;
  const pick = service.packages.find((k) => k.popular) ?? service.packages[0];
  const [c1, c2] = SKY[service.category] ?? SKY.build;

  // A gentle 3D tilt and a light that follows the pointer.
  const move = (e: React.PointerEvent) => {
    const el = box.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${(0.5 - y) * 7}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 9}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  };
  const leave = () => {
    const el = box.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <article
      ref={box}
      onPointerMove={move}
      onPointerLeave={leave}
      className="svc group relative flex flex-col rounded-[30px] border border-line bg-paper p-2 [transform:perspective(1100px)_rotateX(var(--rx,0))_rotateY(var(--ry,0))] transition-[transform,box-shadow,border-color] duration-300 ease-out hover:border-violet/40 hover:shadow-[0_40px_80px_-40px_rgba(76,20,208,.55)]"
    >
      {/* visual */}
      <div className={cx("relative overflow-hidden rounded-[24px] bg-black", large ? "h-[210px]" : "h-[180px]")}>
        <div aria-hidden="true" className="absolute inset-0">
          <span className="absolute -start-10 -top-16 h-56 w-56 rounded-full opacity-80 blur-[60px] transition-transform duration-700 group-hover:translate-x-6 group-hover:translate-y-4" style={{ background: c1 }} />
          <span className="absolute -bottom-24 -end-10 h-60 w-60 rounded-full opacity-70 blur-[70px] transition-transform duration-700 group-hover:-translate-x-6" style={{ background: c2 }} />
          <span
            className="absolute inset-0 opacity-[.18] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "26px 26px" }}
          />
          <span className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: "radial-gradient(260px circle at var(--mx,50%) var(--my,50%), rgba(255,255,255,.16), transparent 60%)" }} />
        </div>

        {/* icon tile, lifted off the surface */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform duration-500 ease-out group-hover:-translate-y-[58%] group-hover:scale-[1.06]">
          <span className="absolute inset-0 translate-y-5 scale-90 rounded-[26px] bg-black/50 blur-xl" aria-hidden="true" />
          {service.platform ? (
            <PlatformLogo platform={service.platform} decorative className="relative h-[84px] w-[84px] rounded-[26px] shadow-2xl ring-1 ring-white/25" />
          ) : (
            <span className="relative flex h-[84px] w-[84px] items-center justify-center rounded-[26px] border border-white/25 bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_20px_40px_-10px_rgba(0,0,0,.6)] backdrop-blur-md">
              <ServiceIcon name={service.icon} size={36} />
            </span>
          )}
        </div>

        {/* chips */}
        <span className="absolute start-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[12px] text-white/90 backdrop-blur-md">
          <Layers size={13} /> {t("svc.pkgs").replace("{x}", String(service.packages.length))}
        </span>
        {!monthly && fastest > 0 && (
          <span className="absolute bottom-3.5 start-3.5 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-medium text-ink shadow-lg">
            <Clock3 size={13} className="text-violet" /> {t("svc.fast").replace("{x}", String(fastest))}
          </span>
        )}
        <span className="absolute end-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-[background-color,color,transform] duration-300 group-hover:rotate-45 group-hover:bg-white group-hover:text-ink rtl:group-hover:-rotate-45">
          <ArrowIcon up size={16} />
        </span>
      </div>

      {/* body */}
      <div className="flex flex-1 flex-col px-4 pb-3 pt-5">
        <H className={cx("font-semibold tracking-tight", large ? "text-[24px]" : "text-[20px]")}>
          {/* the whole card opens the service; the order button sits above this link */}
          <Link href={`/services/${service.slug}`} className="after:absolute after:inset-0 after:rounded-[30px] after:content-[''] focus-visible:outline-none">
            {p(service.name)}
          </Link>
        </H>
        <p className="mt-1.5 text-[15px] leading-relaxed text-graphite">{p(service.tagline)}</p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-6">
          <p className="leading-tight">
            <span className="block text-[12.5px] text-graphite">{t("home.from")}</span>
            <span className="display num text-[26px] font-semibold">{m(minPrice(service))}</span>
            {monthly && <span className="text-[13px] text-graphite"> / {t("services.monthly")}</span>}
          </p>
          {pick && (
            <OrderButton
              href={`/checkout?service=${service.slug}&package=${pick.id}`}
              label={t("svc.order")}
              done={t("svc.added")}
              className="relative z-10 h-12 shrink-0 px-5 text-[14.5px]"
            />
          )}
        </div>
      </div>
    </article>
  );
}
