import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { seedProjects } from "@/lib/seed";
import { FullPreview } from "./full-preview";

export function generateStaticParams() {
  return seedProjects.filter((p) => p.live).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const pr = seedProjects.find((p) => p.slug === slug);
  return pr ? { title: `${pr.client} preview`, robots: { index: false } } : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!seedProjects.some((p) => p.slug === slug && p.live)) notFound();
  return <FullPreview slug={slug} />;
}
