import { Globe, ShoppingBag, Sparkles, Workflow, LayoutTemplate, PenTool, Rocket, Wrench, Puzzle, Clapperboard, Smartphone, type LucideProps } from "lucide-react";
import type { IconName } from "@/lib/types";

const map = {
  globe: Globe,
  cart: ShoppingBag,
  sparkles: Sparkles,
  workflow: Workflow,
  layout: LayoutTemplate,
  pen: PenTool,
  rocket: Rocket,
  wrench: Wrench,
  puzzle: Puzzle,
  film: Clapperboard,
  phone: Smartphone,
} satisfies Record<IconName, React.ComponentType<LucideProps>>;

export const ICON_NAMES = Object.keys(map) as IconName[];

export function ServiceIcon({ name, ...rest }: { name: IconName } & LucideProps) {
  const C = map[name] ?? Globe;
  return <C strokeWidth={1.6} {...rest} />;
}
