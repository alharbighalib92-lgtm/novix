import type { Metadata } from "next";
import { page } from "@/lib/seo";
import { DemoIndex } from "./demo-index";

export const metadata: Metadata = page("/demo", "تجربة حية", "Live demo", "جرّب نماذج حية من خدمات NOVIX قبل ما تطلب: متجر ومحفظة وتطبيق وهوية وروبوت محادثة.");
export default function Page() {
  return <DemoIndex />;
}
