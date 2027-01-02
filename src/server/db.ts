import { Pool, type PoolClient } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { AI_COPY, AI_PACKAGE } from "@/lib/ai";
import { NEW_ADDONS, PRICE_LIST, STORE_WALLET, WEB_PACKAGES } from "@/lib/packages";
import { seedAddons, seedCoupons, seedServices } from "@/lib/seed";
import { BRAND_COPY, BRAND_PACKAGES, GIFT_BADGE, GIFT_PACKAGE } from "@/lib/brand";
import { FIX_SERVICE } from "@/lib/fixing";
import { MOTION_SERVICE } from "@/lib/motion-graphics";
import { APP_SERVICE } from "@/lib/mobile-app";
import { withSallaPlan } from "@/lib/salla";
import { LANDING_COPY, LANDING_PACKAGES } from "@/lib/landing";
import { UX_COPY, UX_PACKAGES } from "@/lib/uiux";
import type { ProductBadge, Service } from "@/lib/types";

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
create table if not exists visits (day date not null, visitor text not null, last_at timestamptz not null default now(), primary key (day, visitor));
create table if not exists visit_days (day date primary key, people int not null default 0, views int not null default 0);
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
    await packageCopy(c, !!first.rowCount);
    await aiCopy(c, !!first.rowCount);
    await aiPrice(c, !!first.rowCount);
    await uxCopy(c, !!first.rowCount);
    await brandCopy(c, !!first.rowCount);
    await landingCopy(c, !!first.rowCount);
    await addFixing(c, !!first.rowCount);
    await priceList(c, !!first.rowCount);
    await aiOpenPrice(c, !!first.rowCount);
    await addMotion(c, !!first.rowCount);
    await motionDays(c);
    await motionVoice(c);
    await motionThird(c);
    await addApp(c, !!first.rowCount);
    await sallaPlan(c);
    await showOff(c);
    await brandTwo(c, !!first.rowCount);
    await giftTop(c);
    await brandDays(c);
    await giftWords(c);
    await webNoPay(c);
    await supportDays(c);
  }).catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

/**
 * Puts the new package wording and add-ons into a catalogue that already exists, once. Prices, delivery
 * days, revisions and everything else the owner set in the dashboard stay as they are.
 */
async function packageCopy(c: PoolClient, fresh: boolean) {
  const claim = await c.query("insert into meta(key, value) values ('copy:packages-1', '1') on conflict do nothing returning key");
  if (!claim.rowCount || fresh) return;
  const web = await getDoc<Service>(c, "service", "svc-web", true);
  if (web) {
    const packages = web.packages.map((k) => ({ ...k, ...WEB_PACKAGES[k.id as keyof typeof WEB_PACKAGES] }));
    await putDoc(c, "service", web.id, null, { ...web, packages });
  }
  const shop = await getDoc<Service>(c, "service", "svc-shop", true);
  if (shop?.packages.length) {
    const top = shop.packages.find((k) => k.id === "shop-x") ?? shop.packages.reduce((a, b) => (b.price > a.price ? b : a));
    const add = (l: "en" | "ar") => [...top.features[l], ...STORE_WALLET[l]];
    const packages = shop.packages.map((k) => (k === top ? { ...k, features: { en: add("en"), ar: add("ar") } } : k));
    await putDoc(c, "service", shop.id, null, { ...shop, packages });
  }
  for (const a of NEW_ADDONS) if (!(await getDoc(c, "addon", a.id))) await putDoc(c, "addon", a.id, null, a);
}

/** Puts the new AI Solutions wording into a catalogue that already exists, once. Its packages and prices are left alone. */
async function aiCopy(c: PoolClient, fresh: boolean) {
  const claim = await c.query("insert into meta(key, value) values ('copy:ai-1', '1') on conflict do nothing returning key");
  if (!claim.rowCount || fresh) return;
  const ai = await getDoc<Service>(c, "service", "svc-ai", true);
  if (ai) await putDoc(c, "service", ai.id, null, { ...ai, ...AI_COPY });
}

