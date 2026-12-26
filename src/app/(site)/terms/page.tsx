import type { Metadata } from "next";
import { page } from "@/lib/seo";
import { LegalPage } from "@/components/site/legal-page";
export const metadata: Metadata = page("/terms", "الشروط والأحكام", "Terms of service", "شروط طلب خدمات NOVIX: الأسعار والدفع والتسليم والتعديلات والملكية.");
export default function Page() {
  return <LegalPage slug="terms" />;
}
