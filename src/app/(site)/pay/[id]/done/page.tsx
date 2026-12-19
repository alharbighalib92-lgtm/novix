import type { Metadata } from "next";
import { PayResult } from "./pay-result";

export const metadata: Metadata = { title: "Payment", robots: { index: false } };

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  return <PayResult orderId={decodeURIComponent(id)} gatewayId={one(q.tap_id)} />;
}
