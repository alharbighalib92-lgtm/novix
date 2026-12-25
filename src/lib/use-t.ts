"use client";

import { useCallback } from "react";
import { useStore } from "./store";
import { dict, pick, type DictKey } from "./i18n";
import { date, money } from "./format";
import type { L } from "./types";
import { adminDict, type AdminKey } from "./i18n-admin";

export function useT() {
  const locale = useStore((s) => s.locale);
  const t = useCallback((k: DictKey) => dict[locale][k] ?? k, [locale]);
  const a = useCallback((k: AdminKey) => adminDict[locale][k] ?? k, [locale]);
  const p = useCallback((l: L | undefined) => pick(l, locale), [locale]);
  const m = useCallback((n: number, sign?: string) => money(n, locale, sign), [locale]);
  const d = useCallback((iso: string, withTime = false) => date(iso, locale, withTime), [locale]);
  return { locale, t, a, p, m, d, dir: locale === "ar" ? "rtl" : "ltr" } as const;
}

/** True once the visitor's data has arrived from the server. */
export function useHydrated() {
  return useStore((s) => s.loaded);
}
