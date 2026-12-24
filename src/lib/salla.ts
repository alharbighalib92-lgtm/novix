import type { L, Package } from "./types";

/** The owner's rule: only the top Salla package comes with a Salla Pro plan, for one month. The others run on the customer's own plan. */
export const SALLA_PRO_PACKAGE = "svc-salla-x";

const OWN_PLAN: L = { ar: "على اشتراكك أنت في سلة", en: "Runs on your own Salla plan" };
const PRO_MONTH: L = { ar: "اشتراك سلة برو لمدة شهر ضمن السعر", en: "One month of Salla Pro included" };

const LINES: Record<string, L> = { "svc-salla-s": OWN_PLAN, "svc-salla-g": OWN_PLAN, [SALLA_PRO_PACKAGE]: PRO_MONTH };

/** Puts the line about the Salla plan first in a package's list. */
export function withSallaPlan(k: Package): Package {
  const line = LINES[k.id];
  if (!line || k.features.ar.includes(line.ar)) return k;
  return { ...k, features: { ar: [line.ar, ...k.features.ar], en: [line.en, ...k.features.en] } };
}
