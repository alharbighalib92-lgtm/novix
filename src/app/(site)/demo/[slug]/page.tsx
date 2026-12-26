import type { Metadata } from "next";
import { Suspense } from "react";
import { seedServices } from "@/lib/seed";
import { page } from "@/lib/seo";
import { DemoStage } from "./demo-stage";

export function generateStaticParams() {
  return seedServices.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = seedServices.find((x) => x.slug === slug);
  return s ? page(`/demo/${slug}`, `تجربة حية: ${s.name.ar}`, `${s.name.en} live demo`, `جرّب نموذجاً حياً من خدمة ${s.name.ar} عند NOVIX قبل ما تطلب.`) : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense>
      <DemoStage slug={slug} />
    </Suspense>
  );
}
