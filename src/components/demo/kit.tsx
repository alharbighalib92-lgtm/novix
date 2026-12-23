"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { useT } from "@/lib/use-t";
import { productStill } from "@/components/site/object";
import { StoreArt } from "@/components/site/store-art";
import { useStore } from "@/lib/store";
import type { Service } from "@/lib/types";
import { cx } from "@/lib/format";

/** Text helper for the demos: tr("عربي", "English"). */
export function useTr() {
  const { locale, p, m, dir } = useT();
  const tr = useCallback((ar: string, en: string) => (locale === "ar" ? ar : en), [locale]);
  return { tr, p, m, locale, dir, rtl: dir === "rtl" };
}

export const INK = "#121017";
export const VIOLET = "#6b2cf5";

/** The NOVIX wordmark in any ink, for the coloured grounds the site's own logo isn't drawn for. */
export function Word({ ink = INK, x = VIOLET, className }: { ink?: string; x?: string; className?: string }) {
  return (
    <span dir="ltr" className={cx("inline-flex items-center gap-[0.12em] font-[family-name:var(--font-unbounded)] font-semibold leading-none tracking-[-0.04em]", className)}>
      <span style={{ color: ink }}>NOVI</span>
      <svg viewBox="0 0 24 24" className="h-[0.78em] w-[0.78em]" aria-hidden="true"><path d="M3 3 L21 21" stroke={ink} strokeWidth="4.2" strokeLinecap="square" /><path d="M21 3 L3 21" stroke={x} strokeWidth="4.2" strokeLinecap="square" /></svg>
      <span className="sr-only">X</span>
    </span>
  );
}

/** A NOVIX service as the demos sell it. Names and prices are the live ones, so a demo never shows an old price. */
export interface Good extends Service {
  /** Price and days of the first package. */
  price: number;
  days: number;
  monthly: boolean;
}

export function useGoods(): Good[] {
  const services = useStore((s) => s.services);
  return useMemo(
    () => services.filter((s) => s.active && s.packages.length).sort((a, b) => a.sort - b.sort).map((s) => {
      const first = s.packages.reduce((a, b) => (b.price < a.price ? b : a));
      return { ...s, price: first.price, days: first.deliveryDays, monthly: s.slug === "website-maintenance" };
    }),
    [services],
  );
}

/** The picture of a service. Fills its parent, which has to be positioned. */
export function GoodArt({ good, sizes = "400px", className }: { good: Good; sizes?: string; className?: string }) {
  if (good.platform) return <StoreArt platform={good.platform} />;
  return <Image src={productStill(good)} alt="" fill sizes={sizes} className={cx("object-cover", className)} />;
}

/** Words that point to each service, by slug, already folded the way the bots fold a question. */
export const SERVICE_WORDS: Record<string, string[]> = {
  "website-fixing": ["اصلاح", "تصليح", "اصلح", "تصلح", "خربان", "عطلان", "fix", "fixing", "repair"],
  "website-maintenance": ["صيانه", "maintenance"],
  "salla-store": ["سله", "salla"],
  "zid-store": ["زد", "zid"],
  "shopify-store": ["شوبيفاي", "شوبي", "shopify"],
  "ecommerce-development": ["متجر", "متاجر", "store", "shop", "ecommerce"],
  "website-development": ["موقع", "مواقع", "website", "site"],
  "ai-automation": ["اتمته", "automation", "automate", "workflow"],
  "ai-solutions": ["ذكاء", "شات بوت", "بوت", "مساعد", "ai", "chatbot", "assistant"],
  "ui-ux-design": ["واجهات", "واجهه", "تطبيق", "ui", "ux", "app"],
  "brand-identity": ["هويه", "شعار", "لوقو", "logo", "brand"],
  "landing-pages": ["هبوط", "landing"],
};
export const hasWord = (q: string, words: string[]) => words.some((w) => (w.length <= 3 ? ` ${q} `.includes(` ${w} `) || (/[\u0600-\u06FF]/.test(w) && ` ${q} `.includes(` ال${w} `)) : q.includes(w)));

/** A short message that drops in over the demo, then leaves. */
export function useToast() {
  const [msg, setMsg] = useState<{ id: number; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const show = useCallback((text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setMsg((m) => ({ id: (m?.id ?? 0) + 1, text }));
    timer.current = setTimeout(() => setMsg(null), 2600);
  }, []);
  const node = (
    <div role="status" className="pointer-events-none absolute inset-x-4 top-4 z-50 flex justify-center">
      <AnimatePresence>
        {msg && (
          <motion.p
            key={msg.id}
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-2 rounded-2xl bg-black px-4 py-3 text-[13.5px] font-medium text-white shadow-xl"
          >
            <Check size={16} className="shrink-0" /> {msg.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
  return [show, node] as const;
}

/** The scrolling page inside a demo's screen. `overlay` stays put over it. */
export function Page({ className, children, overlay, scrollRef }: { className?: string; children: React.ReactNode; overlay?: React.ReactNode; scrollRef?: React.Ref<HTMLDivElement> }) {
  return (
    <div className={cx("relative h-full w-full overflow-hidden", className)}>
      <div ref={scrollRef} className="h-full overflow-y-auto overflow-x-hidden [scrollbar-width:thin]">{children}</div>
      {overlay}
    </div>
  );
}

export const input = "w-full rounded-xl border border-black/20 bg-white px-3.5 text-[14.5px] text-black placeholder:text-black/50 h-11 focus:outline-none focus:ring-2 focus:ring-current";
