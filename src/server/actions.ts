"use server";

import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { dropPhoneKey, hasPhoneKey, newPhoneKey } from "./phone";
import { id, isEmail, mailGate, now, opt, siteOrigin, str, userById } from "./util";
import { botConfig, publicBot, underLimit, visitorChat } from "./site-chat";
import { db, deleteDoc, ensureSchema, getDoc, listDocs, putDoc, tx } from "./db";
import {
  currentUser,
  endSession,
  hashPassword,
  checkAdminPin,
  isPinFormat,
  passPin,
  requireAdmin,
  requireUser,
  saveAdminPin,
  withPin,
  roleFor,
  rowToUser,
  startSession,
  verifyPassword,
  type SessionUser,
} from "./auth";
import { acceptHeld, byReturn, claimHeld, dropOldHeld, isShown, mailOpened, openHeld, shownOnly, unconfirmed, unconfirmedTopUps } from "./held";
import { featured, publicCoupon, withSold } from "./public";
import { countSignIn, passwordRenewed, SIGN_IN_WAIT, signedIn } from "./login-guard";
import { lastNotice, settleAccepted, settleReturn } from "./settle";
import { creditTopUp, emptyWallet, lockWallet, markTopUp, round2, type TopUp } from "./wallet";
import { mobile } from "@/lib/phone";
import { createBill, tuwaiqConfig, type Bill } from "./tuwaiq";
import { mailCancelled, mailInquiry, mailMessage, mailNewOrder, mailPaid, mailPasswordCode, mailPayCheck, mailPayDown, mailPrice, mailStage, mailTest, mailTopUp, mailWelcome } from "./order-mail";
import { mailConfig } from "./mail";
import { ownerSignature, storeSignature } from "./signature";
import { deleteBlobs, dropChatFiles, dropOrderFiles, type StoredFile } from "./files";
import { dropChunks, listShorts } from "./shorts";
import { paidOrders, visitStats } from "./stats";
import { GIFT_PACKAGE, giftUsed } from "@/lib/brand";
import { awaitingPrice, computeTotals, couponError, quoteTotals } from "@/lib/pricing";
import { coveredExtras } from "@/lib/extras";
import { PAY_ADDON, termsFor } from "@/lib/requirements";
import { STAGES } from "@/lib/types";
import { riyal } from "@/lib/format";
import { readSignature, type Signature } from "@/lib/signature";
import type {
  ShortItem,
  Addon,
  Coupon,
  FileRef,
  Inquiry,
  L,
  Message,
  Notice,
  Order,
  Payment,
  PaymentMethod,
  PaymentStatus,
  Service,
  SiteChat,
  BadgeIcon,
  BadgeLook,
  ProductBadge,
  Snapshot,
  Stage,
  Wallet,
  WalletTx,
  WalletTxKind,
} from "@/lib/types";

/* ---------------- helpers ---------------- */

const STAGE_TITLES: Record<Stage, L> = {
  received: { en: "Order received", ar: "تم استلام طلبك" },
  discovery: { en: "Your project moved to Discovery", ar: "انتقل مشروعك إلى مرحلة الاكتشاف" },
  design: { en: "Your project moved to Design", ar: "انتقل مشروعك إلى مرحلة التصميم" },
  development: { en: "Your project moved to Development", ar: "انتقل مشروعك إلى مرحلة التطوير" },
  review: { en: "Your project is ready for review", ar: "مشروعك جاهز للمراجعة" },
  delivered: { en: "Your project was delivered", ar: "تم تسليم مشروعك" },
};

const notice = (userId: string | null, title: L, body: L, orderId?: string): Notice => ({
  id: id("n-"),
  userId,
  orderId,
  title,
  body,
  createdAt: now(),
  readBy: [],
});

/** The pages arrive with the services and offers in them, so they are made again when the owner changes these. */
const renewPages = () => revalidatePath("/", "layout");

/** The test top-up adds balance nobody paid for, so it stays off until the dashboard turns it on. */
async function walletDemoOn() {
  const r = await db().query("select value from meta where key = 'wallet-test'");
  return r.rows[0]?.value === "1";
}

/* ---------------- snapshot ---------------- */

async function snapshotFor(me: SessionUser | null): Promise<Snapshot> {
  await ensureSchema();
  const q = db();
  const [stored, paid, addons, coupons] = await Promise.all([
    listDocs<Service>(q, "service"),
    paidOrders(),
    listDocs<Addon>(q, "addon"),
    listDocs<Coupon>(q, "coupon"),
  ]);
  const services = withSold(stored, paid);
  const online = tuwaiqConfig().enabled;
  const pay = { online, walletDemo: !online && (await walletDemoOn()) };
  const shorts = await listShorts(me?.role === "admin");
  const [bot, chat] = await Promise.all([botConfig(), visitorChat(me)]);
  const base = { services, addons: addons.reverse(), pay, shorts, chat, chats: [] as SiteChat[], bot: publicBot(bot), visits: null };

  if (!me) {
    return {
      ...base,
      me: null,
      coupons: featured(coupons),
      users: [],
      orders: [],
      payments: [],
      notices: [],
      inquiries: [],
      wallets: [],
    };
  }
  if (me.role === "admin") {
    const [users, orders, payments, notices, inquiries, wallets, chats, visits] = await Promise.all([
      q.query("select * from users order by created_at desc").then((r) => r.rows.map(rowToUser)),
      listDocs<Order>(q, "order"),
      listDocs<Payment>(q, "payment"),
      listDocs<Notice>(q, "notice"),
      listDocs<Inquiry>(q, "inquiry"),
      listDocs<Wallet>(q, "wallet"),
      listDocs<SiteChat>(q, "chat"),
      visitStats(),
    ]);
    return { ...base, bot, chats, visits, me, coupons, users, ...shownOnly(orders, payments), notices, inquiries, wallets };
  }
  const [orders, payments, notices, wallet] = await Promise.all([
    listDocs<Order>(q, "order", me.id),
    listDocs<Payment>(q, "payment", me.id),
    listDocs<Notice>(q, "notice", me.id),
    getDoc<Wallet>(q, "wallet", me.id),
  ]);
  return {
    ...base,
    me,
    coupons: featured(coupons),
    users: [me],
    ...shownOnly(orders, payments),
    notices,
    inquiries: [],
    wallets: [wallet ?? emptyWallet(me.id)],
  };
}

export async function getSnapshot(): Promise<Snapshot> {
  const me = await currentUser();
  // A payment that was accepted counts, even if something stopped it from being settled when the customer came back.
  if (me) await settleAccepted(me.role === "admin" ? undefined : me.id).catch((err) => console.error("Accepted payments", (err as Error)?.name));
  return snapshotFor(me);
}

/* ---------------- accounts ---------------- */

export async function signIn(email: string, password: string): Promise<{ error: "invalid" } | { error: "slow"; minutes: number } | { snapshot: Snapshot }> {
  await ensureSchema();
  const e = str(email, 200).toLowerCase();
  const tries = await countSignIn(e);
  if (tries.wait) return { error: "slow", minutes: tries.wait };
  const r = await db().query("select * from users where lower(email) = $1", [e]);
  const row = r.rows[0];
  // Hash even when the email is unknown so response time doesn't reveal which emails exist.
  const ok = row ? await verifyPassword(String(password ?? ""), row.password_hash) : (await hashPassword("x"), false);
  if (!ok) return "last" in tries && tries.last ? { error: "slow", minutes: SIGN_IN_WAIT } : { error: "invalid" };
  await signedIn(e);
  const role = roleFor(row.email);
  if (role === "admin" && row.role !== "admin") await db().query("update users set role = 'admin' where id = $1", [row.id]);
  await startSession(row.id);
  // A fresh session never carries admin rights: the dashboard asks for the PIN first.
  return { snapshot: await snapshotFor(withPin({ ...rowToUser(row), role: role === "admin" ? "admin" : row.role }, false)) };
}

export async function signUp(input: {
  name: string;
  email: string;
  password: string;
  company?: string;
  phone?: string;
}): Promise<{ error: "exists" | "invalid" } | { snapshot: Snapshot }> {
  await ensureSchema();
  const name = str(input?.name, 120);
  const email = str(input?.email, 200).toLowerCase();
  const password = String(input?.password ?? "");
  if (!name || !isEmail(email) || password.length < 6 || password.length > 200) return { error: "invalid" };
  const user = {
    id: id("u-"),
    name,
    email,
    phone: opt(input.phone, 40),
    company: opt(input.company, 120),
    role: roleFor(email),
  };
  const r = await db().query(
    `insert into users(id, email, name, phone, company, role, password_hash)
     values ($1, $2, $3, $4, $5, $6, $7) on conflict (email) do nothing returning *`,
    [user.id, user.email, user.name, user.phone ?? null, user.company ?? null, user.role, await hashPassword(password)],
  );
  if (!r.rowCount) return { error: "exists" };
  await startSession(user.id);
  const created = rowToUser(r.rows[0]);
  if (created.role !== "admin") {
    const origin = await siteOrigin();
    after(() => mailWelcome({ user: created, origin }));
  }
  return { snapshot: await snapshotFor(withPin(created, false)) };
}

