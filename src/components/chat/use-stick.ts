"use client";

import { useCallback, useRef } from "react";

/** Keeps a thread at its end while pictures load, until the reader scrolls up. Spread `props` on the scrolling element. */
export function useStick() {
  const el = useRef<HTMLDivElement>(null);
  const stick = useRef(false);
  const last = useRef(0);
  const onScroll = useCallback(() => {
    const e = el.current;
    if (!e) return;
    const end = e.scrollHeight - e.scrollTop - e.clientHeight < 40;
    stick.current = end || (stick.current && e.scrollTop >= last.current);
    last.current = e.scrollTop;
  }, []);
  const onLoadCapture = useCallback(() => {
    if (stick.current) el.current?.scrollTo({ top: el.current.scrollHeight });
  }, []);
  /** Goes to the end, or to `top` when there's a better place to read from. */
  const go = useCallback((behavior: ScrollBehavior, top?: number) => {
    const e = el.current;
    if (!e) return;
    stick.current = top === undefined;
    last.current = 0;
    e.scrollTo({ top: top ?? e.scrollHeight, behavior });
  }, []);
  return { el, go, props: { ref: el, onScroll, onLoadCapture } };
}
