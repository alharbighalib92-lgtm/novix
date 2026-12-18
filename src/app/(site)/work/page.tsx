import type { Metadata } from "next";
import { Work } from "./work";
export const metadata: Metadata = { title: "Our work" };
export default function Page() {
  return <Work />;
}