/** Sets the first AI Solutions package to the owner's new price, once. Later changes in the dashboard stay. */
async function aiPrice(c: PoolClient, fresh: boolean) {
  const claim = await c.query("insert into meta(key, value) values ('price:ai-1', '499') on conflict do nothing returning key");
  if (!claim.rowCount || fresh) return;
  const ai = await getDoc<Service>(c, "service", "svc-ai", true);
  if (ai) await putDoc(c, "service", ai.id, null, { ...ai, packages: ai.packages.map((k, i) => (i ? k : { ...k, price: 499 })) });
}

/** Gives UI/UX Design its new wording and the two packages the owner asked for, once. */
async function uxCopy(c: PoolClient, fresh: boolean) {
  const claim = await c.query("insert into meta(key, value) values ('copy:ux-1', '1') on conflict do nothing returning key");
  if (!claim.rowCount || fresh) return;
  const ux = await getDoc<Service>(c, "service", "svc-uiux", true);
  if (!ux) return;
  const packages = ux.packages.filter((k) => k.id !== "ux-x").map((k) => ({ ...k, ...UX_PACKAGES[k.id] }));
  await putDoc(c, "service", ux.id, null, { ...ux, ...UX_COPY, packages });
}

/** Gives Brand Identity its new wording, prices and the badge on ULTIMATE, once. */
async function brandCopy(c: PoolClient, fresh: boolean) {
  const claim = await c.query("insert into meta(key, value) values ('copy:brand-1', '1') on conflict do nothing returning key");
  if (!claim.rowCount || fresh) return;
  const brand = await getDoc<Service>(c, "service", "svc-brand", true);
  if (!brand) return;
  const packages = brand.packages.map((k) => ({ ...k, ...BRAND_PACKAGES[k.id] }));
  await putDoc(c, "service", brand.id, null, { ...brand, ...BRAND_COPY, packages });
}

/** Gives Landing Pages its new wording and prices, once. */
async function landingCopy(c: PoolClient, fresh: boolean) {
  const claim = await c.query("insert into meta(key, value) values ('copy:landing-1', '1') on conflict do nothing returning key");
  if (!claim.rowCount || fresh) return;
  const landing = await getDoc<Service>(c, "service", "svc-landing", true);
  if (!landing) return;
  const packages = landing.packages.map((k) => ({ ...k, ...LANDING_PACKAGES[k.id] }));
  await putDoc(c, "service", landing.id, null, { ...landing, ...LANDING_COPY, packages });
}

/** Adds Website Fixing & Development, once, just before Website Maintenance in the owner's own order. */
async function addFixing(c: PoolClient, fresh: boolean) {
  const claim = await c.query("insert into meta(key, value) values ('add:fixing-1', '1') on conflict do nothing returning key");
  if (!claim.rowCount || fresh || (await getDoc(c, "service", FIX_SERVICE.id))) return;
  const care = await getDoc<Service>(c, "service", "svc-care");
  await putDoc(c, "service", FIX_SERVICE.id, null, { ...FIX_SERVICE, sort: care ? care.sort - 0.5 : FIX_SERVICE.sort });
}

/** Adds Motion Graphics, once, right after Brand Identity in the owner's own order. */
async function addMotion(c: PoolClient, fresh: boolean) {
  const claim = await c.query("insert into meta(key, value) values ('add:motion-1', '1') on conflict do nothing returning key");
  if (!claim.rowCount || fresh || (await getDoc(c, "service", MOTION_SERVICE.id))) return;
  const brand = await getDoc<Service>(c, "service", "svc-brand");
  await putDoc(c, "service", MOTION_SERVICE.id, null, { ...MOTION_SERVICE, sort: brand ? brand.sort + 0.5 : MOTION_SERVICE.sort });
}