export async function signOut(): Promise<Snapshot> {
  await endSession();
  return snapshotFor(null);
}

export async function updateProfile(patch: { name?: string; phone?: string; company?: string }): Promise<Snapshot> {
  const me = await requireUser();
  const name = str(patch?.name, 120) || me.name;
  await db().query("update users set name = $2, phone = $3, company = $4 where id = $1", [
    me.id,
    name,
    opt(patch?.phone, 40) ?? null,
    opt(patch?.company, 120) ?? null,
  ]);
  return getSnapshot();
}

/* ---------------- forgotten password ---------------- */

const CODE_MIN = 10;
const CODE_TRIES = 5;
const CODES_A_DAY = 8;
type PasswordCode = { hash: string; until: number; tries: number };

/** Digits typed with an Arabic keyboard count too. */
const digits = (v: unknown) => str(v, 40).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/\D/g, "");

/**
 * Emails a six-digit code to set a new password. The answer is the same whether or not the email has an account,
 * and the work runs after it, so neither the words nor the timing tell which emails are registered.
 */
export async function requestPasswordCode(input: string): Promise<{ ok: true } | { error: "invalid" | "off" | "slow" }> {
  await ensureSchema();
  const email = str(input, 200).toLowerCase();
  if (!isEmail(email)) return { error: "invalid" };
  if (!mailConfig().enabled) return { error: "off" };
  if (!(await underLimit("code", 12))) return { error: "slow" };
  after(async () => {
    const r = await db().query("select * from users where lower(email) = $1", [email]);
    if (!r.rows[0]) return;
    const user = rowToUser(r.rows[0]);
    if (!(await mailGate(`mail:pw:${user.id}`, 0.9))) return;
    const day = now().slice(0, 10);
    const sent = await db().query(
      `insert into meta(key, value) values ($1, $2) on conflict (key) do update
       set value = case when split_part(meta.value, ' ', 1) = $3 then $3 || ' ' || (split_part(meta.value, ' ', 2)::int + 1) else $2 end
       returning split_part(value, ' ', 2)::int as n`,
      [`pwday:${user.id}`, `${day} 1`, day],
    );
    if (sent.rows[0].n > CODES_A_DAY) return;
    const code = String(randomInt(1_000_000)).padStart(6, "0");
    const saved: PasswordCode = { hash: await hashPassword(code), until: Date.now() + CODE_MIN * 60_000, tries: 0 };
    await db().query("insert into meta(key, value) values ($1, $2) on conflict (key) do update set value = excluded.value", [`pwcode:${user.id}`, JSON.stringify(saved)]);
    await mailPasswordCode({ user, code, minutes: CODE_MIN });
  });
  return { ok: true };
}

/** Sets a new password with the emailed code, signs every other device out and signs this one in. */
export async function resetPassword(input: { email: string; code: string; password: string }): Promise<{ error: "invalid" | "short" | "slow" } | { snapshot: Snapshot }> {
  await ensureSchema();
  const email = str(input?.email, 200).toLowerCase();
  const code = digits(input?.code);
  const password = String(input?.password ?? "");
  if (password.length < 6 || password.length > 200) return { error: "short" };
  if (!(await underLimit("reset", 40))) return { error: "slow" };
  const row = (await db().query("select * from users where lower(email) = $1", [email])).rows[0];
  const key = `pwcode:${row?.id ?? ""}`;
  // The try is counted before the code is checked, so guesses sent at the same moment each use one up.
  const saved = await tx(async (q) => {
    const r = await q.query("select value from meta where key = $1 for update", [key]);
    if (!r.rows[0]) return null;
    const c = JSON.parse(r.rows[0].value) as PasswordCode;
    if (c.until < Date.now() || c.tries >= CODE_TRIES) return null;
    await q.query("update meta set value = $2 where key = $1", [key, JSON.stringify({ ...c, tries: c.tries + 1 })]);
    return c;
  });
  const ok = saved ? await verifyPassword(code, saved.hash) : (await hashPassword("x"), false);
  if (!row || !saved || !ok) return { error: "invalid" };
  const hash = await hashPassword(password);
  const done = await tx(async (q) => {
    // Only the request that removes this very code may use it.
    const used = await q.query("delete from meta where key = $1 and value::jsonb->>'hash' = $2", [key, saved.hash]);
    if (!used.rowCount) return false;
    await q.query("update users set password_hash = $2 where id = $1", [row.id, hash]);
    await q.query("delete from sessions where user_id = $1", [row.id]);
    return true;
  });
  if (!done) return { error: "invalid" };
  await passwordRenewed(email);
  await startSession(row.id);
  // An admin still needs the dashboard PIN: an email code alone never opens the dashboard.
  return { snapshot: await snapshotFor(withPin({ ...rowToUser(row), role: roleFor(row.email) === "admin" ? "admin" : row.role }, false)) };
}

/* ---------------- dashboard PIN ---------------- */

const PIN_TRIES = 5;
const PIN_LOCK_MIN = 15;
export type PinError = { error: "invalid"; left: number } | { error: "locked"; minutes: number };

/** Checks a PIN for one admin, locking them out for 15 minutes after 5 wrong tries in a row. */
async function pinGuard(userId: string, pin: string): Promise<{ ok: true } | PinError> {
  const key = `pinfail:${userId}`;
  const r = await db().query("select value from meta where key = $1", [key]);
  let st: { n: number; until?: number } = { n: 0 };
  try {
    if (r.rows[0]) st = JSON.parse(r.rows[0].value);
  } catch {}
  if (st.until && st.until > Date.now()) return { error: "locked", minutes: Math.ceil((st.until - Date.now()) / 60000) };
  if (await checkAdminPin(pin)) {
    await db().query("delete from meta where key = $1", [key]);
    return { ok: true };
  }
  const n = (st.until ? 0 : st.n) + 1;
  const locked = n >= PIN_TRIES;
  await db().query(
    "insert into meta(key, value) values ($1, $2) on conflict (key) do update set value = excluded.value",
    [key, JSON.stringify(locked ? { n: 0, until: Date.now() + PIN_LOCK_MIN * 60000 } : { n })],
  );
  return locked ? { error: "locked", minutes: PIN_LOCK_MIN } : { error: "invalid", left: PIN_TRIES - n };
}

/** Second step of the admin sign-in: the PIN unlocks the dashboard for this session. */
export async function enterAdminPin(pin: string): Promise<{ snapshot: Snapshot } | PinError> {
  const me = await currentUser();
  if (me?.role === "admin") return { snapshot: await snapshotFor(me) };
  if (!me?.pinPending) return { error: "invalid", left: 0 };
  const r = await pinGuard(me.id, str(pin, 20));
  if ("error" in r) return r;
  await passPin();
  return { snapshot: await snapshotFor({ ...me, role: "admin", pinPending: false }) };
}

/** Changes the dashboard PIN. Other signed-in admin sessions must enter the new PIN. */
export async function changeAdminPin(current: string, next: string): Promise<{ ok: true } | { error: "format" } | PinError> {
  const me = await requireAdmin();
  const pin = str(next, 20);
  if (!isPinFormat(pin)) return { error: "format" };
  const r = await pinGuard(me.id, str(current, 20));
  if ("error" in r) return r;
  await saveAdminPin(pin);
  return { ok: true };
}

/** The owner's signature for the certificates. */
export async function getSignature(): Promise<Signature | null> {
  await requireAdmin();
  return ownerSignature();
}

/** Keeps the signature the owner drew, on every certificate from now on. Null when there's too little of it. */
export async function saveSignature(strokes: Signature): Promise<Signature | null> {
  await requireAdmin();
  const s = readSignature(strokes);
  if (s) await storeSignature(s);
  return s;
}

export async function dropSignature() {
  await requireAdmin();
  await storeSignature(null);
}

const BADGE_LOOKS: BadgeLook[] = ["violet", "ink", "light"];
const BADGE_ICONS: BadgeIcon[] = ["flame", "star", "crown", "bolt", "sparkle", "none"];

/* ---------------- catalogue (admin) ---------------- */

/** The label the owner wrote, cut to length, or nothing when both languages are empty. */
function cleanBadge(b: ProductBadge | undefined): ProductBadge | undefined {
  const text = { ar: str(b?.text?.ar, 28), en: str(b?.text?.en, 28) };
  if (!b || !(text.ar || text.en)) return undefined;
  return { text, look: BADGE_LOOKS.includes(b.look) ? b.look : "violet", icon: BADGE_ICONS.includes(b.icon) ? b.icon : "none" };
}

