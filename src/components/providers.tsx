"use client";

import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { useStore } from "@/lib/store";

export function Providers({ children }: { children: React.ReactNode }) {
  const locale = useStore((s) => s.locale);

  useEffect(() => {
    useStore.persist.rehydrate();
    useStore.getState().refresh().catch(() => useStore.setState({ loaded: true }));
  }, []);

  useEffect(() => {
    const el = document.documentElement;
    el.lang = locale;
    el.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
