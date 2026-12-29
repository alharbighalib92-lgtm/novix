import { createHash } from "node:crypto";
import type { PoolClient } from "pg";
import { db, getDoc, putDoc } from "./db";
import { id, now } from "./util";
import { riyal } from "@/lib/format";
import type { Notice, Wallet, WalletTx } from "@/lib/types";

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** The number printed on a customer's wallet card: stable per account, not a payment card number. */
function walletNumber(userId: string) {
  const h = createHash("sha256").update("novix-wallet:" + userId).digest();
  let d = "";
  for (let i = 0; d.length < 12; i++) d += String(h[i] % 10);
  return `5260 ${d.slice(0, 4)} ${d.slice(4, 8)} ${d.slice(8, 12)}`;
}

export const emptyWallet = (userId: string): Wallet => ({ userId, balance: 0, number: walletNumber(userId), txs: [], createdAt: now() });

/** Serialises every change to one customer's wallet, including the first one that creates it. */
export const lockWallet = (q: Parameters<typeof getDoc>[0], userId: string) => q.query("select pg_advisory_xact_lock(hashtext($1))", ["wallet:" + userId]);

/** A wallet top-up paid online. Its money is added once, when Tuwaiq Pay's notice or the owner confirms the payment. */
export interface TopUp {
  id: string;
  userId: string;
  amount: number;
  createdAt: string;
  /** "claimed": the customer says they paid. "accepted": Tuwaiq Pay sent them back, as it does after a successful payment. */
  state: "open" | "claimed" | "accepted" | "paid";
  paidAt?: string;
}

/** Adds a top-up's money to the wallet. The caller has locked the top-up and checked it isn't paid. */
export async function creditTopUp(q: PoolClient, t: TopUp, billId: string) {
  const at = now();
  await lockWallet(q, t.userId);
  const w = (await getDoc<Wallet>(q, "wallet", t.userId, true)) ?? emptyWallet(t.userId);
  const balance = round2(w.balance + t.amount);
  const line: WalletTx = { id: id("wt-"), kind: "topup", amount: t.amount, note: `TWQ-${billId}`, method: "card", at };
  await putDoc(q, "wallet", t.userId, t.userId, { ...w, balance, txs: [line, ...w.txs].slice(0, 300) });
  await putDoc(q, "topup", t.id, t.userId, { ...t, state: "paid", paidAt: at });
  const n: Notice = {
    id: id("n-"),
    userId: t.userId,
    title: { en: `Top-up: ${riyal(t.amount)} in your wallet`, ar: `شحن رصيد: ${riyal(t.amount)} في محفظتك` },
    body: { en: `${riyal(t.amount)} was added to your NOVIX wallet. Your balance is now ${riyal(balance)}.`, ar: `أُضيف ${riyal(t.amount)} إلى محفظة NOVIX. رصيدك الآن ${riyal(balance)}.` },
    createdAt: at,
    readBy: [],
  };
  await putDoc(q, "notice", n.id, t.userId, n);
  return { amount: t.amount, balance, userId: t.userId };
}

/** Moves an unpaid top-up on, never back. */
export const markTopUp = (topUpId: string, state: "claimed" | "accepted") =>
  db().query("update docs set data = data || jsonb_build_object('state', $2::text) where kind = 'topup' and id = $1 and data->>'state' = any($3::text[])", [
    topUpId,
    state,
    state === "accepted" ? ["open", "claimed"] : ["open"],
  ]);
