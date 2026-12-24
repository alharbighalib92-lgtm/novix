"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Tells the server a page was opened, for the visitor count in the dashboard. */
export function VisitPing() {
  const path = usePathname();
  useEffect(() => {
    fetch("/api/visit", { method: "POST", keepalive: true }).catch(() => {});
  }, [path]);
  return null;
}
