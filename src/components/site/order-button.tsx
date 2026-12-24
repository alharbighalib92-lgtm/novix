"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/format";

/**
 * "Order now" with a little scene: the label slips away, a cart rolls in, a NOVIX box drops into it,
 * and the cart rolls off before the page moves to checkout. The service stays in the header's cart.
 */
export function OrderButton({ item, href, label, done, tone = "ink", className }: { item: { serviceId: string; packageId?: string }; href: string; label: string; done: string; tone?: "ink" | "violet" | "paper"; className?: string }) {
  const router = useRouter();
  const putCart = useStore((s) => s.putCart);
  const reduce = useReducedMotion();
  const [state, setState] = useState<"idle" | "run" | "done">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const go = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (state !== "idle") return;
    putCart(item);
    router.prefetch(href);
    if (reduce) return router.push(href);
    setState("run");
    timer.current = setTimeout(() => setState("done"), 1500);
    setTimeout(() => router.push(href), 2000);
  };

  return (
    <a
      href={href}
      onClick={go}
      data-state={state}
      aria-live="polite"
      className={cx(
        "ob group/ob relative isolate flex h-[52px] items-center justify-center overflow-hidden rounded-full px-6 text-[15px] font-semibold",
        tone === "ink" && "bg-ink text-paper",
        tone === "violet" && "bg-violet text-white",
        tone === "paper" && "bg-paper text-ink",
        className,
      )}
    >
      {/* resting label */}
      <span className="ob-label flex items-center gap-2.5">
        <CartIcon className="h-[18px] w-[22px] transition-transform duration-300 group-hover/ob:-rotate-6 rtl:-scale-x-100" />
        {label}
      </span>

      {/* the scene */}
      <span aria-hidden="true" className="ob-scene pointer-events-none absolute inset-0">
        <span className="ob-cart absolute left-1/2 top-1/2">
          <CartIcon className="h-[26px] w-[32px]" />
        </span>
        <span className="ob-box absolute left-1/2 top-0">
          <svg viewBox="0 0 14 14" className="h-[13px] w-[13px]">
            <rect x="1" y="1" width="12" height="12" rx="3" fill="#6b2cf5" />
            <path d="M4.5 4.5 9.5 9.5M9.5 4.5 4.5 9.5" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </span>
      </span>

      {/* done */}
      <span className="ob-done absolute inset-0 flex items-center justify-center gap-2">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path className="ob-tick" d="M5 12.5 10 17.5 19 7.5" />
        </svg>
        {state === "done" ? done : ""}
      </span>
    </a>
  );
}

export function CartIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 26" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1.5 2h4l3.4 14.2a2 2 0 0 0 2 1.5h13.4a2 2 0 0 0 1.9-1.4L29.5 7H7.3" />
      <circle cx="12" cy="22.5" r="1.9" fill="currentColor" stroke="none" />
      <circle cx="24" cy="22.5" r="1.9" fill="currentColor" stroke="none" />
    </svg>
  );
}
