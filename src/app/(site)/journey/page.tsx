import type { Metadata } from "next";
import { page } from "@/lib/seo";
import { Journeys } from "@/components/site/journeys";

export const metadata: Metadata = page("/journey", "كيف نبني مشروعك", "How we build your project", "شاهد خطوة بخطوة كيف تبني NOVIX متجرك على سلة أو زد أو شوبيفاي، أو هويتك البصرية.");

export default function Page() {
  return <Journeys headingId="journey-page-h" />;
}
