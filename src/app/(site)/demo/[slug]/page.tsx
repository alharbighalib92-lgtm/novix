import type { Metadata } from "next";
import { Suspense } from "react";
import { seedServices } from "@/lib/seed";
import { DemoStage } from "./demo-stage";

export const metadata: Metadata = { title: "Live demo" };

export function generateStaticParams() {
  return seedServices.map((s) => ({ slug: s.slug }));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense>
      <DemoStage slug={slug} />
    </Suspense>
  );
}