export async function saveService(s: Service): Promise<Snapshot> {
  await requireAdmin();
  if (!s || typeof s.id !== "string" || !/^[\w-]{1,60}$/.test(s.id) || !Array.isArray(s.packages)) throw new Error("Invalid service");
  if (!/^[a-z0-9-]{1,80}$/.test(s.slug)) throw new Error("Invalid slug");
  for (const k of s.packages) if (!(k.price >= 0) || !(k.deliveryDays >= 0)) throw new Error("Invalid package");
  const before = Math.floor(Number(s.soldBefore) || 0);
  if (before < 0 || before > 1_000_000) throw new Error("Invalid count");
  const off = Math.floor(Number(s.off) || 0);
  if (off < 0 || off > 90) throw new Error("Invalid discount");
  // `sold` is worked out for each snapshot, so it is dropped here.
  await putDoc(db(), "service", s.id, null, { ...s, sold: undefined, soldBefore: before || undefined, off: off || undefined, badge: cleanBadge(s.badge), packages: s.packages.map((k) => ({ ...k, badge: cleanBadge(k.badge) })) });
  renewPages();
  return getSnapshot();
}

export async function removeService(serviceId: string): Promise<Snapshot> {
  await requireAdmin();
  await deleteDoc(db(), "service", str(serviceId, 80, true));
  renewPages();
  return getSnapshot();
}

export async function saveAddon(a: Addon): Promise<Snapshot> {
  await requireAdmin();
  if (!a || !/^[\w-]{1,60}$/.test(a.id) || !(a.price >= 0) || !(a.days >= 0)) throw new Error("Invalid add-on");
  await putDoc(db(), "addon", a.id, null, a);
  return getSnapshot();
}

export async function removeAddon(addonId: string): Promise<Snapshot> {
  await requireAdmin();
  await deleteDoc(db(), "addon", str(addonId, 80, true));
  return getSnapshot();
}

export async function saveCoupon(c: Coupon): Promise<Snapshot> {
  await requireAdmin();
  if (!c || !/^[\w-]{1,60}$/.test(c.id) || !/^[A-Z0-9_-]{2,30}$/.test(c.code) || !(c.value >= 0)) throw new Error("Invalid coupon");
  await tx(async (q) => {
    const clash = await q.query("select 1 from docs where kind = 'coupon' and id <> $1 and upper(data->>'code') = $2", [c.id, c.code]);
    if (clash.rowCount) throw new Error("Code already exists");
    const old = await getDoc<Coupon>(q, "coupon", c.id, true);
    await putDoc(q, "coupon", c.id, null, { ...c, uses: old?.uses ?? 0 });
  });
  renewPages();
  return getSnapshot();
}

export async function removeCoupon(couponId: string): Promise<Snapshot> {
  await requireAdmin();
  await deleteDoc(db(), "coupon", str(couponId, 80, true));
  renewPages();
  return getSnapshot();
}

/* ---------------- checkout ---------------- */

async function findCoupon(q: Parameters<typeof listDocs>[0], code: string) {
  const r = await q.query("select data from docs where kind = 'coupon' and upper(data->>'code') = $1", [code.trim().toUpperCase()]);
  return (r.rows[0]?.data as Coupon) ?? null;
}

/** Checks a code against the current basket; returns what the summary needs to show the discount. */
export async function checkCoupon(code: string, subtotal: number): Promise<Coupon | null> {
  await ensureSchema();
  const c = await findCoupon(db(), str(code, 40));
  if (!c || couponError(c, Number(subtotal) || 0)) return null;
  return publicCoupon(c);
}

export interface PlaceOrderInput {
  serviceId: string;
  packageId: string;
  addonIds: string[];
  brief: Order["brief"];
  needs?: Order["needs"];
  accepted?: boolean;
  couponCode?: string;
  method: PaymentMethod;
}

export async function placeOrder(input: PlaceOrderInput): Promise<{ order: Order; snapshot: Snapshot }> {
  const me = await requireUser();
  let method: PaymentMethod = (["card", "applepay", "transfer", "wallet"] as const).includes(input?.method) ? input.method : "transfer";
  if ((method === "card" || method === "applepay") && !tuwaiqConfig().enabled) throw new Error("Online payment is not available");
  const language = (["en", "ar", "both", "other"] as const).find((x) => x === input?.brief?.language) ?? "ar";
  const brief: Order["brief"] = {
    projectName: str(input?.brief?.projectName, 140, true),
    description: str(input?.brief?.description, 4000, true),
    links: str(input?.brief?.links, 1000),
    deadline: str(input?.brief?.deadline, 40),
    language,
    ...(language === "other" && { languageOther: str(input.brief.languageOther, 80, true) }),
  };

  const { order, svc, pk } = await tx(async (q) => {
    const svc = await getDoc<Service>(q, "service", str(input?.serviceId, 80, true));
    if (!svc || !svc.active) throw new Error("Service not available");
    const pk = svc.packages.find((p) => p.id === input.packageId);
    if (!pk) throw new Error("Package not available");
    // Nothing is paid before the final price is set; how to pay is chosen then.
    if (svc.openPrice) method = "transfer";
    // Paid online: it becomes an order when the money arrives. A bank transfer needs its order number first.
    const held = method !== "transfer";
    await dropOldHeld(q);
    const allAddons = await listDocs<Addon>(q, "addon");
    const addonIds = Array.isArray(input.addonIds) ? input.addonIds.filter((x) => typeof x === "string") : [];
    const terms = termsFor(svc, pk.id);
    const needs = terms.needs.flatMap((n) => {
      const said = Array.isArray(input.needs) ? input.needs.find((x) => x?.id === n.id) : undefined;
      const option = n.options.find((o) => o.v === said?.v);
      if (!option) return [];
      const note = option.ask ? str(said?.note, 160) : "";
      return [{ id: n.id, v: option.v, ...(note ? { note } : {}) }];
    });
    // Nobody pays for something their package already has, or for an extra that's no longer sold.
    const covered = coveredExtras(svc, pk.id, allAddons);
    if (addonIds.some((x) => x === PAY_ADDON || covered.includes(x))) throw new Error("The price has changed");
    const addons = allAddons.filter((a) => addonIds.includes(a.id));
    const base = pk.price + addons.reduce((n, a) => n + a.price, 0);

    let coupon: Coupon | null = null;
    if (input.couponCode) {
      const c = await findCoupon(q, str(input.couponCode, 40));
      if (c) {
        const locked = await getDoc<Coupon>(q, "coupon", c.id, true);
        if (locked && !couponError(locked, base)) coupon = locked;
      }
    }
    const t = computeTotals(pk.price, addons, coupon);
    let gift = false;
    if (pk.id === GIFT_PACKAGE) {
      // Two orders sent at once by the same customer must not both get the free clip.
      await q.query("select pg_advisory_xact_lock(hashtext($1))", [`gift:${me.id}`]);
      const mine = (await q.query("select data from docs where kind = 'order' and owner_id = $1", [me.id])).rows.map((r) => r.data as Order);
      gift = !giftUsed(mine.filter(isShown), me.id);
    }
    const seq = (await q.query("select nextval('order_seq') as n")).rows[0].n;
    const orderId = `NVX-${seq}`;
    const createdAt = now();
    const days =
      pk.deliveryDays +
      addons.reduce((n, a) => n + a.days, 0) -
      (addons.some((a) => a.id === "add-rush") ? Math.round(pk.deliveryDays * 0.3) : 0);

    const payment: Payment = {
      id: id("pay-"),
      orderId,
      userId: me.id,
      method,
      status: "pending",
      amount: t.total,
      reference: (method === "transfer" ? "TRF-" : method === "wallet" ? "WLT-" : "CARD-") + randomBytes(3).toString("hex").toUpperCase(),
      createdAt,
    };
    const order: Order = {
      id: orderId,
      userId: me.id,
      serviceId: svc.id,
      packageId: pk.id,
      addonIds: addons.map((a) => a.id),
      brief,
      ...(needs.length ? { needs } : {}),
      ...(input.accepted === true ? { termsAt: createdAt } : {}),
      subtotal: t.subtotal,
      discount: t.discount,
      vat: t.vat,
      total: t.total,
      couponCode: coupon?.code,
      ...(gift ? { gift } : {}),
      ...(svc.openPrice ? { quote: { price: pk.price } } : {}),
      paymentId: payment.id,
      ...(held ? { hold: "paying" as const } : {}),
      stage: "received",
      history: [{ stage: "received", at: createdAt }],
      status: "active",
      messages: [welcomeMessage(orderId, me.name, createdAt)],
      seen: { client: createdAt },
      createdAt,
      dueAt: new Date(Date.now() + Math.max(days, 1) * 864e5).toISOString(),
    };
    await putDoc(q, "payment", payment.id, me.id, payment);
    await putDoc(q, "order", order.id, me.id, order);
    if (held) return { order, svc, pk };
    if (coupon) await putDoc(q, "coupon", coupon.id, null, { ...coupon, uses: coupon.uses + 1 });
    const n = notice(
      me.id,
      STAGE_TITLES.received,
      svc.openPrice
        ? { en: `We've received order ${orderId} for ${svc.name.en}. We'll review your idea and send you the final price.`, ar: `استلمنا الطلب ${orderId} لخدمة ${svc.name.ar}. نراجع فكرتك ونرسل لك السعر النهائي.` }
        : { en: `We've received order ${orderId} for ${svc.name.en}.`, ar: `استلمنا الطلب ${orderId} لخدمة ${svc.name.ar}.` },
      orderId,
    );
    await putDoc(q, "notice", n.id, me.id, n);
    return { order, svc, pk };
  });
  const origin = await siteOrigin();
  if (!order.hold) after(() => mailNewOrder({ order, service: svc, pkg: pk, customer: me, method, origin }));
  return { order, snapshot: await snapshotFor(me) };
}

