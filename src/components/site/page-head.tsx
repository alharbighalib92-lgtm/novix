import { cx } from "@/lib/format";

export function PageHead({ title, lead, children, art }: { title: string; lead?: string; children?: React.ReactNode; art?: React.ReactNode }) {
  return (
    <section className={cx("wrap pt-16 pb-12 md:pt-24 md:pb-16", !!art && "grid items-center gap-6 lg:grid-cols-12 lg:gap-8")}>
      <div className={art ? "lg:col-span-8" : undefined}>
        <h1 className="display max-w-4xl text-[clamp(44px,6.4vw,92px)] font-semibold">{title}</h1>
        {lead && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-graphite md:text-xl">{lead}</p>}
        {children}
      </div>
      {art && <div className="-mx-4 h-[240px] sm:h-[300px] lg:col-span-4 lg:mx-0 lg:h-[380px]">{art}</div>}
    </section>
  );
}
