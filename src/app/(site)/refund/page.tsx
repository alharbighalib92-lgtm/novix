import type { Metadata } from "next";
import { page } from "@/lib/seo";
import { LegalPage } from "@/components/site/legal-page";
export const metadata: Metadata = page("/refund", "سياسة الاسترجاع", "Refund policy", "متى يحق لك استرجاع المبلغ عند NOVIX، وكيف ومتى يوصلك.");
export default function Page() {
  return <LegalPage slug="refund" />;
}
