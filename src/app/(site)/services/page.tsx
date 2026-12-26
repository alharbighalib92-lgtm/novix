import type { Metadata } from "next";
import { page } from "@/lib/seo";
import { Suspense } from "react";
import { ServicesIndex } from "./services-index";

export const metadata: Metadata = page("/services", "خدماتنا", "Services", "كل خدمات NOVIX: مواقع ومتاجر وتطبيقات وهوية بصرية وموشن جرافيكس وذكاء اصطناعي. اختر باقتك واطلب أونلاين.");
export default function Page() {
  return (
    <Suspense>
      <ServicesIndex />
    </Suspense>
  );
}
