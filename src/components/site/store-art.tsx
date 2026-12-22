import type { Platform } from "@/lib/types";
import { cx } from "@/lib/format";
import { PlatformLogo } from "./platform-logo";

/** Salla, Zid and Shopify: the platform's logo tile lifted off the NOVIX night sky. Fills its parent. */
export function StoreArt({ platform, large = false }: { platform: Platform; large?: boolean }) {
  const tile = large ? "h-[128px] w-[128px] rounded-[38px]" : "h-[84px] w-[84px] rounded-[26px]";
  return (
    <div aria-hidden="true" className="absolute inset-0 bg-black">
      <span className="absolute -start-10 -top-16 h-56 w-56 rounded-full bg-[#8b5cff] opacity-80 blur-[60px] transition-transform duration-700 group-hover:translate-x-6 group-hover:translate-y-4" />
      <span className="absolute -bottom-24 -end-10 h-60 w-60 rounded-full bg-[#3b1aa8] opacity-70 blur-[70px] transition-transform duration-700 group-hover:-translate-x-6" />
      <span
        className="absolute inset-0 opacity-[.18] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
        style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "26px 26px" }}
      />
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform duration-500 ease-out group-hover:-translate-y-[58%] group-hover:scale-[1.06]">
        <span className={cx("absolute inset-0 translate-y-5 scale-90 bg-black/50 blur-xl", tile)} />
        <PlatformLogo platform={platform} decorative className={cx("relative shadow-2xl ring-1 ring-white/25", tile)} />
      </div>
    </div>
  );
}
