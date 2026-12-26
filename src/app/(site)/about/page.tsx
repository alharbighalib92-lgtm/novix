import type { Metadata } from "next";
import { page } from "@/lib/seo";
import { About } from "./about";
export const metadata: Metadata = page("/about", "من نحن", "About us", "تعرّف على NOVIX: استوديو رقمي في السعودية يصمم ويطور المواقع والمتاجر والتطبيقات والهويات البصرية.");
export default function Page() {
  return <About />;
}
