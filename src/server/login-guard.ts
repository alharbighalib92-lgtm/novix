import { createHash } from "node:crypto";
import { db } from "./db";
import { connection } from "./util";

/** Wrong passwords in a row for one email from one connection, and how long the wait after them is. */
const TRIES = 10;
const WAIT_MIN = 15;
/** Sign-ins for one email from everywhere, and from one connection for every email, in an hour: guesses spread over many of either. */
const EMAIL_AN_HOUR = 60;
const CONNECTION_AN_HOUR = 100;

/** Hashed, so neither the address nor the email is kept. */
const keyOf = (...of: string[]) => `login:${createHash("sha256").update([...of, process.env.DATABASE_URL ?? ""].join("|")).digest("hex").slice(0, 32)}`;

/** Counts one try and says when the count starts again. With `slide`, each try up to the last allowed one moves that moment. */
async function count(key: string, most: number, minutes: number, slide: boolean) {
  const at = Date.now();
  const r = await db().query(
    `insert into meta(key, value) values ($1, '1 ' || $3::text) on conflict (key) do update set value = case
       when split_part(meta.value, ' ', 2)::bigint <= $2 then '1 ' || $3::text
       else (split_part(meta.value, ' ', 1)::int + 1) || ' ' || case when $4 and split_part(meta.value, ' ', 1)::int < $5 then $3::text else split_part(meta.value, ' ', 2) end end
     returning split_part(value, ' ', 1)::int as n, split_part(value, ' ', 2) as until`,
    [key, at, String(at + minutes * 60_000), slide, most],
  );
  const n = r.rows[0].n as number;
  return { n, over: n > most, minutes: Math.max(1, Math.ceil((Number(r.rows[0].until) - at) / 60_000)) };
}

/**
 * Counts a sign-in before the password is checked, so guesses sent at the same moment each use one up.
 * The answer is the same whether or not the email has an account.
 */
export async function countSignIn(email: string): Promise<{ wait: number } | { last: boolean; wait: 0 }> {
  const ip = await connection();
  // Old counts are dropped now and then. The case keeps other rows' values from being read as numbers.
  if (Math.random() < 0.05) await db().query("delete from meta where case when key like 'login:%' then split_part(value, ' ', 2)::bigint <= $1 else false end", [Date.now()]);
  const mine = await count(keyOf("pair", email, ip), TRIES, WAIT_MIN, true);
  if (mine.over) return { wait: mine.minutes };
  for (const c of [await count(keyOf("ip", ip), CONNECTION_AN_HOUR, 60, false), await count(keyOf("email", email), EMAIL_AN_HOUR, 60, false)]) if (c.over) return { wait: c.minutes };
  return { last: mine.n >= TRIES, wait: 0 };
}

export const SIGN_IN_WAIT = WAIT_MIN;

/** After the right password: this connection starts again from zero. */
export const signedIn = async (email: string) => void (await db().query("delete from meta where key = $1", [keyOf("pair", email, await connection())]));

/** After a new password set with the emailed code: nobody's earlier guesses keep the owner of the account waiting. */
export const passwordRenewed = async (email: string) => void (await db().query("delete from meta where key = any($1)", [[keyOf("pair", email, await connection()), keyOf("email", email)]]));
