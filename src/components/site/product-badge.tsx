"use client";

import { Crown, Flame, Sparkles, Star, Zap } from "lucide-react";
import type { BadgeIcon, ProductBadge as Badge } from "@/lib/types";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";

const ICONS: Record<Exclude<BadgeIcon, "none">, typeof Flame> = { flame: Flame, star: Star, crown: Crown, bolt: Zap, sparkle: Sparkles };

/** The text in the visitor's language, or the other one when only one was written. */
export const badgeText = (b: Badge | undefined, locale: "ar" | "en") => (b ? (b.text[locale] || b.text[locale === "ar" ? "en" : "ar"]).trim() : "");

/**
 * The owner's label on a product: a sticker cut out of the card, with a light that passes over it now and then.
 * `still` turns the light off (the dashboard's list).
 */
export function ProductBadge({ badge, className, still }: { badge: Badge; className?: string; still?: boolean }) {
  const { locale } = useT();
  const text = badgeText(badge, locale);
  if (!text) return null;
  const Icon = badge.icon === "none" ? null : ICONS[badge.icon];
  return (
    <span data-look={badge.look} className={cx("pbadge", still && "pbadge-still", className)}>
      {Icon && (
        <span className="pbadge-icon" aria-hidden="true">
          <Icon size={13} strokeWidth={2.4} fill={badge.icon === "star" || badge.icon === "crown" || badge.icon === "bolt" ? "currentColor" : "none"} />
        </span>
      )}
      <span className="truncate py-2">{text}</span>
    </span>
  );
}
