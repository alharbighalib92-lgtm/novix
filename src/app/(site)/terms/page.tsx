import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
export const metadata: Metadata = { title: "الشروط والأحكام | Terms of service" };
export default function Page() {
  return <LegalPage slug="terms" />;
}
