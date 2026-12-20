import type { Metadata, Viewport } from "next";
import { ShortsFeed } from "./feed";

export const metadata: Metadata = {
  title: "Shorts · NOVIX",
  description: "فيديوهات NOVIX القصيرة: أعمالنا، عروضنا، وكيف نشتغل.",
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function ShortsPage() {
  return <ShortsFeed />;
}