/** What the payment page shows for one of the signed-in customer's orders. */
export async function paymentInfo(orderId: string) {
  const me = await requireUser();
  await ensureSchema();
  const order = await getDoc<Order>(db(), "order", str(orderId, 40, true));
  if (!order || order.userId !== me.id) return null;
  const [payment, wallet] = await Promise.all([getDoc<Payment>(db(), "payment", order.paymentId), getDoc<Wallet>(db(), "wallet", me.id)]);
  return {
    orderId: order.id,
    amount: order.total,
    status: payment?.status ?? "pending",
    enabled: tuwaiqConfig().enabled,
    needPhone: !mobile(me.phone),
    wallet: wallet?.balance ?? 0,
    cancelled: order.status === "cancelled",
    held: !!order.hold,
    claimed: !!order.hold && isShown(order) && payment?.status === "pending",
    accepted: order.hold === "accepted",
    waiting: awaitingPrice(order),
  };
}

/** A bill of this order that can still be paid. */
async function openBill(orderId: string, left = 0): Promise<Bill | undefined> {
  const r = await db().query("select data from docs where kind = 'bill' and data->>'orderId' = $1 order by created_at desc limit 20", [orderId]);
  return r.rows.map((x) => x.data as Bill).find((b) => !b.paidAt && !b.problem && Date.parse(b.until) > Date.now() + left);
}

/** Creates a Tuwaiq Pay bill for an unpaid order and returns the hosted payment page to send the customer to. */
export async function startPayment(
  orderId: string,
  input: { phone?: string; english?: boolean } = {},
): Promise<{ url: string } | { error: "paid" | "unavailable" | "gateway" | "phone"; reason?: string }> {
  const me = await requireUser();
  await ensureSchema();
  if (!tuwaiqConfig().enabled) return { error: "unavailable" };
  let order = await getDoc<Order>(db(), "order", str(orderId, 40, true));
  if (!order || order.userId !== me.id) return { error: "gateway" };
  if (awaitingPrice(order) || order.status === "cancelled") return { error: "unavailable" };
  // Tuwaiq Pay needs the customer's mobile number: the one on the account, or one given now, which the account then keeps.
  const saved = mobile(me.phone);
  const phone = saved ?? mobile(str(input?.phone, 40));
  if (!phone) return { error: "phone" };
  if (!saved) await db().query("update users set phone = $2 where id = $1", [me.id, phone]);
  if (order.quote) {
    // An open price stays as it is while the customer is on the payment page, or the amount they pay wouldn't match.
    await db().query("update docs set data = data || jsonb_build_object('openedAt', $2::text) where kind = 'payment' and id = $1", [order.paymentId, now()]);
    order = (await getDoc<Order>(db(), "order", order.id)) ?? order;
  }
  const payment = await getDoc<Payment>(db(), "payment", order.paymentId);
  if (payment?.status === "paid" || payment?.status === "refunded") return { error: "paid" };
  // Coming back to pay opens the same bill, so an order can't easily be paid twice.
  const open = await openBill(order.id, 60_000);
  if (open && Math.abs(open.amount - order.total) < 0.005) return { url: open.link };
  const origin = await siteOrigin();
  const key = randomBytes(18).toString("base64url");
  const r = await createBill({
    orderId: order.id,
    amount: order.total,
    customer: { name: me.name, phone },
    english: input?.english === true,
    redirectUrl: origin.startsWith("https://") ? `${origin}/pay/${encodeURIComponent(order.id)}/done?k=${key}` : undefined,
    key,
  });
  if (!r.ok) {
    if (await mailGate(`paydown:${r.code}`, 30)) after(() => mailPayDown({ orderId: order.id, code: r.code, detail: r.detail, origin }));
    return { error: "gateway", reason: r.reason ?? r.code };
  }
  await putDoc(db(), "bill", r.bill.id, null, r.bill);
  return { url: r.bill.link };
}

/** For the dashboard: orders whose payment page was opened with no confirmation since, and the last notice from Tuwaiq Pay. */
export async function paymentChecks() {
  await requireAdmin();
  await ensureSchema();
  const [orders, topups, notice, settled] = await Promise.all([unconfirmed(), unconfirmedTopUps(), lastNotice(), byReturn()]);
  return { list: [...orders, ...topups].sort((x, y) => y.at.localeCompare(x.at)), settled, notice };
}

/** The customer's own recent orders that aren't placed, as no payment has been confirmed for them. */
export async function myUnconfirmed() {
  const me = await requireUser();
  await ensureSchema();
  return unconfirmed(me.id);
}

/** The customer pays a held order by bank transfer instead: it becomes an order now, waiting for the transfer. */
export async function payByTransfer(orderId: string): Promise<Snapshot> {
  const me = await requireUser();
  await ensureSchema();
  const opened = await tx(async (q) => {
    const o = await getDoc<Order>(q, "order", str(orderId, 40, true), true);
    if (!o || o.userId !== me.id) throw new Error("Not found");
    const p = await getDoc<Payment>(q, "payment", o.paymentId, true);
    if (!o.hold || !p || p.status !== "pending") return null;
    const order = await openHeld(q, o);
    await putDoc(q, "payment", p.id, p.userId, { ...p, method: "transfer", reference: "TRF-" + randomBytes(3).toString("hex").toUpperCase(), createdAt: order.createdAt });
    const n = notice(me.id, STAGE_TITLES.received, { en: `We've received order ${o.id}. We'll start once your transfer arrives.`, ar: `استلمنا الطلب ${o.id}. نبدأ أول ما يوصل تحويلك.` }, o.id);
    await putDoc(q, "notice", n.id, me.id, n);
    return order;
  });
  if (opened) {
    const origin = await siteOrigin();
    after(() => mailOpened(opened, "transfer", false, origin));
  }
  return getSnapshot();
}

/* ---------------- wallet ---------------- */

/** Pays an unpaid order in full from the customer's wallet balance. */
export async function payWithWallet(orderId: string): Promise<{ snapshot: Snapshot } | { error: "paid" | "funds" | "notfound" }> {
  const me = await requireUser();
  await ensureSchema();
  const oid = str(orderId, 40, true);
  const r = await tx(async (q) => {
    await lockWallet(q, me.id);
    const order = await getDoc<Order>(q, "order", oid, true);
    if (!order || order.userId !== me.id || order.status === "cancelled" || awaitingPrice(order)) return { error: "notfound" as const };
    const p = await getDoc<Payment>(q, "payment", order.paymentId, true);
    if (!p) return { error: "notfound" as const };
    if (p.status === "paid") return { error: "paid" as const };
    const w = await getDoc<Wallet>(q, "wallet", me.id, true);
    if (!w || w.balance + 0.005 < order.total) return { error: "funds" as const };
    const at = now();
    const t: WalletTx = { id: id("wt-"), kind: "payment", amount: -order.total, orderId: order.id, at };
    await putDoc(q, "wallet", me.id, me.id, { ...w, balance: round2(w.balance - order.total), txs: [t, ...w.txs].slice(0, 300) });
    const paid: Payment = { ...p, status: "paid", method: "wallet", paidAt: at, reference: "WLT-" + t.id.slice(3).toUpperCase(), last4: undefined };
    await putDoc(q, "payment", p.id, p.userId, paid);
    const n = notice(
      me.id,
      { en: "Payment confirmed", ar: "تم تأكيد الدفع" },
      { en: `You paid ${order.id} from your NOVIX wallet. Work starts now.`, ar: `دفعت الطلب ${order.id} من محفظة NOVIX. بدأنا العمل الآن.` },
      order.id,
    );
    await putDoc(q, "notice", n.id, me.id, n);
    return { order: await openHeld(q, order), fresh: !!order.hold, paid };
  });
  if (!r.order) return { error: r.error };
  const { order: paidOrder, fresh, paid } = r;
  const origin = await siteOrigin();
  after(async () => {
    if (fresh) await mailOpened(paidOrder, "wallet", true, origin);
    const customer = await userById(me.id);
    if (customer) await mailPaid({ order: paidOrder, payment: paid, customer, origin });
  });
  return { snapshot: await getSnapshot() };
}

