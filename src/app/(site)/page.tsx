import type { Metadata } from "next";
import { searched } from "@/lib/seo";
import { Home } from "./home";

export const metadata: Metadata = searched(
  "/",
  "نوفكس NOVIX | تصميم مواقع ومتاجر إلكترونية في السعودية",
  "نصمم ونطور المواقع والمتاجر الإلكترونية والهوية البصرية والتطبيقات بأسعار واضحة بالريال. اختر باقتك، ادفع أونلاين، وتابع مشروعك خطوة بخطوة.",
);

export default function Page() {
  return <Home />;
}
