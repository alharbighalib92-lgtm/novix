"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import Image from "next/image";
import type { IconName, Service } from "@/lib/types";
import { cx } from "@/lib/format";

/*
 * NOVIX rendered pieces, each a short sweep of pictures, so a page can carry a dozen of them without a WebGL context.
 * - products: photographs of a set built for each service (scripts/products), 5:4, opaque
 * - objects: single cut-out objects for the rest of the site (scripts/objects), square, transparent
 */

const BASE = "/3d/v1";
const PRODUCTS = "/3d/v3";
const COLS = 5;
const ROWS = 4;
const FRAMES = COLS * ROWS;

export type ObjectName = "clear" | "craft" | "aim" | "twin" | "lock" | "parcel" | "lost";
export type ProductName =
  | "website-development" | "ecommerce-development" | "ai-assistant" | "ai-automation" | "ui-ux-design" | "brand-identity"
  | "landing-pages" | "website-maintenance" | "website-fixing" | "motion-graphics" | "mobile-app";

const BY_ICON: Record<IconName, ProductName> = {
  globe: "website-development",
  cart: "ecommerce-development",
  sparkles: "ai-assistant",
  workflow: "ai-automation",
  layout: "ui-ux-design",
  pen: "brand-identity",
  rocket: "landing-pages",
  wrench: "website-maintenance",
  puzzle: "website-fixing",
  film: "motion-graphics",
  phone: "mobile-app",
};

const SHOTS = Object.fromEntries(Object.values(BY_ICON).map((n) => [n, true]));

/** Services added later from the dashboard get the picture that matches their icon. Salla, Zid and Shopify use StoreArt. */
export function productFor(s: Pick<Service, "icon">): ProductName {
  return BY_ICON[s.icon] ?? "ecommerce-development";
}

/** One still of a service's picture. */
export const productStill = (s: Pick<Service, "icon">) => `${PRODUCTS}/${productFor(s)}/08.webp`;

const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** 0 when the element enters from the bottom of the screen, 1 when it leaves at the top. */
function passage(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return clamp(1 - (r.top + r.height / 2) / window.innerHeight);
}

/**
 * Calls `draw(u)` as the element's position eases toward its target.
 * - follow: scrolling turns it, and so does the mouse over the nearest [data-turn] ancestor
 * - once: plays from start to finish when it first appears
 * - sway: rocks slowly by itself and can be dragged
 */
type Mode = "follow" | "once" | "sway";

function useTurn(ref: React.RefObject<HTMLElement | null>, mode: Mode, draw: (u: number) => void, on: boolean, from = 0, to = 1) {
  const reduce = useReducedMotion();
  const paint = useRef(draw);
  useEffect(() => {
    paint.current = draw;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    if (reduce) {
      paint.current(mode === "once" ? 1 : 0.55);
      return;
    }
    const follow = () => clamp((passage(el) - from) / (to - from));
    const host = el.closest<HTMLElement>("[data-turn]") ?? el;
    let raf = 0;
    let last = 0;
    let seen = false;
    let u = mode === "once" ? 0 : mode === "follow" ? follow() : 0.5;
    let mouse: number | null = null;
    let drag: { x: number; u: number } | null = null;
    let phase = 0;
    let started = 0;
    paint.current(u);

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      let target = u;
      let speed = 6;
      if (mode === "once") {
        started ||= now;
        target = clamp((now - started - 250) / 1500);
        speed = 30;
      } else if (mouse !== null) {
        target = mouse;
        speed = drag ? 22 : 7;
      } else if (mode === "follow") target = follow();
      else {
        phase += dt * 0.7;
        target = 0.5 + 0.42 * Math.sin(phase);
        speed = 3;
      }
      u += (target - u) * (1 - Math.exp(-dt * speed));
      paint.current(u);
      if (mode === "sway" || (mode === "once" ? u < 0.997 : Math.abs(target - u) > 0.002)) wake();
      else last = 0;
    };
    const wake = () => {
      if (!raf && seen) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen) wake();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      }
    });
    io.observe(el);

    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      if (drag) mouse = clamp(drag.u + ((e.clientX - drag.x) / r.width) * 1.3);
      else if (e.pointerType === "mouse") mouse = clamp((e.clientX - r.left) / r.width);
      else return;
      wake();
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      drag = { x: e.clientX, u };
    };
    const up = () => {
      drag = null;
      mouse = null;
      phase = Math.asin(Math.max(-1, Math.min(1, (u - 0.5) / 0.42)));
      wake();
    };
    if (mode !== "once") {
      host.addEventListener("pointermove", move);
      host.addEventListener("pointerleave", up);
      if (mode === "sway") {
        host.addEventListener("pointerdown", down);
        host.addEventListener("pointerup", up);
        host.addEventListener("pointercancel", up);
      }
    }
    if (mode === "follow") window.addEventListener("scroll", wake, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", wake);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", up);
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", up);
    };
  }, [ref, mode, on, reduce, from, to]);
}

/** True once the element has come near the screen. */
function useNear(ref: React.RefObject<HTMLElement | null>, margin = "500px") {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return near;
}

