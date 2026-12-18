import type { Metadata } from "next";
import { Suspense } from "react";
import { Checkout } from "./checkout";

export const metadata: Metadata = { title: "New order" };

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap py-32 text-graphite">…</div>}>
      <Checkout />
    </Suspense>
  );
}
