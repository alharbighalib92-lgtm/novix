import { seedServices } from "@/lib/seed";
import { ServiceDetail } from "./service-detail";

export function generateStaticParams() {
  return seedServices.map((s) => ({ slug: s.slug }));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ServiceDetail slug={slug} />;
}
