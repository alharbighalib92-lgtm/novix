import { AdminOrder } from "./admin-order";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminOrder id={decodeURIComponent(id)} />;
}