/** The owner's delivery times for Motion Graphics, once, in place of the 5 and 14 days it was added with. */
async function motionDays(c: PoolClient) {
  const claim = await c.query("insert into meta(key, value) values ('days:motion-1', '1') on conflict do nothing returning key");
  const motion = claim.rowCount ? await getDoc<Service>(c, "service", MOTION_SERVICE.id, true) : null;
  if (!motion) return;
  const first: Record<string, number> = { "mg-s": 5, "mg-g": 14 };
  const packages = motion.packages.map((k) => {
    const own = MOTION_SERVICE.packages.find((m) => m.id === k.id);
    return own && k.deliveryDays === first[k.id] ? { ...k, deliveryDays: own.deliveryDays } : k;
  });
  await putDoc(c, "service", motion.id, null, { ...motion, packages });
}

/** Voice-over is an option of the Professional package, at no extra cost. Puts that in the lines that name it, once; the owner's own edits stay. */
async function motionVoice(c: PoolClient) {
  const claim = await c.query("insert into meta(key, value) values ('copy:motion-voice-2', '1') on conflict do nothing returning key");
  const motion = claim.rowCount ? await getDoc<Service>(c, "service", MOTION_SERVICE.id, true) : null;
  if (!motion) return;
  const now: Record<string, string> = {
    "تعليق صوتي احترافي": "تعليق صوتي احترافي (اختياري، ضمن السعر)",
    "تعليق صوتي احترافي (اختياري)": "تعليق صوتي احترافي (اختياري، ضمن السعر)",
    "Professional voice-over": "Professional voice-over (optional, included in the price)",
    "Professional voice-over (optional)": "Professional voice-over (optional, included in the price)",
    "سيناريو وستوري بورد وتعليق صوتي في الاحترافية": MOTION_SERVICE.highlights.ar[2],
    "Script, storyboard and voice-over in Professional": MOTION_SERVICE.highlights.en[2],
  };
  const lines = (v: { ar: string[]; en: string[] }) => ({ ar: v.ar.map((x) => now[x] ?? x), en: v.en.map((x) => now[x] ?? x) });
  const description = {
    ar: motion.description.ar.replace("ثم نحرّك ونسجّل الصوت حتى الإخراج النهائي.", "ثم نحرّك المقطع حتى الإخراج النهائي، مع تعليق صوتي إذا رغبت."),
    en: motion.description.en.replace("then animate it and record the voice, through to the final film.", "then animate it through to the final film, with a voice-over if you want one."),
  };
  const packages = motion.packages.map((k) => ({ ...k, features: lines(k.features) }));
  await putDoc(c, "service", motion.id, null, { ...motion, description, highlights: lines(motion.highlights), packages });
}

/** Moves Motion Graphics, once, to right after E-commerce Development: third on the site, before AI Solutions. */
async function motionThird(c: PoolClient) {
  const claim = await c.query("insert into meta(key, value) values ('order:motion-3', '1') on conflict do nothing returning key");
  if (!claim.rowCount) return;
  const rest = (await c.query("select data from docs where kind = 'service' and id <> $1", [MOTION_SERVICE.id])).rows.map((r) => r.data as Service);
  const motion = await getDoc<Service>(c, "service", MOTION_SERVICE.id, true);
  const shop = rest.find((s) => s.id === "svc-shop");
  if (!motion || !shop) return;
  const next = Math.min(...rest.filter((s) => s.sort > shop.sort).map((s) => s.sort));
  await putDoc(c, "service", motion.id, null, { ...motion, sort: Number.isFinite(next) ? (shop.sort + next) / 2 : shop.sort + 1 });
}

