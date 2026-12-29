import type { Metadata } from "next";
import { searched } from "@/lib/seo";
import { Pricing } from "./pricing";
export const metadata: Metadata = searched(
  "/pricing",
  "أسعار تصميم المواقع والمتاجر والهوية البصرية | NOVIX",
  "كل باقات نوفكس بالريال السعودي وشاملة الضريبة: مواقع ومتاجر وتطبيقات وهوية بصرية وموشن جرافيكس، مع مدة التسليم وعدد التعديلات.",
);
export default function Page() {
  return <Pricing />;
}
