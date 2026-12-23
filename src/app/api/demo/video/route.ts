import { lookUpVideo } from "@/server/video-link";

/** What a pasted TikTok or YouTube link points to, for the Dynamic Shorts model. */
export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get("url") ?? "";
  if (!url || url.length > 600) return Response.json({ error: "link" });
  return Response.json(await lookUpVideo(url), { headers: { "Cache-Control": "no-store" } });
}
