export interface VideoLink { embed: string; from: "TikTok" | "YouTube"; id: string; page: string }

const SHORT = /^(?:vm|vt)\.tiktok\.com$/;
export const isTikTokHost = (h: string) => /^(?:(?:www|m|vm|vt)\.)?tiktok\.com$/.test(h);

/** The address inside what was pasted: apps often copy a sentence with the link in it. */
export function findUrl(raw: string): URL | null {
  const text = raw.trim();
  const found = text.match(/https?:\/\/[^\s<>"']+/i)?.[0] ?? (/\s/.test(text) ? null : `https://${text}`);
  try {
    const u = new URL(found ?? "");
    u.protocol = "https:";
    return u;
  } catch {
    return null;
  }
}

/** A TikTok share link: it holds no video number until TikTok forwards it. */
export const isShortTikTok = (u: URL) => SHORT.test(u.hostname) || (isTikTokHost(u.hostname) && u.pathname.startsWith("/t/"));

/** The player address for a TikTok or YouTube video, or null when it isn't one we can play. */
export function parseVideoLink(u: URL): VideoLink | null {
  const host = u.hostname.replace(/^(www|m)\./, "");
  if (host === "youtube.com" || host === "youtu.be") {
    const id = host === "youtu.be" ? u.pathname.slice(1).split("/")[0] : (u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1] ?? u.searchParams.get("v") ?? "");
    return /^[\w-]{11}$/.test(id) ? { id, from: "YouTube", page: `https://www.youtube.com/watch?v=${id}`, embed: `https://www.youtube.com/embed/${id}?playsinline=1&rel=0&autoplay=1&mute=1` } : null;
  }
  if (host === "tiktok.com") {
    const id = u.pathname.match(/\/(?:video|v)\/(\d{15,22})/)?.[1];
    const user = u.pathname.match(/^\/(@[\w.-]+)\//)?.[1] ?? "@tiktok";
    return id ? { id, from: "TikTok", page: `https://www.tiktok.com/${user}/video/${id}`, embed: `https://www.tiktok.com/player/v1/${id}?autoplay=1&muted=1` } : null;
  }
  return null;
}
