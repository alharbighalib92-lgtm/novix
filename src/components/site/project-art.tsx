import type { Project } from "@/lib/types";

/** Abstract cover art for a project, drawn from its palette and motif. Placeholder until real screenshots are added. */
export function ProjectArt({ project, className }: { project: Project; className?: string }) {
  const [a, b, c] = project.palette;
  const id = project.id;
  return (
    <svg viewBox="0 0 400 300" className={className} role="img" aria-label={project.client} preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="300" fill={b} />
      {project.motif === "orbit" && (
        <g>
          <circle cx="250" cy="150" r="118" fill="none" stroke={a} strokeWidth="1.5" opacity="0.5" />
          <circle cx="250" cy="150" r="78" fill="none" stroke={c} strokeWidth="1.5" opacity="0.35" />
          <circle cx="250" cy="150" r="40" fill={a} />
          <circle cx="368" cy="150" r="10" fill={c} />
          <circle cx="172" cy="150" r="6" fill={a} />
        </g>
      )}
      {project.motif === "wave" && (
        <g fill="none" strokeWidth="2">
          {Array.from({ length: 9 }).map((_, i) => (
            <path
              key={i}
              d={`M-10 ${90 + i * 18} C 90 ${40 + i * 18}, 180 ${150 + i * 18}, 410 ${70 + i * 18}`}
              stroke={i === 4 ? c : a}
              opacity={i === 4 ? 1 : 0.18 + i * 0.05}
            />
          ))}
        </g>
      )}
      {project.motif === "grid" && (
        <g>
          {Array.from({ length: 6 }).map((_, r) =>
            Array.from({ length: 8 }).map((__, col) => (
              <rect
                key={`${r}-${col}`}
                x={30 + col * 44}
                y={30 + r * 42}
                width="34"
                height="32"
                rx="6"
                fill={(r * 8 + col) % 7 === 3 ? c : a}
                opacity={(r * 8 + col) % 7 === 3 ? 1 : 0.12 + ((r + col) % 4) * 0.08}
              />
            )),
          )}
        </g>
      )}
      {project.motif === "stack" && (
        <g>
          <defs>
            <clipPath id={`clip-${id}`}>
              <rect width="400" height="300" />
            </clipPath>
          </defs>
          <g clipPath={`url(#clip-${id})`}>
            <rect x="70" y="60" width="200" height="140" rx="18" fill={a} opacity="0.25" />
            <rect x="110" y="90" width="200" height="140" rx="18" fill={a} opacity="0.55" />
            <rect x="150" y="120" width="200" height="140" rx="18" fill={c} />
          </g>
        </g>
      )}
    </svg>
  );
}
