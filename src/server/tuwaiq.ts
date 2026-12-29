import { createHash, timingSafeEqual } from "node:crypto";
import { mobile } from "@/lib/phone";

/**
 * Tuwaiq Pay. The customer pays on Tuwaiq Pay's hosted page (mada, Visa, Mastercard, Apple Pay),
 * so card details never reach this server. We sign in, create a bill and send the customer to its
 * link. Its API can't be asked whether a bill was paid: only its signed webhook confirms a payment.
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
  orderId: string;
  amount: number;
  link: string;
  createdAt: string;
  /** After this the link can't be paid any more. */
  until: string;
  paidAt?: string;
  /** What was wrong with the payment, once the owner has been told. */
  problem?: string;
}

type Result<T> = { ok: true; data: T } | { ok: false; status: number; reason?: string };

async function call<T>(path: string, body: unknown, token?: string): Promise<Result<T>> {
  try {
    const res = await fetch(`${tuwaiqConfig().api}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => null)) as { data?: T; message?: unknown } | null;
    if (res.ok && json?.data) return { ok: true, data: json.data };
    const reason = typeof json?.message === "string" ? json.message.slice(0, 200) : undefined;
    console.error("Tuwaiq Pay error", path, res.status, reason ?? "");
    return { ok: false, status: res.status, reason };
  } catch (err) {
    // The name only: a message could carry part of the request.
    console.error("Tuwaiq Pay request failed", path, (err as { cause?: { code?: string } })?.cause?.code ?? (err as Error)?.name);
    return { ok: false, status: 0 };
  }
}

let session: { token: string; until: number } | null = null;

async function accessToken(fresh = false): Promise<string | null> {
  if (!fresh && session && session.until > Date.now()) return session.token;
  session = null;
  const { username, password } = tuwaiqConfig();
  const email = username.includes("@");
  const r = await call<{ access_token?: string }>("/api/v1/auth/authenticate", {
    username: email ? username : (mobile(username) ?? username),
    userNameType: email ? "EMAIL" : "MOBILE",
    password,
  });
  const token = r.ok ? r.data.access_token : undefined;
  if (!token) return null;
  session = { token, until: Date.now() + 5 * 60_000 };
  return token;
}

export async function createBill(input: {
  orderId: string;
  amount: number;
  customer: { name: string; phone: string };
  english: boolean;
  redirectUrl?: string;
}): Promise<{ ok: true; bill: Bill } | { ok: false; reason?: string }> {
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
  type Created = { billId?: number; transactionId?: string; amount?: number; link?: string; createdAt?: string; expireDate?: string };
  let token = await accessToken();
  if (!token) return { ok: false };
  let r = await call<Created>("/api/v1/integration/bills", body, token);
  if (!r.ok && r.status === 401) {
    token = await accessToken(true);
    if (!token) return { ok: false };
    r = await call<Created>("/api/v1/integration/bills", body, token);
  }
  // Only a refused bill (an amount over the limit, say) is worth showing to the customer.
  if (!r.ok) return { ok: false, reason: r.status === 400 ? r.reason : undefined };
  const d = r.data;
  if (!d.billId || !d.transactionId || !d.link?.startsWith("https://") || Math.abs(Number(d.amount) - input.amount) > 0.005) {
    console.error("Tuwaiq Pay bill not as expected", input.orderId, d.billId, d.amount);
    return { ok: false };
  }
  // Its times carry no zone, so only the time between them is used.
  const life = Date.parse(d.expireDate ?? "") - Date.parse(d.createdAt ?? "");
  const at = Date.now();
  return {
    ok: true,
    bill: {
      id: String(d.billId),
      transactionId: d.transactionId,
      orderId: input.orderId,
      amount: input.amount,
      link: d.link,
      createdAt: new Date(at).toISOString(),
      until: new Date(at + (life > 0 ? Math.min(life, 7 * 864e5) : 15 * 60_000)).toISOString(),
    },
  };
}

/** Whether a webhook carries the secret only Tuwaiq Pay and this site know. */
export function signedByTuwaiq(headers: Headers): boolean {
  const { webhookSecret } = tuwaiqConfig();
  const got = headers.get("x-webhook-signature") ?? headers.get("x-signature");
  if (webhookSecret.length < 16 || !got) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(got.trim()), h(webhookSecret));
}
