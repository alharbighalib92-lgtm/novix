"use client";

import Link from "next/link";
import { useRef } from "react";
import { Clock3, Layers, ShoppingBag } from "lucide-react";
import { useT } from "@/lib/use-t";
import type { Service } from "@/lib/types";
import { cx, dayCount, timesOrdered } from "@/lib/format";
import { ArrowIcon } from "./arrow";
import { ProductShot, productFor } from "./object";
import { regularPrice } from "@/lib/pricing";
import { CrossedPrice, OffTag } from "./off-tag";
import { OrderButton } from "./order-button";
import { ProductBadge, badgeText } from "./product-badge";
import { StoreArt } from "./store-art";

export function minPrice(s: Service) {
  return s.packages.length ? Math.min(...s.packages.map((p) => p.price)) : 0;
}

export function ServiceCard({ service, large = false, as: H = "h3" }: { service: Service; large?: boolean; as?: "h2" | "h3" }) {
  const { t, p, m, locale } = useT();
  const badged = !!service.badge && !!badgeText(service.badge, locale);
  const box = useRef<HTMLElement>(null);
  const monthly = service.slug === "website-maintenance";
  const one = service.packages.length === 1 && !service.openPrice;
  const fastest = service.packages.length ? Math.min(...service.packages.map((k) => k.deliveryDays)) : 0;

  const fast = !monthly && fastest > 0 && (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-medium text-ink shadow-lg">
      <Clock3 size={13} className="text-violet" /> {t(one ? "svc.in" : "svc.fast").replace("{d}", dayCount(fastest, locale))}
    </span>
  );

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
      data-turn
      onPointerMove={move}
      onPointerLeave={leave}
      className={cx(
        "svc group relative flex flex-col rounded-[30px] border bg-paper p-2 [transform:perspective(1100px)_rotateX(var(--rx,0))_rotateY(var(--ry,0))] transition-[transform,box-shadow,border-color] duration-300 ease-out hover:border-violet/40 hover:shadow-[0_40px_80px_-40px_rgba(76,20,208,.55)]",
        badged ? "border-violet/30 shadow-[0_30px_70px_-45px_rgba(76,20,208,.5)]" : "border-line",
      )}
    >
      {/* visual */}
      <div className={cx("relative overflow-hidden rounded-[24px] bg-mist", large ? "h-[264px]" : "h-[240px]")}>
        <div aria-hidden="true" className="absolute inset-0">
          {service.platform ? (
            <StoreArt platform={service.platform} />
          ) : (
            <ProductShot name={productFor(service)} sizes="(min-width: 1024px) 460px, (min-width: 640px) 50vw, 100vw" />
          )}
          <span className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: "radial-gradient(260px circle at var(--mx,50%) var(--my,50%), rgba(255,255,255,.16), transparent 60%)" }} />
        </div>

        {/* chips; on the store design the delivery time sits at the bottom */}
        <div className="absolute start-3.5 top-3.5 flex flex-wrap items-center gap-1.5 pe-14">
          <span className={cx("inline-flex items-center gap-1.5 rounded-full border border-white/15 px-2.5 py-1 text-[12px] text-white/90 backdrop-blur-md", service.platform ? "bg-white/10" : "bg-black/45")}>
            <Layers size={13} /> {service.openPrice ? t("open.chip") : service.packages.length === 1 ? t("svc.pkgs1") : service.packages.length === 2 ? t("svc.pkgs2") : t("svc.pkgs").replace("{x}", String(service.packages.length))}
          </span>
          {!service.platform && fast}
        </div>
        {service.platform && <div className="absolute bottom-3.5 start-3.5 flex">{fast}</div>}
        <span className={cx("absolute end-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full text-white backdrop-blur-md transition-[background-color,color,transform] duration-300 group-hover:rotate-45 group-hover:bg-white group-hover:text-ink rtl:group-hover:-rotate-45", service.platform ? "bg-white/10" : "bg-black/45")}>
          <ArrowIcon up size={16} />
        </span>
      </div>

      {/* the owner's badge sits on the picture's lower edge, on the side away from the delivery chip */}
      {badged && (
        <div className="relative z-10 -mt-[17px] flex justify-end px-4">
          <ProductBadge badge={service.badge!} className="max-w-[78%]" />
        </div>
      )}

      {/* body */}
      <div className={cx("flex flex-1 flex-col px-4 pb-3", badged ? "pt-2" : "pt-5")}>
        <H className={cx("font-semibold tracking-tight", large ? "text-[24px]" : "text-[20px]")}>
          {/* the whole card opens the service; the order button sits above this link */}
          <Link href={`/services/${service.slug}`} className="after:absolute after:inset-0 after:rounded-[30px] after:content-[''] focus-visible:outline-none">
            {p(service.name)}
          </Link>
        </H>
        <p className="mt-1.5 text-[15px] leading-relaxed text-graphite">{p(service.tagline)}</p>
        {!!service.sold && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-violet-deep">
            <ShoppingBag size={15} className="text-violet" /> {timesOrdered(service.sold, locale)}
          </p>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-6">
          <p className="leading-tight">
            {!!service.off && <><OffTag off={service.off} className="mb-2.5" /><br /></>}
            <span className="block text-[12.5px] text-graphite">{t(one ? "svc.price" : "home.from")}<CrossedPrice price={minPrice(service)} off={service.off} className="ms-2 text-[16px]" /></span>
            <span className="display num text-[26px] font-semibold">{m(minPrice(service))}</span>
            {monthly && <span className="text-[13px] text-graphite"> / {t("services.monthly")}</span>}
            {!!service.off && <span className="num mt-1 block text-[12.5px] text-graphite">{t("off.then").replace("{x}", m(regularPrice(minPrice(service), service.off)))}</span>}
          </p>
          {service.packages.length > 0 && (
            <OrderButton
              item={{ serviceId: service.id }}
              href={`/checkout?service=${service.slug}`}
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
