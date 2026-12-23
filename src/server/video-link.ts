import { findUrl, isShortTikTok, isTikTokHost, parseVideoLink, type VideoLink } from "@/lib/video-link";

export type VideoLookup = { video: VideoLink; title?: string; poster?: string } | { error: "link" | "missing" | "offline" };

const POSTER = /^(?:i\.ytimg\.com|(?:[\w-]+\.)+tiktokcdn(?:-[a-z]+)?\.com)$/;
const get = (url: string) => fetch(url, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(5000) });

/** Follows a TikTok share link one step at a time, and never to a site that isn't TikTok. */
async function expand(u: URL): Promise<URL | null> {
  for (let i = 0; i < 4 && isShortTikTok(u); i++) {
    const to = (await get(u.href)).headers.get("location");
    if (!to) return null;
    u = new URL(to, u);
    if (u.protocol !== "https:" || !isTikTokHost(u.hostname)) return null;
  }
  return u;
}

/** The video behind a pasted link, with its own title and cover when the site gives them. */
export async function lookUpVideo(raw: string): Promise<VideoLookup> {
  const pasted = findUrl(raw);
  if (!pasted) return { error: "link" };
  let url: URL | null;
  try {
    url = await expand(pasted);
  } catch {
    return { error: "offline" };
  }
  const video = url && parseVideoLink(url);
  if (!video) return { error: isShortTikTok(pasted) ? "missing" : "link" };
  try {
    const r = await get(`https://www.${video.from.toLowerCase()}.com/oembed?format=json&url=${encodeURIComponent(video.page)}`);
    // Private, deleted, or closed to other sites: the player would only show an error.
    if ([400, 401, 403, 404].includes(r.status) && (video.from === "YouTube" || r.status !== 403)) return { error: "missing" };
    if (!r.ok) return { video };
    const d = (await r.json()) as { title?: unknown; thumbnail_url?: unknown };
    const poster = typeof d.thumbnail_url === "string" && URL.canParse(d.thumbnail_url) ? new URL(d.thumbnail_url) : null;
    return {
      video,
      title: typeof d.title === "string" ? d.title.trim().slice(0, 90) || undefined : undefined,
      poster: poster?.protocol === "https:" && POSTER.test(poster.hostname) ? poster.href : undefined,
    };
  } catch {
    return { video };
  }
}