/** Small object, for cards and lists. The whole sweep is one picture. */
export function Object3D({ name, mode = "follow", className }: { name: ObjectName; mode?: "follow" | "once"; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const near = useNear(ref);
  const [ready, setReady] = useState(false);
  const src = `${BASE}/${name}/sheet.webp`;

  useEffect(() => {
    if (!near) return;
    let live = true;
    const img = new window.Image();
    img.fetchPriority = "high";
    img.src = src;
    img.decode().then(() => live && setReady(true), () => {});
    return () => {
      live = false;
    };
  }, [near, src]);

  useTurn(ref, mode, (u) => {
    const f = Math.round(u * (FRAMES - 1));
    if (ref.current) ref.current.style.backgroundPosition = `${((f % COLS) / (COLS - 1)) * 100}% ${(Math.floor(f / COLS) / (ROWS - 1)) * 100}%`;
  }, ready);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cx("pointer-events-none block aspect-square bg-no-repeat transition-[opacity,scale] duration-700 ease-out", ready ? "scale-100 opacity-100" : "scale-90 opacity-0", className)}
      style={{ backgroundImage: ready ? `url(${src})` : undefined, backgroundSize: `${COLS * 100}% ${ROWS * 100}%` }}
    />
  );
}

const GRID = 4;

/** A product photograph. The still shows at once; the sweep takes over when it has loaded. Fills its parent. */
export function ProductShot({ name, sizes = "640px", still = false }: { name: ProductName; sizes?: string; /** no sweep, for small sizes */ still?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const near = useNear(ref, "300px");
  const [ready, setReady] = useState(false);
  const src = `${PRODUCTS}/${name}/sheet.webp`;

  useEffect(() => {
    if (!near || still) return;
    let live = true;
    const img = new window.Image();
    img.src = src;
    img.decode().then(() => live && setReady(true), () => {});
    return () => {
      live = false;
    };
  }, [near, src, still]);

  useTurn(ref, "follow", (u) => {
    const f = Math.round(u * (GRID * GRID - 1));
    if (ref.current) ref.current.style.backgroundPosition = `${((f % GRID) / (GRID - 1)) * 100}% ${(Math.floor(f / GRID) / (GRID - 1)) * 100}%`;
  }, ready, 0.12, 0.88);

  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[30%] block aspect-[5/4] -translate-y-[30%]">
      <Image src={`${PRODUCTS}/${name}/08.webp`} alt="" fill sizes={sizes} className="object-cover" />
      <span ref={ref} className={cx("absolute inset-0 bg-no-repeat", ready ? "opacity-100" : "opacity-0")} style={{ backgroundImage: ready ? `url(${src})` : undefined, backgroundSize: `${GRID * 100}% ${GRID * 100}%` }} />
    </span>
  );
}

/** Large piece, one picture per frame, painted on a canvas. */
export function Sequence({ name, frames = FRAMES, size, mode = "sway", span = [0, 1], className }: { name: ObjectName | ProductName | "build" | "word"; frames?: number; size: [number, number]; mode?: Mode; /** the stretch of its trip up the screen that plays the frames */ span?: [number, number]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const near = useNear(ref, "600px");
  const pics = useRef<(HTMLImageElement | undefined)[]>([]);
  const want = useRef(0);
  const shown = useRef<HTMLImageElement | null>(null);
  const [ready, setReady] = useState(false);

  const show = (u: number) => {
    want.current = u;
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    // the closest frame that has arrived
    const at = Math.round(u * (frames - 1));
    let pic: HTMLImageElement | undefined;
    for (let d = 0; d < frames && !pic; d++) pic = pics.current[at - d] ?? pics.current[at + d];
    if (!pic || pic === shown.current) return;
    shown.current = pic;
    ctx.clearRect(0, 0, size[0], size[1]);
    ctx.drawImage(pic, 0, 0, size[0], size[1]);
  };
  const paint = useRef(show);
  useEffect(() => {
    paint.current = show;
  });

  useEffect(() => {
    if (!near) return;
    let live = true;
    // Phones take every other frame: half the download, and the eye fills in the rest.
    const step = window.innerWidth < 768 && frames > 24 ? 2 : 1;
    const list = Array.from({ length: frames }, (_, i) => i).filter((i) => i % step === 0 || i === frames - 1);
    // Coarse frames first, so it can already turn while the rest arrive.
    const order = [...list.filter((_, i) => i % 5 === 0), ...list.filter((_, i) => i % 5 !== 0)];
    const next = async () => {
      for (let i = order.shift(); live && i !== undefined; i = order.shift()) {
        const img = new window.Image();
        img.fetchPriority = "low";
        img.src = `${name in SHOTS ? PRODUCTS : BASE}/${name}/${String(i).padStart(2, "0")}.webp`;
        try {
          await img.decode();
        } catch {
          continue;
        }
        if (!live) return;
        pics.current[i] = img;
        paint.current(want.current);
        setReady(true);
      }
    };
    for (let k = 0; k < 4; k++) next();
    return () => {
      live = false;
      pics.current = [];
      shown.current = null;
    };
  }, [near, name, frames]);

  useTurn(ref, mode, show, ready, span[0], span[1]);

  return (
    <canvas
      ref={ref}
      width={size[0]}
      height={size[1]}
      aria-hidden="true"
      className={cx("block transition-opacity duration-700", ready ? "opacity-100" : "opacity-0", mode === "sway" && "cursor-grab touch-pan-y active:cursor-grabbing", className)}
      style={{ aspectRatio: `${size[0]} / ${size[1]}` }}
    />
  );
}