const ADMIN_KINDS: WalletTxKind[] = ["topup", "refund", "bonus", "cashback", "compensation", "adjust"];

/** Dashboard: credits a customer's wallet (top-up by transfer, refund, gift) or corrects it. */
export async function adjustWallet(input: { userId: string; amount: number; kind: WalletTxKind; note?: string; orderId?: string }): Promise<Snapshot> {
  await requireAdmin();
  await ensureSchema();
  const userId = str(input.userId, 60, true);
  if (!ADMIN_KINDS.includes(input.kind)) throw new Error("Invalid kind");
  const amount = round2(Number(input.amount));
  if (!Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 1_000_000) throw new Error("Invalid amount");
  if (input.kind !== "adjust" && amount < 0) throw new Error("Invalid amount");
  const note = opt(input.note, 200);
  if ((input.kind === "adjust" || amount < 0) && !note) throw new Error("Reason required");
  const why = note ? ` (${note})` : "";
  const orderId = opt(input.orderId, 40);
  const customer = await userById(userId);
  if (!customer) throw new Error("Not found");
  await tx(async (q) => {
    await lockWallet(q, userId);
    const w = (await getDoc<Wallet>(q, "wallet", userId, true)) ?? emptyWallet(userId);
    const balance = round2(w.balance + amount);
    if (balance < 0) throw new Error("Insufficient balance");
    if (orderId) {
      const o = await getDoc<Order>(q, "order", orderId);
      if (!o || o.userId !== userId) throw new Error("Not found");
    }
    const t: WalletTx = { id: id("wt-"), kind: input.kind, amount, note, orderId, at: now() };
    await putDoc(q, "wallet", userId, userId, { ...w, balance, txs: [t, ...w.txs].slice(0, 300) });
    const label: Record<string, L> = {
      topup: { en: "Top-up", ar: "شحن رصيد" },
      refund: { en: "Refund", ar: "استرداد" },
      bonus: { en: "Gift from NOVIX", ar: "هدية من NOVIX" },
      cashback: { en: "Cashback", ar: "كاش باك" },
      compensation: { en: "Compensation", ar: "تعويض" },
      adjust: { en: "Balance added", ar: "إضافة رصيد" },
    };
    const k = label[input.kind] ?? label.adjust;
    const on = orderId ? { en: ` on ${orderId}`, ar: ` على الطلب ${orderId}` } : { en: "", ar: "" };
    const n =
      amount > 0
        ? notice(
            userId,
            { en: `${k.en}: ${riyal(amount)} in your wallet`, ar: `${k.ar}: ${riyal(amount)} في محفظتك 🎉` },
            { en: `${k.en}${on.en}: ${riyal(amount)} was added to your NOVIX wallet${why}. Your balance is now ${riyal(balance)}.`, ar: `${k.ar}${on.ar}: أُضيف ${riyal(amount)} إلى محفظة NOVIX${why}. رصيدك الآن ${riyal(balance)}.` },
          )
        : notice(
            userId,
            { en: "Your wallet balance changed", ar: "تم تعديل رصيد محفظتك" },
            { en: `${riyal(-amount)} was deducted from your NOVIX wallet: ${note}. Your balance is now ${riyal(balance)}.`, ar: `خُصم ${riyal(-amount)} من محفظة NOVIX: ${note}. رصيدك الآن ${riyal(balance)}.` },
          );
    await putDoc(q, "notice", n.id, userId, n);
  });
  return getSnapshot();
}

/** Customer tops up their wallet with Apple Pay or a card. Until online top-ups exist this runs as a test payment. */
export async function topUpWallet(input: { amount: number; method: "applepay" | "card" }): Promise<{ snapshot: Snapshot } | { error: "unavailable" | "amount" }> {
  const me = await requireUser();
  await ensureSchema();
  const amount = round2(Number(input.amount));
  if (!Number.isFinite(amount) || amount < 5 || amount > 20_000) return { error: "amount" };
  const method = input.method === "applepay" ? "applepay" : "card";
  if (tuwaiqConfig().enabled || !(await walletDemoOn())) return { error: "unavailable" };
  await tx(async (q) => {
    await lockWallet(q, me.id);
    const w = (await getDoc<Wallet>(q, "wallet", me.id, true)) ?? emptyWallet(me.id);
    const balance = round2(w.balance + amount);
    const t: WalletTx = { id: id("wt-"), kind: "topup", amount, note: method === "applepay" ? "Apple Pay" : "Card", method, demo: true, at: now() };
    await putDoc(q, "wallet", me.id, me.id, { ...w, balance, txs: [t, ...w.txs].slice(0, 300) });
  });
  return { snapshot: await getSnapshot() };
}

/** Opens Tuwaiq Pay's page to pay for a wallet top-up. The balance is added when the payment is confirmed. */
export async function startTopUp(input: {
  amount: number;
  phone?: string;
  english?: boolean;
}): Promise<{ url: string; id: string } | { error: "unavailable" | "amount" | "phone" | "gateway"; reason?: string }> {
  const me = await requireUser();
  await ensureSchema();
  const amount = round2(Number(input?.amount));
  if (!Number.isFinite(amount) || amount < 5 || amount > 20_000) return { error: "amount" };
  if (!tuwaiqConfig().enabled) return { error: "unavailable" };
  const saved = mobile(me.phone);
  const phone = saved ?? mobile(str(input?.phone, 40));
  if (!phone) return { error: "phone" };
  if (!saved) await db().query("update users set phone = $2 where id = $1", [me.id, phone]);
  const mine = await db().query("select data from docs where kind = 'topup' and owner_id = $1 and created_at > now() - interval '1 day' order by created_at desc", [me.id]);
  // Going back and asking for the same amount opens the same bill.
  const last = mine.rows[0]?.data as TopUp | undefined;
  const open = last?.state === "open" && last.amount === amount ? await openBill(last.id, 60_000) : undefined;
  if (open && last) return { url: open.link, id: last.id };
  if (mine.rows.length >= 30) return { error: "gateway" };
  const t: TopUp = { id: "WTU-" + randomBytes(4).toString("hex").toUpperCase(), userId: me.id, amount, createdAt: now(), state: "open" };
  const origin = await siteOrigin();
  const key = randomBytes(18).toString("base64url");
  const r = await createBill({
    orderId: t.id,
    topup: true,
    amount,
    customer: { name: me.name, phone },
    english: input?.english === true,
    redirectUrl: origin.startsWith("https://") ? `${origin}/account/wallet?paid=${t.id}&k=${key}` : undefined,
    key,
  });
  if (!r.ok) {
    if (await mailGate(`paydown:${r.code}`, 30)) after(() => mailPayDown({ orderId: t.id, code: r.code, detail: r.detail, origin }));
    return { error: "gateway", reason: r.reason ?? r.code };
  }
  await putDoc(db(), "topup", t.id, me.id, t);
  await putDoc(db(), "bill", r.bill.id, null, r.bill);
  return { url: r.bill.link, id: t.id };
}

/** Where a customer's top-up stands. The bill's own key shows Tuwaiq Pay sent them back after paying, which adds the money at once. */
export async function checkTopUp(topUpId: string, opts: { key?: string } = {}): Promise<{ state: TopUp["state"]; amount: number }> {
  const me = await requireUser();
  await ensureSchema();
  const t = await getDoc<TopUp>(db(), "topup", str(topUpId, 40, true));
  if (!t || t.userId !== me.id) throw new Error("Not found");
  if (t.state === "paid") return { state: t.state, amount: t.amount };
  const r = await db().query("select data from docs where kind = 'bill' and data->>'orderId' = $1 order by created_at desc limit 1", [t.id]);
  const bill = r.rows[0]?.data as Bill | undefined;
  const key = str(opts?.key, 60);
  if (!bill || (t.state !== "accepted" && (!key || bill.key !== key))) return { state: t.state, amount: t.amount };
  await markTopUp(t.id, "accepted");
  await settleReturn(bill).catch((err) => console.error("Top-up not settled", bill.id, (err as Error)?.name));
  return { state: (await getDoc<TopUp>(db(), "topup", t.id))?.state ?? "accepted", amount: t.amount };
}

