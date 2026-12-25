"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { Trash2 } from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { ButtonLink } from "@/components/ui/button";
import { ArrowIcon } from "./arrow";
import { ProductShot, productFor } from "./object";
import { CartIcon } from "./order-button";
import { PlatformLogo } from "./platform-logo";
import { useStore } from "@/lib/store";
import { coveredExtras } from "@/lib/extras";
import { useT } from "@/lib/use-t";

/** The cart in the header: every service the visitor started to order and hasn't ordered yet. */
export function CartButton() {
  const { t, p, m } = useT();
  const loaded = useStore((s) => s.loaded);
  const cart = useStore((s) => s.cart);
  const services = useStore((s) => s.services);
  const addons = useStore((s) => s.addons);
  const drop = useStore((s) => s.dropCart);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  // Services and packages the owner has since hidden or removed are left out.
  const lines = cart.flatMap((i) => {
    const svc = services.find((s) => s.id === i.serviceId && s.active);
    if (!svc) return [];
    const pkg = svc.packages.find((k) => k.id === i.packageId);
    const covered = coveredExtras(svc, pkg?.id, addons);
    const extras = addons.filter((x) => i.addonIds.includes(x.id) && !covered.includes(x.id));
    return [{ svc, pkg, extras, price: (pkg?.price ?? 0) + extras.reduce((n, x) => n + x.price, 0) }];
  });
  const n = lines.length;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={n ? t("cart.openN").replace("{n}", String(n)) : t("cart.open")}
        className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-ink/5"
      >
        <CartIcon className="h-[18px] w-[22px] rtl:-scale-x-100" />
        {n > 0 && (
          <motion.span
            key={n}
            initial={{ scale: 0.4 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 16 }}
            className="num absolute -end-0.5 -top-0.5 grid h-[19px] min-w-[19px] place-items-center rounded-full bg-violet px-1 text-[11.5px] font-semibold text-white"
          >
            {n}
          </motion.span>
        )}
      </button>
      {/* The header slides with a transform, so the panel is drawn on the body to cover the whole screen. */}
      {loaded && createPortal(
        <Drawer open={open} onClose={close} title={t("cart.title")} className="max-w-[440px]">
          {n === 0 ? (
            <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
              <CartIcon className="h-[52px] w-[64px] text-violet rtl:-scale-x-100" />
              <p className="mt-6 text-[20px] font-semibold">{t("cart.empty")}</p>
              <p className="mt-2 max-w-[280px] text-[15px] leading-relaxed text-graphite">{t("cart.emptyD")}</p>
              <span onClick={close} className="mt-7"><ButtonLink href="/services">{t("cart.browse")}</ButtonLink></span>
            </div>
          ) : (
            <>
              <ul className="flex flex-col divide-y divide-line">
                {lines.map(({ svc, pkg, extras, price }) => (
                  <li key={svc.id} className="flex gap-4 py-5 first:pt-0">
                    <Link href={`/services/${svc.slug}`} onClick={close} tabIndex={-1} aria-hidden="true" className="relative grid h-[92px] w-[92px] shrink-0 place-items-center overflow-hidden rounded-[20px] bg-mist">
                      {svc.platform ? <PlatformLogo platform={svc.platform} decorative className="h-12 w-12 rounded-xl" /> : <span className="absolute inset-y-0 left-1/2 w-[125%] -translate-x-1/2"><ProductShot name={productFor(svc)} sizes="120px" still /></span>}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[16px] font-semibold leading-snug">
                          <Link href={`/services/${svc.slug}`} onClick={close} className="hover:text-violet">{p(svc.name)}</Link>
                        </p>
                        <button onClick={() => drop(svc.id)} aria-label={t("cart.remove").replace("{x}", p(svc.name))} className="-me-2 -mt-1.5 grid h-10 w-10 shrink-0 place-items-center rounded-full text-graphite transition-colors hover:bg-mist hover:text-bad">
                          <Trash2 size={17} />
                        </button>
                      </div>
                      <p className="mt-0.5 text-[14px] text-graphite">{pkg ? p(pkg.name) : t("cart.pick")}</p>
                      {extras.map((x) => <p key={x.id} className="text-[13px] text-graphite">+ {p(x.name)}</p>)}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        {pkg ? (
                          <p className="leading-tight">
                            {svc.openPrice && <span className="block text-[12px] text-graphite">{t("open.starts")}</span>}
                            <span className="display num text-[19px] font-semibold">{m(price)}</span>
                          </p>
                        ) : <span />}
                        <Link
                          href={`/checkout?service=${svc.slug}${pkg ? `&package=${pkg.id}` : ""}`}
                          onClick={close}
                          className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-medium text-paper transition-colors hover:bg-violet"
                        >
                          {t("cart.go")} <ArrowIcon size={16} />
                        </Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-2 border-t border-line pt-5 text-[13.5px] leading-relaxed text-graphite">{t("cart.note")}</p>
            </>
          )}
        </Drawer>,
        document.body,
      )}
    </>
  );
}
