import Image from "next/image";
import type { Platform } from "@/lib/types";
import { cx } from "@/lib/format";

/** Platform logos as supplied by the client (used to show which platform a store is built on). */
const LOGO: Record<Platform, { src: string; w: number; h: number; fill?: boolean; alt: string }> = {
  salla: { src: "/brands/salla.png", w: 588, h: 330, alt: "Salla" },
  zid: { src: "/brands/zid.jpg", w: 200, h: 200, fill: true, alt: "Zid" },
  shopify: { src: "/brands/shopify.png", w: 447, h: 447, alt: "Shopify" },
};

export function PlatformLogo({ platform, className, decorative = false }: { platform: Platform; className?: string; decorative?: boolean }) {
  const l = LOGO[platform];
  return (
    <span className={cx("grid shrink-0 place-items-center overflow-hidden bg-white", className)}>
      <Image
        src={l.src}
        width={l.w}
        height={l.h}
        alt={decorative ? "" : l.alt}
        className={l.fill ? "h-full w-full object-cover" : platform === "salla" ? "h-auto w-[82%]" : "h-auto w-[74%]"}
      />
    </span>
  );
}

/** Store pictures: `wide` fills the section, `card` shows the product up close. */
export const PRODUCT_ART: Record<Platform | "custom", { wide: string; card: string }> = {
  salla: { wide: "/3d/v2/salla-wide.jpg", card: "/3d/v2/salla/08.webp" },
  zid: { wide: "/3d/v2/zid-wide.jpg", card: "/3d/v2/zid/08.webp" },
  shopify: { wide: "/3d/v2/shopify-wide.jpg", card: "/3d/v2/shopify/08.webp" },
  custom: { wide: "/3d/v2/custom-wide.jpg", card: "/3d/v2/ecommerce-development/08.webp" },
};