/** The customer's top-ups with no confirmation yet: those they paid, and the last one they opened today. */
export async function myTopUps(): Promise<Pick<TopUp, "id" | "amount" | "state">[]> {
  const me = await requireUser();
  await ensureSchema();
  const r = await db().query("select data from docs where kind = 'topup' and owner_id = $1 and data->>'state' <> 'paid' order by created_at desc limit 40", [me.id]);
  const all = r.rows.map((x) => x.data as TopUp);
  const recent = all.find((t) => t.state === "open" && Date.parse(t.createdAt) > Date.now() - 864e5);
  return all.filter((t) => t.state !== "open" || t === recent).map(({ id, amount, state }) => ({ id, amount, state }));
}

/** Dashboard: adds a top-up's balance after the owner found its bill paid in Tuwaiq Pay. */
export async function approveTopUp(topUpId: string): Promise<Snapshot> {
  await requireAdmin();
  await ensureSchema();
  const oid = str(topUpId, 40, true);
  const done = await tx(async (q) => {
    // Bill first, then top-up: the webhook locks them in the same order.
    const b = await q.query("select id from docs where kind = 'bill' and data->>'orderId' = $1 order by created_at desc limit 1", [oid]);
    const bill = b.rows[0] && (await getDoc<Bill>(q, "bill", b.rows[0].id, true));
    const t = await getDoc<TopUp>(q, "topup", oid, true);
    if (!bill || !t) throw new Error("Not found");
    if (t.state === "paid") return null;
    await putDoc(q, "bill", bill.id, null, { ...bill, paidAt: now() });
    return { ...(await creditTopUp(q, t, bill.id)), billId: bill.id };
  });
  if (done) {
    const origin = await siteOrigin();
    after(async () => {
      const customer = await userById(done.userId);
      if (customer) await mailTopUp({ ...done, customer, origin });
    });
  }
  return getSnapshot();
}

/** Dashboard: turns the test top-up on or off. */
export async function setWalletDemo(on: boolean): Promise<Snapshot> {
  await requireAdmin();
  await ensureSchema();
  await db().query("insert into meta(key, value) values ('wallet-test', $1) on conflict (key) do update set value = excluded.value", [on ? "1" : "0"]);
  return getSnapshot();
}

/* ---------------- iPhone widgets ---------------- */

/** Dashboard: a new private key for the owner's iPhone widgets. It only reads their numbers, and replaces the previous one. */
export async function connectPhone(): Promise<string> {
  const me = await requireAdmin();
  return newPhoneKey(me.id);
}

/** Dashboard: the widgets on the iPhone stop getting data. */
export async function disconnectPhone(): Promise<void> {
  const me = await requireAdmin();
  await dropPhoneKey(me.id);
}

export async function phoneConnected(): Promise<boolean> {
  const me = await requireAdmin();
  return hasPhoneKey(me.id);
}

/* ---------------- shorts ---------------- */

const SHORT_HREF = /^(\/[^\s]*|https:\/\/[^\s]+)$/;

