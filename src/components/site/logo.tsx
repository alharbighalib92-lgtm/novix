import { cx } from "@/lib/format";

/** NOVIX wordmark. The X is drawn as two strokes: one ink, one violet — design crossing technology. */
export function Logo({ className, inverse = false }: { className?: string; inverse?: boolean }) {
  const ink = inverse ? "#ffffff" : "#000000";
  return (
    <span className={cx("inline-flex items-center gap-[0.12em] font-[family-name:var(--font-unbounded)] font-semibold tracking-[-0.04em] leading-none", className)} dir="ltr">
      <span style={{ color: ink }}>NOVI</span>
      <svg viewBox="0 0 24 24" className="h-[0.78em] w-[0.78em]" aria-hidden="true">
        <path d="M3 3 L21 21" stroke={ink} strokeWidth="4.2" strokeLinecap="square" />
        <path d="M21 3 L3 21" stroke="#6B2CF5" strokeWidth="4.2" strokeLinecap="square" />
      </svg>
      <span className="sr-only">X</span>
    </span>
  );
}

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M3 3 L21 21" stroke="currentColor" strokeWidth="4.2" strokeLinecap="square" />
      <path d="M21 3 L3 21" stroke="#6B2CF5" strokeWidth="4.2" strokeLinecap="square" />
    </svg>
  );
}
