import { connection } from "next/server";
import { llmsText } from "@/lib/seo";
import { publicData } from "@/server/public";

export async function GET() {
  await connection();
  return new Response(llmsText((await publicData())?.services ?? []), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
