import type { Metadata } from "next";
import { page } from "@/lib/seo";
import { Pricing } from "./pricing";
export const metadata: Metadata = page("/pricing", "الأسعار", "Pricing", "أسعار باقات NOVIX للمواقع والمتاجر والتطبيقات والهوية البصرية والموشن جرافيكس، واضحة وشاملة الضريبة.");
export default function Page() {
  return <Pricing />;
}
