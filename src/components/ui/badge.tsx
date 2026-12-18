import { cx } from "@/lib/format";

type Tone = "neutral" | "violet" | "ok" | "warn" | "bad" | "ink";
const tones: Record<Tone, string> = {
  neutral: "bg-mist text-graphite border-line",
  violet: "bg-lav text-violet-deep border-lav-2",
  ok: "bg-ok/8 text-ok border-ok/20",
  warn: "bg-warn/8 text-warn border-warn/20",
  bad: "bg-bad/8 text-bad border-bad/20",
  ink: "bg-ink text-paper border-ink",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-[12.5px] font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}
