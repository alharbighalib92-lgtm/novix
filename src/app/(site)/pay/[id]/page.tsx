import type { Metadata } from "next";
import { PayOrder } from "./pay-order";

export const metadata: Metadata = { title: "Payment", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PayOrder id={decodeURIComponent(id)} />;
}
