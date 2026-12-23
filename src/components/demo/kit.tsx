"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { useT } from "@/lib/use-t";
import type { L } from "@/lib/types";
import { cx } from "@/lib/format";

/** Text helper for the demos: tr("عربي", "English"). */
export function useTr() {
  const { locale, p, m, dir } = useT();
  const tr = useCallback((ar: string, en: string) => (locale === "ar" ? ar : en), [locale]);
  return { tr, p, m, locale, dir, rtl: dir === "rtl" };
}

export interface Product {
  id: string;
  name: L;
  text: L;
  price: number;
  cat: "coffee" | "home";
}

/** Goods of the made-up shop used in the store, wallet and shorts demos. Pictures are NOVIX renders. */
export const PRODUCTS: Product[] = [
  { id: "dallah", cat: "coffee", price: 240, name: { ar: "دلّة نحاسية", en: "Brass dallah" }, text: { ar: "دلّة بلمعة نحاسية مع فنجالين، لضيافة تبقى في الذاكرة.", en: "A polished brass coffee pot with two cups, made for hosting." } },
  { id: "mug", cat: "coffee", price: 65, name: { ar: "كوبين سيراميك", en: "Pair of ceramic mugs" }, text: { ar: "كوبان بطلاء لامع، سعة 300 مل، ويتحملان غسالة الصحون.", en: "Two glazed 300 ml mugs that are safe in the dishwasher." } },
  { id: "beans", cat: "coffee", price: 58, name: { ar: "بن محمّص 250 جم", en: "Roasted beans, 250 g" }, text: { ar: "تحميص متوسط بنكهة الشوكولاتة والتوت.", en: "Medium roast with chocolate and berry notes." } },
  { id: "kettle", cat: "coffee", price: 189, name: { ar: "إبريق تقطير", en: "Pour-over kettle" }, text: { ar: "عنق دقيق يتحكم بصب الماء، ومقبض خشبي مريح.", en: "A slim spout for a steady pour and a warm wooden handle." } },
  { id: "flask", cat: "coffee", price: 119, name: { ar: "حافظة حرارة", en: "Insulated flask" }, text: { ar: "تحفظ الحرارة 12 ساعة، بحلقة حمل جلدية.", en: "Keeps drinks hot for 12 hours, with a leather loop." } },
  { id: "candle", cat: "home", price: 89, name: { ar: "شمعة عود", en: "Oud candle" }, text: { ar: "عود وعنبر في زجاج بني مع غطاء خشبي.", en: "Oud and amber in brown glass with a wooden lid." } },
  { id: "vase", cat: "home", price: 135, name: { ar: "مزهرية", en: "Round vase" }, text: { ar: "مزهرية مطفأة بشكل دائري، تناسب الأغصان الطويلة.", en: "A matte, round vase that suits tall branches." } },
  { id: "bowl", cat: "home", price: 150, name: { ar: "طقم أوعية", en: "Bowl set" }, text: { ar: "أربعة أوعية متداخلة بلونين.", en: "Four nesting bowls in two colours." } },
];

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
