import { ButtonLink } from "../ui/button";

export function Empty({ title, body, cta, href, icon }: { title: string; body: string; cta?: string; href?: string; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start rounded-[var(--radius-card)] border border-dashed border-line p-10">
      {icon && <span className="mb-5 text-violet">{icon}</span>}
      <h2 className="text-[20px] font-semibold">{title}</h2>
      <p className="mt-2 max-w-md text-graphite">{body}</p>
      {cta && href && <ButtonLink href={href} className="mt-6">{cta}</ButtonLink>}
    </div>
  );
}
