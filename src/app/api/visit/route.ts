import { currentUser } from "@/server/auth";
import { ensureSchema } from "@/server/db";
import { countVisit } from "@/server/stats";

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|monitor|curl|wget|python/i;

/** One opened page of the public site. Bots and the owner aren't counted. */
export async function POST(req: Request) {
  const done = new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  const agent = req.headers.get("user-agent") ?? "";
  const site = req.headers.get("sec-fetch-site");
  if (!agent || BOT.test(agent) || (site && site !== "same-origin")) return done;
  await ensureSchema();
  const me = await currentUser();
  if (me && (me.role === "admin" || me.pinPending)) return done;
  const ip = (req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "").split(",")[0].trim() || "local";
  await countVisit(ip, agent);
  return done;
}
