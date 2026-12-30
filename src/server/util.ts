import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { rowToUser } from "./auth";
import { db } from "./db";

/* Small helpers the server actions share. */

export const id = (p: string) => p + randomBytes(6).toString("hex");
export const now = () => new Date().toISOString();

export function str(v: unknown, max = 500, required = false): string {
  if (typeof v !== "string") {
    if (required) throw new Error("Invalid input");
    return "";
  }
  const s = v.trim().slice(0, max);
  if (required && !s) throw new Error("Invalid input");
  return s;
}
export const opt = (v: unknown, max = 200) => str(v, max) || undefined;
export const isEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 200;

/** True at most once per `minutes` for a key, so bursts of activity send one email. */
export async function mailGate(key: string, minutes: number) {
  const r = await db().query(
    `insert into meta(key, value) values ($1, $2)
     on conflict (key) do update set value = excluded.value where meta.value < $3 returning key`,
    [key, now(), new Date(Date.now() - minutes * 60_000).toISOString()],
  );
  return (r.rowCount ?? 0) > 0;
}

export async function userById(userId: string | null) {
  if (!userId) return null;
  const r = await db().query("select * from users where id = $1", [userId]);
  return r.rows[0] ? rowToUser(r.rows[0]) : null;
}

/** The visitor's address, as the host reports it. */
export async function connection() {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? h.get("x-real-ip") ?? "").split(",")[0].trim() || "local";
}

export async function siteOrigin() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