/** Dashboard: creates or edits a video in the Shorts feed. Uploaded files arrive first through /api/shorts/upload. */
export async function saveShort(input: Omit<ShortItem, "order" | "createdAt"> & { order?: number }): Promise<Snapshot> {
  await requireAdmin();
  await ensureSchema();
  const sid = str(input.id, 40, true);
  if (!/^[a-z0-9-]+$/.test(sid)) throw new Error("Invalid id");
  const all = await listShorts(true);
  const prev = all.find((x) => x.id === sid);
  const href = str(input.href, 300) || "/checkout";
  if (!SHORT_HREF.test(href)) throw new Error("Invalid link");
  const src = str(input.src, 400, true);
  const poster = str(input.poster, 400);
  const ok = (u: string) => u.startsWith("/shorts/") || u.startsWith(`/api/shorts/${sid}/`) || /^https:\/\/\S+$/.test(u);
  if (!ok(src) || (poster && !ok(poster))) throw new Error("Invalid source");
  const item: ShortItem = {
    id: sid,
    title: { ar: str(input.title?.ar, 120), en: str(input.title?.en, 120) },
    caption: { ar: str(input.caption?.ar, 400), en: str(input.caption?.en, 400) },
    tags: (input.tags ?? []).map((x) => str(x, 40).replace(/^#/, "").trim()).filter(Boolean).slice(0, 8),
    href,
    src,
    poster,
    hidden: !!input.hidden,
    order: prev?.order ?? (all.length ? Math.min(...all.map((x) => x.order)) - 1 : 0),
    size: typeof input.size === "number" && input.size > 0 ? Math.min(Math.round(input.size), 60 * 1024 * 1024) : prev?.size,
    createdAt: prev?.createdAt ?? now(),
  };
  if (!item.title.ar && !item.title.en) throw new Error("Title required");
  await putDoc(db(), "short", sid, null, item);
  return getSnapshot();
}

/** Dashboard: shows or hides a video, or moves it to a new place in the feed. */
export async function arrangeShorts(ids: string[], hidden?: { id: string; hidden: boolean }): Promise<Snapshot> {
  await requireAdmin();
  await ensureSchema();
  const all = await listShorts(true);
  await tx(async (q) => {
    for (const s of all) {
      const i = ids.indexOf(s.id);
      const order = i === -1 ? ids.length + s.order : i;
      const h = hidden?.id === s.id ? hidden.hidden : s.hidden;
      if (order !== s.order || h !== s.hidden) await putDoc(q, "short", s.id, null, { ...s, order, hidden: h });
    }
  });
  return getSnapshot();
}

export async function removeShort(shortId: string): Promise<Snapshot> {
  await requireAdmin();
  await ensureSchema();
  const sid = str(shortId, 40, true);
  await deleteDoc(db(), "short", sid);
  await dropChunks(sid);
  return getSnapshot();
}

/**
 * Whether an order is paid, for a customer who came back from paying, which makes the order show in their account.
 * `accepted` means they came by the bill's own address, which Tuwaiq Pay only uses after a successful payment: the
 * order is marked paid at once, without waiting for the webhook. Without that address the owner is asked to look.
 */
export async function confirmPayment(
  orderId: string,
  opts: { key?: string; last?: boolean } = {},
): Promise<{ status: PaymentStatus; shown: boolean; accepted: boolean }> {
  const me = await requireUser();
  await ensureSchema();
  const order = await getDoc<Order>(db(), "order", str(orderId, 40, true));
  if (!order || order.userId !== me.id) throw new Error("Not found");
  const pid = order.paymentId;
  let status = (await getDoc<Payment>(db(), "payment", pid))?.status ?? "pending";
  let shown = isShown(order);
  let accepted = order.hold === "accepted";
  if (status !== "pending") return { status, shown, accepted };
  const origin = await siteOrigin();
  const ask = async (bill: Bill) => {
    if (await mailGate(`paycheck:${bill.id}`, 7 * 1440))
      await mailPayCheck({ orderId: order.id, billId: bill.id, amount: bill.amount, why: "waiting", listed: true, origin });
  };
  const key = str(opts?.key, 60);
  if (key && !accepted) {
    const r = await db().query("select data from docs where kind = 'bill' and data->>'orderId' = $1 and data->>'key' = $2", [order.id, key]);
    const bill = r.rows[0]?.data as Bill | undefined;
    if (bill) {
      await acceptHeld(order.id);
      shown = accepted = true;
      await settleReturn(bill).catch((err) => console.error("Order not settled", bill.id, (err as Error)?.name));
      status = (await getDoc<Payment>(db(), "payment", pid))?.status ?? "pending";
      if (status !== "pending") return { status, shown, accepted };
    }
  }
  if (!shown || opts?.last) {
    const bill = await openBill(order.id, -864e5);
    if (bill) {
      await claimHeld(order.id);
      shown = true;
      if (opts?.last) after(() => ask(bill));
    }
  }
  return { status, shown, accepted };
}

/* ---------------- orders ---------------- */

export async function setStage(orderId: string, stage: Stage, note?: string): Promise<Snapshot> {
  await requireAdmin();
  if (!STAGES.includes(stage)) throw new Error("Invalid stage");
  const text = opt(note, 500);
  const moved = await tx(async (q) => {
    const o = await getDoc<Order>(q, "order", str(orderId, 40, true), true);
    if (!o) throw new Error("Not found");
    const at = now();
    const next: Order = {
      ...o,
      stage,
      status: stage === "delivered" ? "completed" : o.status === "completed" ? "active" : o.status,
      history: [...o.history.filter((h) => STAGES.indexOf(h.stage) < STAGES.indexOf(stage)), { stage, at, note: text }],
    };
    await putDoc(q, "order", o.id, o.userId, next);
    const n = notice(o.userId, STAGE_TITLES[stage], text ? { en: text, ar: text } : { en: `Order ${o.id}`, ar: `الطلب ${o.id}` }, o.id);
    await putDoc(q, "notice", n.id, o.userId, n);
    return o.stage === stage && !text ? null : next;
  });
  if (moved) {
    const origin = await siteOrigin();
    after(async () => {
      const customer = await userById(moved.userId);
      if (customer) await mailStage({ order: moved, stage, note: text, customer, origin });
    });
  }
  return getSnapshot();
}

/** Deletes orders for good, with their payment, notifications, chat files and email records. Live orders count as cancelled: their customers get the cancellation email. */
export async function deleteOrders(orderIds: string[]): Promise<Snapshot> {
  await requireAdmin();
  const ids = (Array.isArray(orderIds) ? orderIds : []).map((x) => str(x, 40)).filter(Boolean).slice(0, 200);
  await purgeOrders(ids, true);
  return getSnapshot();
}

/** Deletes orders with their payments, notices and files. Live ones tell their customer, if `notify`. */
async function purgeOrders(ids: string[], notify: boolean) {
  const blobs: string[] = [];
  // Orders still in progress are cancelled by deleting them, so their customers are told.
  const live: Order[] = [];
  await tx(async (q) => {
    for (const oid of ids) {
      const o = await getDoc<Order>(q, "order", oid, true);
      if (!o) continue;
      if (o.status === "active") live.push(o);
      blobs.push(...(await dropOrderFiles(q, o.id)));
      await q.query("delete from docs where kind = 'notice' and data->>'orderId' = $1", [o.id]);
      await q.query("delete from docs where kind = 'payment' and (id = $1 or data->>'orderId' = $2)", [o.paymentId, o.id]);
      await q.query("delete from meta where key like $1", [`mail:msg:${o.id}:%`]);
      await deleteDoc(q, "order", o.id);
    }
  });
  await deleteBlobs(blobs);
  if (notify && live.length) {
    const origin = await siteOrigin();
    after(async () => {
      for (const o of live) {
        const customer = await userById(o.userId);
        if (customer) await mailCancelled({ order: { ...o, status: "cancelled" }, customer, origin, deleted: true });
      }
    });
  }
}

/** Dashboard: removes customer accounts for good, with their orders, wallet and notifications. Admins can't be removed here. */
export async function deleteCustomers(userIds: string[]): Promise<Snapshot> {
  const me = await requireAdmin();
  await ensureSchema();
  const ids = (Array.isArray(userIds) ? userIds : []).map((x) => str(x, 60)).filter((x) => x && x !== me.id).slice(0, 200);
  if (!ids.length) return getSnapshot();
  const r = await db().query("select id from users where id = any($1::text[]) and role <> 'admin'", [ids]);
  const targets = r.rows.map((x) => x.id as string);
  for (const uid of targets) {
    const orders = await listDocs<Order>(db(), "order", uid);
    await purgeOrders(orders.map((o) => o.id), false);
    const chats = await listDocs<SiteChat>(db(), "chat", uid);
    const blobs = await tx(async (q) => {
      const paths: string[] = [];
      for (const c of chats) paths.push(...(await dropChatFiles(q, c.id)));
      await q.query("delete from docs where owner_id = $1", [uid]);
      await q.query("delete from users where id = $1", [uid]);
      return paths;
    });
    await deleteBlobs(blobs);
  }
  return getSnapshot();
}

export async function setOrderStatus(orderId: string, status: Order["status"]): Promise<Snapshot> {
  await requireAdmin();
  if (!["active", "completed", "cancelled"].includes(status)) throw new Error("Invalid status");
  const cancelled = await tx(async (q) => {
    const o = await getDoc<Order>(q, "order", str(orderId, 40, true), true);
    if (!o) throw new Error("Not found");
    await putDoc(q, "order", o.id, o.userId, { ...o, status });
    return status === "cancelled" && o.status !== "cancelled" ? { ...o, status } : null;
  });
  if (cancelled) {
    const origin = await siteOrigin();
    after(async () => {
      const customer = await userById(cancelled.userId);
      if (customer) await mailCancelled({ order: cancelled, customer, origin });
    });
  }
  return getSnapshot();
}

function welcomeMessage(orderId: string, name: string, at: string): Message {
  const first = name.split(/\s+/)[0] || name;
  const l: L = {
    ar: `أهلاً ${first}! استلمنا طلبك ${orderId}، وهذه محادثتك المباشرة مع فريق NOVIX. أرسل لنا هنا أي سؤال، أو الشعار والنصوص وروابط المراجع، وسنرد عليك في أقرب وقت.`,
    en: `Hi ${first}! We've received order ${orderId}, and this is your direct chat with the NOVIX team. Send us any question here, or your logo, copy and reference links, and we'll get back to you shortly.`,
  };
  return { id: id("m-"), from: "team", text: l.en, l, at };
}

/** The live part of one order, for chat polling. */
export async function pollOrder(orderId: string) {
  const me = await requireUser();
  await ensureSchema();
  const o = await getDoc<Order>(db(), "order", str(orderId, 40, true));
  if (!o || (me.role !== "admin" && o.userId !== me.id)) return null;
  return { id: o.id, messages: o.messages, seen: o.seen ?? {}, stage: o.stage, history: o.history, status: o.status };
}

/** Marks the chat of an order as read by the caller's side. */
export async function markOrderSeen(orderId: string) {
  const me = await requireUser();
  const side = me.role === "admin" ? "team" : "client";
  await ensureSchema();
  await db().query(
    `update docs set data = jsonb_set(data, '{seen}', coalesce(data->'seen', '{}'::jsonb) || jsonb_build_object($3::text, $4::text))
       where kind = 'order' and id = $1 and ($2::boolean or owner_id = $5)`,
    [str(orderId, 40, true), me.role === "admin", side, now(), me.id],
  );
}

export async function addMessage(orderId: string, text: string, l?: L, fileIds?: string[]): Promise<Snapshot> {
  const me = await requireUser();
  const ids = Array.isArray(fileIds) ? fileIds.filter((x) => typeof x === "string").slice(0, 10) : [];
  const body = str(text, 2000, ids.length === 0);
  const from = me.role === "admin" ? "team" : "client";
  const both: L | undefined =
    from === "team" && l && typeof l === "object" ? { ar: str(l.ar, 2000, true), en: str(l.en, 2000, true) } : undefined;
  const sent = await tx(async (q) => {
    const o = await getDoc<Order>(q, "order", str(orderId, 40, true), true);
    if (!o || (me.role !== "admin" && o.userId !== me.id)) throw new Error("Not found");
    // Only files this user uploaded to this order, and not already sent.
    const files: FileRef[] = [];
    for (const fid of ids) {
      const f = await getDoc<StoredFile>(q, "file", str(fid, 40, true), true);
      if (!f || f.orderId !== o.id || f.uploadedBy !== me.id || f.attached) throw new Error("Invalid file");
      await putDoc(q, "file", f.id, f.ownerId, { ...f, attached: true });
      files.push({ id: f.id, name: f.name, type: f.type, size: f.size });
    }
    const at = now();
    const msg: Message = { id: id("m-"), from, text: body, at, ...(both ? { l: both } : {}), ...(files.length ? { files } : {}) };
    await putDoc(q, "order", o.id, o.userId, { ...o, messages: [...o.messages, msg], seen: { ...o.seen, [from]: at } });
    if (from === "team") {
      const fileLine = files.length ? `📎 ${files.map((f) => f.name).join("، ")}` : "";
      const en = (both?.en ?? body) || fileLine;
      const ar = (both?.ar ?? body) || fileLine;
      const n = notice(o.userId, { en: `New message on ${o.id}`, ar: `رسالة جديدة على ${o.id}` }, { en: en.slice(0, 140), ar: ar.slice(0, 140) }, o.id);
      await putDoc(q, "notice", n.id, o.userId, n);
    }
    return { order: o, msg };
  });
  // One email per conversation burst: at most every 10 minutes per order and direction.
  if (await mailGate(`mail:msg:${sent.order.id}:${from}`, 10)) {
    const origin = await siteOrigin();
    after(async () => {
      const customer = await userById(sent.order.userId);
      if (customer) await mailMessage({ order: sent.order, message: sent.msg, customer, origin });
    });
  }
  return getSnapshot();
}

/** Dashboard: sets the final price of an open-price order, or changes it while it's unpaid, and tells the customer. */
export async function setOrderPrice(input: { orderId: string; price: number; days: number }): Promise<{ snapshot: Snapshot } | { error: "paid" | "paying" }> {
  await requireAdmin();
  const price = round2(Number(input?.price));
  const days = Math.round(Number(input?.days));
  if (!(price > 0) || price > 1_000_000 || !(days >= 1) || days > 730) throw new Error("Invalid price");
  const r = await tx(async (q) => {
    const order = await getDoc<Order>(q, "order", str(input.orderId, 40, true), true);
    if (!order?.quote || order.status === "cancelled") throw new Error("Not found");
    const p = await getDoc<Payment>(q, "payment", order.paymentId, true);
    if (!p) throw new Error("Not found");
    if (p.status !== "pending") return { error: "paid" as const };
    if (p.openedAt && Date.now() - new Date(p.openedAt).getTime() < 30 * 60000) return { error: "paying" as const };
    if (await openBill(order.id)) return { error: "paying" as const };
    const t = quoteTotals(order, price, order.couponCode ? await findCoupon(q, order.couponCode) : null);
    const at = now();
    const next: Order = { ...order, ...t, quote: { price, set: at }, dueAt: new Date(Date.now() + days * 864e5).toISOString() };
    await putDoc(q, "order", order.id, order.userId, next);
    await putDoc(q, "payment", p.id, p.userId, { ...p, amount: t.total });
    const sum = t.total.toLocaleString("en-US");
    const n = notice(
      order.userId,
      { en: "Your final price is ready", ar: "السعر النهائي لمشروعك جاهز" },
      { en: `The final price for ${order.id} is ${riyal(sum)}. Pay from the order page and we'll start.`, ar: `السعر النهائي للطلب ${order.id} هو ${riyal(sum)}. ادفع من صفحة الطلب ونبدأ العمل.` },
      order.id,
    );
    await putDoc(q, "notice", n.id, order.userId, n);
    return { order: next };
  });
  if (!r.order) return { error: r.error };
  const { order } = r;
  const origin = await siteOrigin();
  after(async () => {
    const customer = await userById(order.userId);
    if (customer) await mailPrice({ order, customer, origin });
  });
  return { snapshot: await getSnapshot() };
}

export async function setPaymentStatus(paymentId: string, status: PaymentStatus): Promise<Snapshot> {
  await requireAdmin();
  if (!["paid", "pending", "refunded", "failed"].includes(status)) throw new Error("Invalid status");
  const paid = await tx(async (q) => {
    const p = await getDoc<Payment>(q, "payment", str(paymentId, 60, true), true);
    if (!p) throw new Error("Not found");
    if (status === "paid" && awaitingPrice((await getDoc<Order>(q, "order", p.orderId)) ?? undefined)) throw new Error("Set the price first");
    const at = now();
    const next: Payment = { ...p, status, paidAt: status === "paid" ? p.paidAt ?? at : p.paidAt };
    await putDoc(q, "payment", p.id, p.userId, next);
    if (status === "paid" && p.status !== "paid") {
      const n = notice(
        p.userId,
        { en: "Payment confirmed", ar: "تم تأكيد الدفع" },
        { en: `We've confirmed your payment for ${p.orderId}. Work starts now.`, ar: `تم تأكيد دفعتك للطلب ${p.orderId}. بدأنا العمل الآن.` },
        p.orderId,
      );
      await putDoc(q, "notice", n.id, p.userId, n);
      const o = await getDoc<Order>(q, "order", p.orderId, true);
      if (o) await openHeld(q, o);
      return { ...next, fresh: !!o?.hold };
    }
    return null;
  });
  if (paid) {
    const origin = await siteOrigin();
    after(async () => {
      const [order, customer] = await Promise.all([getDoc<Order>(db(), "order", paid.orderId), userById(paid.userId)]);
      if (order && paid.fresh) await mailOpened(order, paid.method, true, origin);
      if (order && customer) await mailPaid({ order, payment: paid, customer, origin });
    });
  }
  return getSnapshot();
}

/** Dashboard: send a sample email to the owner to check the setup. */
export async function sendTestEmail(): Promise<{ ok: true; to: string } | { error: "off" | "failed"; reason?: string }> {
  await requireAdmin();
  const r = await mailTest(await siteOrigin());
  if (r.ok) return { ok: true, to: r.to };
  return r.error === "off" ? { error: "off" } : { error: "failed", reason: (r.error ?? "").slice(0, 300) };
}

/* ---------------- notifications ---------------- */

export async function sendNotice(input: { userId: string | null; title: L; body: L }): Promise<Snapshot> {
  await requireAdmin();
  const userId = input?.userId ? str(input.userId, 60) : null;
  const n = notice(
    userId,
    { en: str(input?.title?.en, 140), ar: str(input?.title?.ar, 140) },
    { en: str(input?.body?.en, 1000), ar: str(input?.body?.ar, 1000) },
  );
  if (!n.title.en && !n.title.ar) throw new Error("Title required");
  await putDoc(db(), "notice", n.id, userId, n);
  return getSnapshot();
}

export async function removeNotice(noticeId: string): Promise<Snapshot> {
  await requireAdmin();
  await deleteDoc(db(), "notice", str(noticeId, 60, true));
  return getSnapshot();
}

export async function markNoticesRead(): Promise<Snapshot> {
  const me = await requireUser();
  await db().query(
    `update docs set data = jsonb_set(data, '{readBy}', coalesce(data->'readBy', '[]'::jsonb) || to_jsonb($1::text))
     where kind = 'notice' and (owner_id = $1::text or owner_id is null) and not coalesce(data->'readBy', '[]'::jsonb) ? $1::text`,
    [me.id],
  );
  return snapshotFor(me);
}

/* ---------------- contact ---------------- */

export async function submitInquiry(input: Omit<Inquiry, "id" | "createdAt" | "handled">): Promise<{ ok: true }> {
  await ensureSchema();
  const email = str(input?.email, 200);
  if (!isEmail(email)) throw new Error("Invalid email");
  const inq: Inquiry = {
    id: id("inq-"),
    name: str(input?.name, 120, true),
    email,
    company: opt(input?.company, 120),
    topic: str(input?.topic, 80),
    budget: opt(input?.budget, 80),
    message: str(input?.message, 4000, true),
    createdAt: now(),
    handled: false,
  };
  await putDoc(db(), "inquiry", inq.id, null, inq);
  if (await mailGate(`mail:inq:${email.toLowerCase()}`, 2)) {
    const origin = await siteOrigin();
    after(() => mailInquiry({ inquiry: inq, origin }));
  }
  return { ok: true };
}

export async function toggleInquiry(inquiryId: string): Promise<Snapshot> {
  await requireAdmin();
  await tx(async (q) => {
    const i = await getDoc<Inquiry>(q, "inquiry", str(inquiryId, 60, true), true);
    if (i) await putDoc(q, "inquiry", i.id, null, { ...i, handled: !i.handled });
  });
  return getSnapshot();
}

/* ---------------- admin password reset ---------------- */

/**
 * One-time reset for the owner's admin account. Needs ADMIN_RESET_CODE (set in Vercel by the owner)
 * and only works for an email listed in ADMIN_EMAILS. Each code works once.
 */
export async function resetAdminPassword(input: { email: string; code: string; password: string }): Promise<{ ok: true } | { error: "invalid" | "short" | "used" }> {
  await ensureSchema();
  const expected = process.env.ADMIN_RESET_CODE ?? "";
  const email = str(input?.email, 200).toLowerCase();
  const code = str(input?.code, 200);
  const password = String(input?.password ?? "");
  if (password.length < 8 || password.length > 200) return { error: "short" };
  const a = Buffer.from(code);
  const b = Buffer.from(expected);
  const codeOk = expected.length >= 24 && a.length === b.length && timingSafeEqual(a, b);
  if (!codeOk || roleFor(email) !== "admin") return { error: "invalid" };
  const used = createHash("sha256").update(expected).digest("hex");
  const userId = await tx(async (q) => {
    const mark = await q.query("insert into meta(key, value) values ($1, $2) on conflict do nothing returning key", [`reset:${used}`, now()]);
    if (!mark.rowCount) return "used" as const;
    const hash = await hashPassword(password);
    const r = await q.query("update users set password_hash = $2, role = 'admin' where lower(email) = $1 returning id", [email, hash]);
    if (r.rowCount) {
      await q.query("delete from sessions where user_id = $1", [r.rows[0].id]);
      return r.rows[0].id as string;
    }
    // No account with this email yet: the code proves it's the owner, so create the admin account.
    const newId = id("u-");
    await q.query("insert into users(id, email, name, role, password_hash) values ($1, $2, $3, 'admin', $4)", [newId, email, "NOVIX Admin", hash]);
    return newId;
  }).catch(() => null);
  if (userId === "used") return { error: "used" };
  if (!userId) return { error: "invalid" };
  await startSession(userId);
  return { ok: true };
}
