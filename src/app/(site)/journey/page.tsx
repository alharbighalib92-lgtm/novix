import type { Metadata } from "next";
import { Journeys } from "@/components/site/journeys";

export const metadata: Metadata = {
  title: "How we build your project",
  description: "Watch, step by step, how NOVIX builds a store on Salla, Zid or Shopify, or a brand identity.",
};

export default function Page() {
  return <Journeys headingId="journey-page-h" />;
}
