import { ArrowRight, ArrowUpRight } from "lucide-react";

export function ArrowIcon({ size = 18, up = false }: { size?: number; up?: boolean }) {
  const C = up ? ArrowUpRight : ArrowRight;
  return <C size={size} strokeWidth={1.8} className="flip-rtl" aria-hidden="true" />;
}
