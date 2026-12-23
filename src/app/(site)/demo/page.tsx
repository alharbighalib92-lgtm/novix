import type { Metadata } from "next";
import { DemoIndex } from "./demo-index";

export const metadata: Metadata = { title: "Live demo" };
export default function Page() {
  return <DemoIndex />;
}
