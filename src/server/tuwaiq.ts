import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { mobile } from "@/lib/phone";

/**
 * Tuwaiq Pay. The customer pays on Tuwaiq Pay's hosted page (mada, Visa, Mastercard, Apple Pay),
 * so card details never reach this server. We sign in, create a bill and send the customer to its
 * link. Its API can't be asked whether a bill was paid. Two things tell: its signed webhook, and that it sends the
 * customer back to the bill's own secret address, which it does only after a successful payment.
 */

const clean = (v: string | undefined) => (v ?? "").replace(/[^\x21-\x7E]/g, "");

let warned = false;

export const tuwaiqConfig = () => {
  // Pasting can bring spaces, line breaks or invisible direction marks, which make every request fail.
  const username = clean(process.env.TUWAIQ_USERNAME);
  const password = (process.env.TUWAIQ_PASSWORD ?? "").replace(/[\r\n\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "").trim();
  const webhookSecret = clean(process.env.TUWAIQ_WEBHOOK_SECRET);
  const api = (clean(process.env.TUWAIQ_API_URL) || "https://onboarding-prod.tuwaiqpay.com.sa").replace(/\/$/, "");
  // Without the webhook secret a payment could be taken and never confirmed, so all three are needed.
  const missing = [!username && "username", !password && "password", webhookSecret.length < 16 && "webhook secret (16 characters or more)"].filter(Boolean);
  if (missing.length && missing.length < 3 && !warned) {
    warned = true;
    console.warn("Tuwaiq Pay is off, still needs:", missing.join(", "));
  }
  return { enabled: !missing.length, username, password, webhookSecret, api };
};

export interface Bill {
  /** Tuwaiq Pay's bill number, also this record's id. */
  id: string;
  transactionId: string;
  merchantTransactionId?: string;
  /** The order it pays, or the wallet top-up when `topup` is set. */
  orderId: string;
  topup?: true;
  amount: number;
  link: string;
  /** In the address only Tuwaiq Pay has, which it sends the customer to after a successful payment. */
  key?: string;
  createdAt: string;
  /** After this the link can't be paid any more. */
  until: string;
  paidAt?: string;
  /** Taken as paid because Tuwaiq Pay sent the customer back, with no webhook for it so far. */
  byReturn?: true;
  /** What was wrong with the payment, once the owner has been told. */
  problem?: string;
}

type Result<T> = { ok: true; data: T } | { ok: false; status: number; reason?: string; from?: string };

/** What went wrong, for the owner: a short code and Tuwaiq Pay's own words. `reason` is only what the customer can act on. */
export type Refusal = { ok: false; code: string; detail: string; reason?: string };

async function call<T>(path: string, body: unknown, token?: string): Promise<Result<T>> {
  try {
    const res = await fetch(`${tuwaiqConfig().api}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => null)) as { data?: T; message?: unknown; error?: unknown; errors?: unknown } | null;
    if (res.ok && json?.data) return { ok: true, data: json.data };
    const said = [json?.message, json?.error, ...(Array.isArray(json?.errors) ? json.errors : [])].filter((x): x is string => typeof x === "string" && !!x);
    const reason = [...new Set(said)].join(" · ").slice(0, 300) || undefined;
    // An answer that isn't Tuwaiq Pay's usual JSON comes from something in front of it, a firewall say.
    const from = json ? "" : `No message (${res.headers.get("content-type") ?? "empty"}, ${res.headers.get("server") ?? "server not named"})`.slice(0, 150);
    console.error("Tuwaiq Pay error", path, res.status, reason ?? from);
    return { ok: false, status: res.status, reason, from };
  } catch (err) {
    // The name only: a message could carry part of the request.
    console.error("Tuwaiq Pay request failed", path, (err as { cause?: { code?: string } })?.cause?.code ?? (err as Error)?.name);
    return { ok: false, status: 0 };
  }
}

/** Signs in for each bill, as Tuwaiq Pay's own plugin does: a kept sign-in can stop working when another server signs in. */
async function accessToken(): Promise<{ ok: true; token: string } | Refusal> {
  const { username, password } = tuwaiqConfig();
  const email = username.includes("@");
  const r = await call<{ access_token?: string }>("/api/v1/auth/authenticate", {
    username: email ? username : (mobile(username) ?? username),
    userNameType: email ? "EMAIL" : "MOBILE",
    password,
  });
  if (!r.ok) return { ok: false, code: `LOGIN-${r.status}`, detail: r.reason ?? r.from ?? "" };
  const token = r.data.access_token;
  if (!token) return { ok: false, code: "LOGIN-NOTOKEN", detail: `Fields: ${Object.keys(r.data).join(", ")}`.slice(0, 200) };
  return { ok: true, token };
}

export async function createBill(input: {
  orderId: string;
  amount: number;
  customer: { name: string; phone: string };
  english: boolean;
  redirectUrl?: string;
  key: string;
  topup?: true;
}): Promise<{ ok: true; bill: Bill } | Refusal> {
  const body = {
    amount: input.amount,
    supportedPaymentMethods: ["MADA", "VISA", "MASTER"],
    description: `NOVIX ${input.orderId}`,
    customerName: input.customer.name.trim().slice(0, 100) || "NOVIX customer",
    customerMobilePhone: input.customer.phone,
    includeVat: false,
    continueWithMaxCharge: false,
    english: input.english,
    ...(input.redirectUrl ? { redirectUrl: input.redirectUrl } : {}),
  };
  type Created = { billId?: number; transactionId?: string; merchantTransactionId?: string; amount?: number; link?: string; createdAt?: string; expireDate?: string };
  let auth = await accessToken();
  if (!auth.ok) return auth;
  let r = await call<Created>("/api/v1/integration/bills", body, auth.token);
  // Refused at the door, so no bill was made: once more with a new sign-in.
  if (!r.ok && (r.status === 401 || r.status === 403)) {
    auth = await accessToken();
    if (!auth.ok) return auth;
    r = await call<Created>("/api/v1/integration/bills", body, auth.token);
  }
  // Only a refused bill (an amount outside the limits, say) is worth showing to the customer.
  if (!r.ok) return { ok: false, code: `BILL-${r.status}`, detail: r.reason ?? r.from ?? "", reason: r.status === 400 || r.status === 422 ? r.reason : undefined };
  const d = r.data;
  if (!d.billId || !d.transactionId || !d.link?.startsWith("https://") || Math.abs(Number(d.amount) - input.amount) > 0.005) {
    console.error("Tuwaiq Pay bill not as expected", input.orderId, d.billId, d.amount);
    return { ok: false, code: "BILL-SHAPE", detail: `Amount ${d.amount}, fields: ${Object.keys(d).join(", ")}`.slice(0, 300) };
  }
  // Its times carry no zone, so only the time between them is used.
  const life = Date.parse(d.expireDate ?? "") - Date.parse(d.createdAt ?? "");
  const at = Date.now();
  return {
    ok: true,
    bill: {
      id: String(d.billId),
      transactionId: d.transactionId,
      merchantTransactionId: d.merchantTransactionId,
      orderId: input.orderId,
      ...(input.topup ? { topup: true as const } : {}),
      amount: input.amount,
      link: d.link,
      key: input.key,
      createdAt: new Date(at).toISOString(),
      until: new Date(at + (life > 0 ? Math.min(life, 7 * 864e5) : 15 * 60_000)).toISOString(),
    },
  };
}

/** Whether a webhook carries the secret only Tuwaiq Pay and this site know. */
export function signedByTuwaiq(headers: Headers, body: string): boolean {
  const { webhookSecret } = tuwaiqConfig();
  if (webhookSecret.length < 16) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  const mac = createHmac("sha256", webhookSecret).update(body).digest();
  // The secret itself, or the body signed with it. The header's name is chosen in Tuwaiq Pay's dashboard, so any header may carry it.
  const good = [webhookSecret, mac.toString("hex"), mac.toString("base64")].map(h);
  return [...headers.values()].some((v) => {
    const got = h(clean(v.trim().replace(/^(Bearer |sha256=)/i, "")));
    return good.some((g) => timingSafeEqual(got, g));
  });
}
