import type { Metadata } from "next";
import { seedServices } from "@/lib/seed";
import { page } from "@/lib/seo";
import { ServiceDetail } from "./service-detail";

export function generateStaticParams() {
  return seedServices.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = seedServices.find((x) => x.slug === slug);
  return s ? page(`/services/${slug}`, s.name.ar, s.name.en, s.description.ar) : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ServiceDetail slug={slug} />;
}
