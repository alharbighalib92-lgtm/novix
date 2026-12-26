import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { page } from "@/lib/seo";
import { ShortsFeed } from "./feed";
import { listShorts } from "@/server/shorts";
import { SHORTS } from "@/lib/shorts";
import type { ShortItem } from "@/lib/types";

export const metadata: Metadata = page("/shorts", "شورتس", "Shorts", "فيديوهات NOVIX القصيرة: أعمالنا، عروضنا، وكيف نشتغل.");

export const viewport: Viewport = { themeColor: "#000000" };

/** The built-in list, used only if the database can't be reached. */
const fallback = (): ShortItem[] =>
  SHORTS.map((s, i) => ({ ...s, src: `/shorts/${s.id}.mp4`, poster: `/shorts/${s.id}.jpg`, hidden: false, order: i, createdAt: "" }));

export default async function ShortsPage() {
  await connection();
  const items = await listShorts(false).catch(() => fallback());
  return <ShortsFeed items={items} />;
}
