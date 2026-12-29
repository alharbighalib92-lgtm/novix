import { createHash, randomBytes } from "node:crypto";
import { dashboardWidgets, type DashboardWidgets } from "@/components/widgets/dashboard";
import type { Locale, Order, Payment, Wallet } from "@/lib/types";
import { roleFor, rowToUser } from "./auth";
import { db, ensureSchema, listDocs } from "./db";
import { shownOnly } from "./held";

/** Only the hash of a key is stored, one key per dashboard account. */
const KEY = "phone-widgets:";
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export async function newPhoneKey(userId: string): Promise<string> {
  await ensureSchema();
  const key = "nvxw_" + randomBytes(32).toString("base64url");
  await db().query("insert into meta(key, value) values ($1, $2) on conflict (key) do update set value = excluded.value", [KEY + userId, sha(key)]);
  return key;
}
export async function dropPhoneKey(userId: string) {
  await db().query("delete from meta where key = $1", [KEY + userId]);
}
export async function hasPhoneKey(userId: string) {
  return !!(await db().query("select 1 from meta where key = $1", [KEY + userId])).rowCount;
}

/** The dashboard's widgets for the phone holding `key`, or null when the key no longer opens anything. */
export async function phoneWidgets(key: string, locale: Locale): Promise<DashboardWidgets | null> {
  if (!/^nvxw_[\w-]{43}$/.test(key)) return null;
  await ensureSchema();
  const q = db();
  const owner = await q.query("select u.email from meta m join users u on m.key = $1 || u.id where m.value = $2", [KEY, sha(key)]);
  if (!owner.rows[0] || roleFor(owner.rows[0].email) !== "admin") return null;
  const [users, orders, payments, wallets] = await Promise.all([
    q.query("select * from users").then((r) => r.rows.map(rowToUser)),
    listDocs<Order>(q, "order"),
    listDocs<Payment>(q, "payment"),
    listDocs<Wallet>(q, "wallet"),
  ]);
  // Days and months are Riyadh's (UTC+3 all year), whatever the server's own time zone is.
  const riyadh = (ms: number) => new Date(ms + (180 + new Date(ms).getTimezoneOffset()) * 60_000);
  return dashboardWidgets({ users, ...shownOnly(orders, payments, true), wallets }, locale, riyadh(Date.now()), (iso) => riyadh(Date.parse(iso)));
}
