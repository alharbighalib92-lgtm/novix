"use client";

import { Mark } from "../site/logo";

/** Endless strip of words. Pauses on hover; static when reduced motion is preferred. */
export function Marquee({ items, className = "" }: { items: string[]; className?: string }) {
  const row = (hidden: boolean) => (
    <ul className="marquee-track flex shrink-0 items-center gap-10 pe-10" aria-hidden={hidden || undefined}>
      {items.map((w, i) => (
        <li key={i} className="flex items-center gap-10 whitespace-nowrap">
          <span>{w}</span>
          <Mark className="h-[0.5em] w-[0.5em] text-current" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className={`marquee group flex overflow-hidden ${className}`}>
      {row(false)}
      {row(true)}
    </div>
  );
}
