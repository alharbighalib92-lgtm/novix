import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { seedProjects, seedServices } from "@/lib/seed";
import { SITE } from "@/lib/seo";
import type { Service } from "@/lib/types";
import { db, ensureSchema, listDocs } from "@/server/db";

const PAGES = ["/", "/services", "/pricing", "/work", "/journey", "/shorts", "/about", "/contact", "/demo", "/terms", "/privacy", "/refund"];

/** The services on sale right now; the starting list if the database can't be reached. */
async function services(): Promise<Service[]> {
  try {
    await ensureSchema();
    return await listDocs<Service>(db(), "service");
  } catch {
    return seedServices;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const on = (await services()).filter((s) => s.active).sort((a, b) => a.sort - b.sort);
  return [...PAGES, ...on.map((s) => `/services/${s.slug}`), ...seedProjects.map((p) => `/work/${p.slug}`)].map((path) => ({ url: `${SITE}${path === "/" ? "" : path}` }));
}
