export function PageHead({ title, lead, children }: { title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <section className="wrap pt-16 pb-12 md:pt-24 md:pb-16">
      <h1 className="display max-w-4xl text-[clamp(44px,6.4vw,92px)] font-semibold">{title}</h1>
      {lead && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-graphite md:text-xl">{lead}</p>}
      {children}
    </section>
  );
}
