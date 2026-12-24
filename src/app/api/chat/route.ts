import { currentUser } from "@/server/auth";
import { db, listDocs } from "@/server/db";
import { visitorChat } from "@/server/site-chat";
import type { SiteChat } from "@/lib/types";

/** The visitor's own chat, or every chat for the dashboard with ?all=1. Open pages read it every few seconds. */
export async function GET(req: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const me = await currentUser();
  if (new URL(req.url).searchParams.get("all")) {
    if (me?.role !== "admin") return Response.json({ error: "forbidden" }, { status: 403, headers });
    return Response.json({ chats: await listDocs<SiteChat>(db(), "chat") }, { headers });
  }
  return Response.json({ chat: await visitorChat(me) }, { headers });
}
