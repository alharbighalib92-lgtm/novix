"use client";

import { useEffect, useEffectEvent } from "react";

/*
 * Tuwaiq Pay sends the customer back only after a successful payment and says nothing about a refused one. So this tab
 * remembers which payment it left for: a customer who shows up again without that return didn't finish paying.
 */
const KEY = "novix-paying";
const LIFE = 60 * 60_000;

/** How long the result stays on screen before moving on. */
export const HOLD = 2000;
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Remembers the order or top-up whose payment page is about to open. */
export function leaveToPay(id: string) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ id, at: Date.now() }));
  } catch {}
}

/** The payment this tab left for, once: it's forgotten when read. */
export function backFromPay(ours: (id: string) => boolean): string | null {
  try {
    const x = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { id: string; at: number } | null;
    if (!x || !ours(x.id)) return null;
    sessionStorage.removeItem(KEY);
    return Date.now() - x.at < LIFE ? x.id : null;
  } catch {
    return null;
  }
}

/** Calls `back` when the customer is here again from the payment page, also when the browser shows this page as it was left. */
export function usePayReturn(on: boolean, ours: (id: string) => boolean, back: (id: string) => void) {
  const look = useEffectEvent(() => {
    const id = backFromPay(ours);
    if (id) back(id);
  });
  useEffect(() => {
    if (!on) return;
    const first = setTimeout(() => look(), 0);
    const shown = (e: PageTransitionEvent) => {
      if (e.persisted) look();
    };
    window.addEventListener("pageshow", shown);
    return () => {
      clearTimeout(first);
      window.removeEventListener("pageshow", shown);
    };
  }, [on]);
}

/** Whether the address the gateway sent the customer to says the payment was refused. */
export const saysRefused = (q: { get(k: string): string | null }) =>
  /^(failed|failure|rejected|declined|refused|cancell?ed|expired)$/i.test(q.get("status") ?? q.get("transactionStatus") ?? "");
