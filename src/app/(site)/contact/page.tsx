import type { Metadata } from "next";
import { page } from "@/lib/seo";
import { Contact } from "./contact";
export const metadata: Metadata = page("/contact", "تواصل معنا", "Contact us", "تواصل مع فريق NOVIX بالجوال أو البريد أو النموذج، وأخبرنا عن مشروعك.");
export default function Page() {
  return <Contact />;
}
