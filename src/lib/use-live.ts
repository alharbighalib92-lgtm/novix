"use client";

import { useEffect } from "react";
import { useStore } from "./store";

/** Re-reads the signed-in view from the server every `ms` while the tab is visible. */
export function useLiveRefresh(ms = 20000, enabled = true) {
  const refresh = useStore((s) => s.refresh);
  useEffect(() => {
    if (!enabled) return;
    const tick = () => {
      if (document.visibilityState === "visible") refresh().catch(() => {});
    };
    const iv = setInterval(tick, ms);
    return () => clearInterval(iv);
  }, [ms, enabled, refresh]);
}
