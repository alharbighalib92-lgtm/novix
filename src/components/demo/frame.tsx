"use client";

import { useEffect, useRef, useState } from "react";
import { MotionConfig } from "motion/react";
import { cx } from "@/lib/format";

export type Device = "phone" | "desktop";
const SIZE = { phone: { w: 390, h: 780 }, desktop: { w: 1180, h: 740 } };

/**
 * The screen a demo runs on. A demo is laid out at a real device width and scaled down when there is less
 * room, so "desktop" shows the desktop layout even on a phone. On a phone, the phone view fills the width.
 */
export function Frame({ device, children }: { device: Device; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  const [tall, setTall] = useState(780);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      setRoom(e.contentRect.width);
      setTall(window.innerHeight);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { w, h: full } = SIZE[device];
  const native = device === "phone" && room > 0 && room < w + 24;
  // On a real phone the page around the demo stays in reach, so there is always somewhere to scroll from.
  const h = native ? Math.min(full, Math.max(540, tall * 0.76)) : full;
  const width = native ? room : w;
  const scale = room ? Math.min(1, room / width) : 0;
  const phone = device === "phone" && !native;
  return (
    <div ref={box} className="w-full" style={{ height: h * (scale || 1) + (phone ? 24 : 0) }}>
      {room > 0 && (
        <div className={cx("relative mx-auto", phone && "rounded-[52px] bg-black p-3")} style={{ width: width * scale + (phone ? 24 : 0), height: h * scale + (phone ? 24 : 0) }}>
          <div
            className={cx("@container relative isolate origin-top-left overflow-hidden bg-white text-black", phone ? "rounded-[40px]" : native ? "rounded-[24px]" : "rounded-[22px]", !phone && "ring-1 ring-black/12")}
            style={{ width, height: h, transform: scale < 1 ? `scale(${scale})` : undefined, position: "absolute", left: phone ? 12 : 0, top: phone ? 12 : 0 }}
          >
            <MotionConfig reducedMotion="user">{children}</MotionConfig>
          </div>
        </div>
      )}
    </div>
  );
}
