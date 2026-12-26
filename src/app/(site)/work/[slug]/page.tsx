import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { page } from "@/lib/seo";
import { seedProjects } from "@/lib/seed";
import { ProjectDetail } from "./project-detail";

export function generateStaticParams() {
  return seedProjects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const pr = seedProjects.find((p) => p.slug === slug);
  return pr ? page(`/work/${slug}`, pr.title.ar, pr.title.en, pr.summary.ar) : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!seedProjects.some((p) => p.slug === slug)) notFound();
  return <ProjectDetail slug={slug} />;
}
