import type { Metadata } from "next";
import { page } from "@/lib/seo";
import { Work } from "./work";
export const metadata: Metadata = page("/work", "أعمالنا", "Our work", "مشاريع نفذتها NOVIX، مع معاينة مباشرة لكل موقع.");
export default function Page() {
  return <Work />;
}
