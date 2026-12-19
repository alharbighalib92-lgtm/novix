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
  /** An admin who has signed in but not yet entered the dashboard PIN. Until then they act as a client. */
  pinPending?: boolean;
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

/** Admin rights need the dashboard PIN on this session; until then an admin acts as a client. */
export const withPin = (u: SessionUser, pinOk: boolean): SessionUser =>
  u.role === "admin" && !pinOk ? { ...u, role: "client", pinPending: true } : u;

export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  await ensureSchema();
  const r = await db().query(
    `select u.*, s.pin_ok from sessions s join users u on u.id = s.user_id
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
  return withPin(rowToUser(row), row.pin_ok === true);
}

/* ---------------- dashboard PIN ---------------- */

const PIN_KEY = "admin_pin";
const DEFAULT_PIN = "2011";
export const isPinFormat = (pin: string) => /^\d{4,8}$/.test(pin);

/** Checks the dashboard PIN. Until the owner changes it, the PIN is 2011. */
export async function checkAdminPin(pin: string): Promise<boolean> {
  if (!isPinFormat(pin)) return false;
  const r = await db().query("select value from meta where key = $1", [PIN_KEY]);
  const stored = r.rows[0]?.value as string | undefined;
  if (stored) return verifyPassword(pin, stored);
  const a = Buffer.from(pin.padEnd(8));
  const b = Buffer.from(DEFAULT_PIN.padEnd(8));
  return timingSafeEqual(a, b);
}

/** Saves a new PIN and asks every other admin session to enter it again. */
export async function saveAdminPin(pin: string) {
  const hash = await hashPassword(pin);
  const token = (await cookies()).get(COOKIE)?.value ?? "";
  await db().query(
    "insert into meta(key, value) values ($1, $2) on conflict (key) do update set value = excluded.value",
    [PIN_KEY, hash],
  );
  await db().query("update sessions set pin_ok = false where token_hash <> $1", [sha(token)]);
}

/** Marks this browser's session as having passed the PIN step. */
export async function passPin() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (token) await db().query("update sessions set pin_ok = true where token_hash = $1", [sha(token)]);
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
