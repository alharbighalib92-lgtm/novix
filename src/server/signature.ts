import { readSignature, type Signature } from "@/lib/signature";
import { db } from "./db";

const KEY = "owner_signature";

/** The signature the owner drew in the dashboard, for the certificates. Kept in the database only: the code is public. */
export async function ownerSignature(): Promise<Signature | null> {
  const r = await db().query("select value from meta where key = $1", [KEY]);
  return r.rows[0] ? readSignature(JSON.parse(r.rows[0].value)) : null;
}

export async function storeSignature(s: Signature | null) {
  if (!s) await db().query("delete from meta where key = $1", [KEY]);
  else await db().query("insert into meta(key, value) values ($1, $2) on conflict (key) do update set value = excluded.value", [KEY, JSON.stringify(s)]);
}
