import type { Metadata } from "next";

/** Where the site lives. Set SITE_URL when it moves to its own domain. */
export const SITE = (process.env.SITE_URL || "https://novix-sa.vercel.app").replace(/\/$/, "");

/** A page's own title, description and address for search engines. The site opens in Arabic, so Arabic comes first. */
export const page = (path: string, ar: string, en: string, description: string): Metadata => ({
  title: `${ar} | ${en}`,
  description,
  alternates: { canonical: path },
});
