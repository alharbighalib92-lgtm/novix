import type { Metadata } from "next";
import { Suspense } from "react";
import { ServicesIndex } from "./services-index";

export const metadata: Metadata = { title: "Services" };
export default function Page() {
  return (
    <Suspense>
      <ServicesIndex />
    </Suspense>
  );
}