/** Adds the Mobile App service to an existing catalogue, right after Motion Graphics, once. */
async function addApp(c: PoolClient, fresh: boolean) {
  const claim = await c.query("insert into meta(key, value) values ('add:app-1', '1') on conflict do nothing returning key");
  if (!claim.rowCount || fresh || (await getDoc(c, "service", APP_SERVICE.id))) return;
  const all = (await c.query("select data from docs where kind = 'service'")).rows.map((r) => r.data as Service);
  const before = all.find((s) => s.id === MOTION_SERVICE.id)?.sort;
  const next = before === undefined ? Infinity : Math.min(...all.filter((s) => s.sort > before).map((s) => s.sort));
  const sort = before === undefined ? APP_SERVICE.sort : Number.isFinite(next) ? (before + next) / 2 : before + 1;
  await putDoc(c, "service", APP_SERVICE.id, null, { ...APP_SERVICE, sort });
}

/** Says in each Salla package whose Salla plan it runs on, once. Prices and the rest of the list stay. */
async function sallaPlan(c: PoolClient) {
  const claim = await c.query("insert into meta(key, value) values ('salla:plan-1', '1') on conflict do nothing returning key");
  if (!claim.rowCount) return;
  const s = await getDoc<Service>(c, "service", "svc-salla", true);
  if (s) await putDoc(c, "service", s.id, null, { ...s, packages: s.packages.map(withSallaPlan) });
}

/** The owner had already lowered the prices and asked for "30% off" beside every one of them. Prices stay as they are. Once. */
async function showOff(c: PoolClient) {
  const claim = await c.query("insert into meta(key, value) values ('off:30-1', '1') on conflict do nothing returning key");
  if (!claim.rowCount) return;
  await c.query("update docs set data = data || '{\"off\": 30}'::jsonb where kind = 'service'");
}

/** Brand Identity goes from three packages to the owner's STARTER and PREMIUM, once. PREMIUM keeps the delivery time ULTIMATE had. */
async function brandTwo(c: PoolClient, fresh: boolean) {
  const claim = await c.query("insert into meta(key, value) values ('copy:brand-2', '1') on conflict do nothing returning key");
  if (!claim.rowCount || fresh) return;
  const brand = await getDoc<Service>(c, "service", "svc-brand", true);
  if (!brand) return;
  const had = (id: string) => brand.packages.find((k) => k.id === id);
  const packages = [
    { id: "brand-s", deliveryDays: had("brand-s")?.deliveryDays ?? 7, ...BRAND_PACKAGES["brand-s"] },
    { id: "brand-p", deliveryDays: had("brand-x")?.deliveryDays ?? 25, ...BRAND_PACKAGES["brand-p"] },
    ...brand.packages.filter((k) => !["brand-s", "brand-g", "brand-x"].includes(k.id)),
  ];
  await putDoc(c, "service", brand.id, null, { ...brand, packages });
}

/** The free clip comes with PREMIUM only, so its badge comes off STARTER, once. */
async function giftTop(c: PoolClient) {
  const claim = await c.query("insert into meta(key, value) values ('gift:brand-1', '1') on conflict do nothing returning key");
  const brand = claim.rowCount ? await getDoc<Service>(c, "service", "svc-brand", true) : null;
  if (!brand) return;
  const gift = ["مقطع موشن هدية", GIFT_BADGE.text.ar];
  const packages = brand.packages.map((k) => (k.id !== GIFT_PACKAGE && k.badge && gift.includes(k.badge.text.ar) ? { ...k, badge: undefined } : k));
  await putDoc(c, "service", brand.id, null, { ...brand, packages });
}

/** The delivery days the owner gave for the two identity packages, once. */
async function brandDays(c: PoolClient) {
  const claim = await c.query("insert into meta(key, value) values ('days:brand-1', '1') on conflict do nothing returning key");
  const brand = claim.rowCount ? await getDoc<Service>(c, "service", "svc-brand", true) : null;
  if (!brand) return;
  const days: Record<string, number> = { "brand-s": 3, "brand-p": 5 };
  const packages = brand.packages.map((k) => (days[k.id] ? { ...k, deliveryDays: days[k.id] } : k));
  await putDoc(c, "service", brand.id, null, { ...brand, packages });
}

