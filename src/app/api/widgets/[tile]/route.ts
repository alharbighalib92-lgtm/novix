import { PHONE_SIZES, PHONE_TILES } from "@/lib/phone-code";
import { phoneWidgets } from "@/server/phone";
import { drawTile } from "@/server/phone-tiles";

/** One of the owner's widgets as a picture for the iPhone. The private key comes in the Authorization header. */
export async function GET(req: Request, { params }: { params: Promise<{ tile: string }> }) {
  const headers = { "Cache-Control": "private, no-store" };
  const { tile } = await params;
  const q = new URL(req.url).searchParams;
  const lang = q.get("lang") === "en" ? "en" : "ar";
  const id = PHONE_TILES.find((t) => t.id === tile)?.id;
  const size = PHONE_SIZES.find((s) => s === q.get("size")) ?? "medium";
  if (!id) return new Response("Not found", { status: 404, headers });
  const data = await phoneWidgets(req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "", lang);
  if (!data) return new Response("Disconnected", { status: 401, headers });
  return new Response(drawTile(id, size, lang, data), { headers: { ...headers, "Content-Type": "image/png", "X-Novix-Open": data[id === "map" ? "next" : id].href } });
}
