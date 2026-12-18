import type { Metadata } from "next";
import { ServicesIndex } from "./services-index";

export const metadata: Metadata = { title: "Services" };
export default function Page() {
  return <ServicesIndex />;
}
