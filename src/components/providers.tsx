"use client";

import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { useStore } from "@/lib/store";
import type { PublicData } from "@/server/public";

let seeded = false;

/**
 * Puts the services the page was made with into the store before anything is drawn, on the server and then in the browser,
 * so the page arrives complete. The visitor's own data still follows once it opens.
 */
function seed(data: PublicData | null) {
  if (!data || (typeof window !== "undefined" && seeded)) return;
  seeded = true;
  Object.assign(useStore.getInitialState(), data);
}

export function Providers({ data, children }: { data: PublicData | null; children: React.ReactNode }) {
  seed(data);
  const locale = useStore((s) => s.locale);

  useEffect(() => {
    useStore.persist.rehydrate();
    useStore.getState().refresh().catch(() => useStore.setState({ loaded: true }));
  }, []);

  useEffect(() => {
    const el = document.documentElement;
    el.lang = locale;
    el.dir = locale === "ar" ? "rtl" : "ltr";
    // Hidden by the script in the layout until the page is in the visitor's language.
    if (locale === "en") el.style.visibility = "";
  }, [locale]);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
