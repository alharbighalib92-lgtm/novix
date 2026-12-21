import { Pool, type PoolClient } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { seedAddons, seedCoupons, seedServices } from "@/lib/seed";

let pool: Pool | null = null;

/** One pool per function instance; Fluid compute shares it across concurrent requests. */
export function db(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 5000 });
    attachDatabasePool(pool);
  }
  return pool;
}

const SCHEMA = `
create table if not exists users (
  id text primary key,
  email text not null unique,
  name text not null,
  phone text,
  company text,
  role text not null default 'client',
  password_hash text not null,
  created_at timestamptz not null default now()
);
create table if not exists sessions (
  token_hash text primary key,
  user_id text not null references users(id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists sessions_user on sessions(user_id);
alter table sessions add column if not exists pin_ok boolean not null default false;
create table if not exists docs (
  kind text not null,
  id text not null,
  owner_id text,
  data jsonb not null,
  created_at timestamptz not null default now(),
  primary key (kind, id)
);
create index if not exists docs_owner on docs(kind, owner_id);
create table if not exists meta (key text primary key, value text not null);
create table if not exists file_data (id text primary key, data bytea not null);
create sequence if not exists order_seq start 260145;
create table if not exists short_chunks (short_id text not null, idx int not null, data bytea not null, primary key (short_id, idx));
`;

let ready: Promise<void> | null = null;

/** Creates tables and the starting catalogue once per database; safe to call on every request. */
export function ensureSchema(): Promise<void> {
  ready ??= tx(async (c) => {
    await c.query("select pg_advisory_xact_lock(724411)");
    await c.query(SCHEMA);
    const first = await c.query("insert into meta(key, value) values ('seeded', '1') on conflict do nothing returning key");
    if (first.rowCount) {
      for (const s of seedServices) await putDoc(c, "service", s.id, null, s);
      for (const a of seedAddons) await putDoc(c, "addon", a.id, null, a);
      for (const k of seedCoupons) await putDoc(c, "coupon", k.id, null, { ...k, uses: 0 });
    }
  }).catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await db().connect();
  try {
    await c.query("begin");
    const out = await fn(c);
    await c.query("commit");
    return out;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

type Q = Pick<PoolClient, "query">;

export type Kind = "service" | "addon" | "coupon" | "order" | "payment" | "notice" | "inquiry" | "file" | "wallet" | "short";

export async function listDocs<T>(q: Q, kind: Kind, ownerId?: string | null): Promise<T[]> {
  const r =
    ownerId === undefined
      ? await q.query("select data from docs where kind = $1 order by created_at desc", [kind])
      : await q.query("select data from docs where kind = $1 and (owner_id = $2 or ($3 and owner_id is null)) order by created_at desc", [kind, ownerId, kind === "notice"]);
  return r.rows.map((x) => x.data as T);
}

export async function getDoc<T>(q: Q, kind: Kind, id: string, lock = false): Promise<T | null> {
  const r = await q.query(`select data from docs where kind = $1 and id = $2${lock ? " for update" : ""}`, [kind, id]);
  return (r.rows[0]?.data as T) ?? null;
}

export async function putDoc(q: Q, kind: Kind, id: string, ownerId: string | null, data: unknown) {
  await q.query(
    `insert into docs(kind, id, owner_id, data) values ($1, $2, $3, $4)
     on conflict (kind, id) do update set data = excluded.data, owner_id = excluded.owner_id`,
    [kind, id, ownerId, JSON.stringify(data)],
  );
}

export async function deleteDoc(q: Q, kind: Kind, id: string) {
  await q.query("delete from docs where kind = $1 and id = $2", [kind, id]);
}