/** The free clip is named for what it is, not as a "special offer", in the labels the catalogue already has. Once. */
async function giftWords(c: PoolClient) {
  const claim = await c.query("insert into meta(key, value) values ('gift:words-1', '1') on conflict do nothing returning key");
  const brand = claim.rowCount ? await getDoc<Service>(c, "service", "svc-brand", true) : null;
  if (!brand) return;
  const reword = <T extends { badge?: ProductBadge }>(x: T): T =>
    x.badge && ["مقطع موشن هدية", "عرض خاص"].includes(x.badge.text.ar) ? { ...x, badge: { ...x.badge, text: GIFT_BADGE.text } } : x;
  await putDoc(c, "service", brand.id, null, { ...reword(brand), packages: brand.packages.map(reword) });
}

/** Websites no longer come with online payment: a site that sells is a store. Takes the line off the packages, once. */
async function webNoPay(c: PoolClient) {
  const claim = await c.query("insert into meta(key, value) values ('web:nopay-1', '1') on conflict do nothing returning key");
  const web = claim.rowCount ? await getDoc<Service>(c, "service", "svc-web", true) : null;
  if (!web) return;
  const keep = (rows: string[]) => rows.filter((x) => !/تركيب الدفع|online payment/i.test(x));
  const packages = web.packages.map((k) => ({ ...k, features: { ar: keep(k.features.ar), en: keep(k.features.en) } }));
  await putDoc(c, "service", web.id, null, { ...web, packages });
}

/** Support after delivery is 3 days in every package, once. Only that one line changes. */
async function supportDays(c: PoolClient) {
  const claim = await c.query("insert into meta(key, value) values ('support:3-days-1', '1') on conflict do nothing returning key");
  if (!claim.rowCount) return;
  const ar = (x: string) => (/^دعم( بعد التسليم)?( لمدة)? \S+ (يوم|أيام|شهر|أشهر|شهور)/.test(x) ? "دعم لمدة 3 أيام" : x);
  const en = (x: string) => (/^\d+ (days?|months?) (of )?support$/i.test(x) ? "3 days of support" : x);
  for (const s of await listDocs<Service>(c, "service")) {
    const packages = s.packages.map((k) => ({ ...k, features: { ar: k.features.ar.map(ar), en: k.features.en.map(en) } }));
    if (JSON.stringify(packages) !== JSON.stringify(s.packages)) await putDoc(c, "service", s.id, null, { ...s, packages });
  }
}

/** Puts the owner's price list on Website and E-commerce Development, once. What the packages include stays. */
async function priceList(c: PoolClient, fresh: boolean) {
  const claim = await c.query("insert into meta(key, value) values ('price:list-1', '1') on conflict do nothing returning key");
  if (!claim.rowCount || fresh) return;
  for (const [id, tiers] of Object.entries(PRICE_LIST)) {
    const s = await getDoc<Service>(c, "service", id, true);
    if (s) await putDoc(c, "service", id, null, { ...s, packages: s.packages.map((k) => ({ ...k, ...tiers[k.id] })) });
  }
}

/** AI Solutions becomes one package whose price is a start: the owner prices each project. Once. */
async function aiOpenPrice(c: PoolClient, fresh: boolean) {
  const claim = await c.query("insert into meta(key, value) values ('ai:open-1', '1') on conflict do nothing returning key");
  if (!claim.rowCount || fresh) return;
  const ai = await getDoc<Service>(c, "service", "svc-ai", true);
  if (!ai) return;
  const packages = ai.packages
    .filter((k) => k.id !== "ai-g" && k.id !== "ai-x")
    .map((k) => (k.id === "ai-s" ? { ...k, ...AI_PACKAGE, price: 499, popular: false } : k));
  await putDoc(c, "service", ai.id, null, { ...ai, openPrice: true, packages });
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

export type Kind = "service" | "addon" | "coupon" | "order" | "payment" | "notice" | "inquiry" | "file" | "wallet" | "short" | "chat" | "bot" | "bill" | "topup";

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
