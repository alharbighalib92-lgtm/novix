import { createHash, randomBytes, scrypt as _scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { db, ensureSchema } from "./db";
import type { Role } from "@/lib/types";

const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

const COOKIE = "nvx_session";
const DAYS = 30;

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  role: Role;
  createdAt: string;
}

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 64);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(pw: string, stored: string) {
  const [alg, s, k] = stored.split("$");
  if (alg !== "scrypt" || !s || !k) return false;
  const want = Buffer.from(k, "base64");
  const got = await scrypt(pw, Buffer.from(s, "base64"), want.length);
  return timingSafeEqual(want, got);
}

const sha = (t: string) => createHash("sha256").update(t).digest("hex");

/** Emails listed in ADMIN_EMAILS (comma separated) get the admin role. */
export function roleFor(email: string): Role {
  const admins = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.toLowerCase()) ? "admin" : "client";
}

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + DAYS * 864e5);
  await db().query("insert into sessions(token_hash, user_id, expires_at) values ($1, $2, $3)", [sha(token), userId, expires]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db().query("delete from sessions where token_hash = $1", [sha(token)]);
  jar.delete(COOKIE);
}

export const rowToUser = (r: Record<string, unknown>): SessionUser => ({
  id: r.id as string,
  name: r.name as string,
  email: r.email as string,
  phone: (r.phone as string) ?? undefined,
  company: (r.company as string) ?? undefined,
  role: r.role as Role,
  createdAt: new Date(r.created_at as string).toISOString(),
});

export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  await ensureSchema();
  const r = await db().query(
    `select u.* from sessions s join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [sha(token)],
  );
  const row = r.rows[0];
  if (!row) return null;
  // ADMIN_EMAILS is the source of truth: an email added there later gets admin rights on its next request.
  if (roleFor(row.email) === "admin" && row.role !== "admin") {
    await db().query("update users set role = 'admin' where id = $1", [row.id]);
    row.role = "admin";
  }
  return rowToUser(row);
}

export async function requireUser() {
  const u = await currentUser();
  if (!u) throw new Error("Unauthorized");
  return u;
}

export async function requireAdmin() {
  const u = await requireUser();
  if (u.role !== "admin") throw new Error("Forbidden");
  return u;
}
