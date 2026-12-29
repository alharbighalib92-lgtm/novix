import type { Metadata } from "next";
import { PayResult } from "./pay-result";

export const metadata: Metadata = { title: "Payment", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PayResult orderId={decodeURIComponent(id)} />;
}
