import type { Metadata } from "next";
import { page } from "@/lib/seo";
import { LegalPage } from "@/components/site/legal-page";
export const metadata: Metadata = page("/privacy", "سياسة الخصوصية", "Privacy policy", "كيف تجمع NOVIX بياناتك وتستخدمها وتحميها، وحقوقك عليها.");
export default function Page() {
  return <LegalPage slug="privacy" />;
}
