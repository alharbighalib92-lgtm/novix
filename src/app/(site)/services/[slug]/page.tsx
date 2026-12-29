import type { Metadata } from "next";
import { seedServices } from "@/lib/seed";
import { jsonLd, page, searched, SERVICE_SEO, serviceLd } from "@/lib/seo";
import { publicData } from "@/server/public";
import { ServiceDetail } from "./service-detail";

export function generateStaticParams() {
  return seedServices.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = seedServices.find((x) => x.slug === slug);
  if (!s) return {};
  const seo = SERVICE_SEO[slug];
  const description = seo?.description ?? s.description.ar;
  return seo?.title ? searched(`/services/${slug}`, seo.title, description) : page(`/services/${slug}`, s.name.ar, s.name.en, description);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = (await publicData())?.services.find((x) => x.slug === slug);
  return (
    <>
      {s && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(serviceLd(s))} />}
      <ServiceDetail slug={slug} />
    </>
  );
}
