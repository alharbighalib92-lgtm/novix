"use client";

import { useSyncExternalStore } from "react";
import { Devices } from "../three";
import type { Project } from "@/lib/types";
import { cx } from "@/lib/format";
import { useT } from "@/lib/use-t";

const NARROW = "(max-width: 767px)";
function subscribe(cb: () => void) {
  const m = window.matchMedia(NARROW);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
export function useNarrow() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
}

/** The project's own colour with its real site floating on a 3D laptop and phone. */
export function ProjectStage({ project, className, compact = false }: { project: Project; className?: string; compact?: boolean }) {
  const { p } = useT();
  const narrow = useNarrow();
  const layout = narrow ? "tall" : compact ? "mid" : "wide";
  const c = project.colors;
  if (!project.shots) return null;
  return (
    <div
      className={cx("relative overflow-hidden", className)}
      style={{ background: `radial-gradient(120% 90% at 50% 0%, ${c.soft}, ${c.bg} 65%)` }}
    >
      <Devices
        key={layout}
        desktop={project.shots.desktop}
        mobile={project.shots.mobile}
        layout={layout}
        label={`${project.client}: ${p(project.title)}`}
        className="!absolute inset-0"
      />
    </div>
  );
}
