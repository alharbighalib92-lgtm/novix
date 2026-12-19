/**
 * Tap Payments. The customer pays on Tap's hosted page (mada, Visa, Mastercard, Apple Pay),
 * so card details never reach this server. We create a charge, send the customer to Tap,
 * and when they come back we re-read the charge with the secret key before marking anything paid.
 */

const API = "https://api.tap.company/v2";

export const tapConfig = () => {
  // Keys are plain ASCII. Pasting can bring spaces, line breaks or invisible direction marks
  // (common when copying from an Arabic page), and any of those makes every request fail.
  const raw = process.env.TAP_SECRET_KEY ?? "";
  const secret = raw.replace(/[^\x21-\x7E]/g, "");
  return { enabled: !!secret, secret, live: secret.startsWith("sk_live_"), wellFormed: /^sk_(test|live)_[A-Za-z0-9]+$/.test(secret) };
};

export interface TapCharge {
  id: string;
  status: string; // INITIATED, CAPTURED, AUTHORIZED, DECLINED, FAILED, CANCELLED, ABANDONED, ...
  amount: number;
  currency: string;
  metadata?: Record<string, string> | null;
  reference?: { order?: string; transaction?: string } | null;
  transaction?: { url?: string } | null;
  source?: { payment_method?: string; payment_type?: string } | null;
  card?: { last_four?: string } | null;
  response?: { code?: string; message?: string } | null;
}

export type TapResult<T> = { ok: true; data: T } | { ok: false; reason: string };

async function call<T>(path: string, init?: RequestInit): Promise<TapResult<T>> {
  const { secret } = tapConfig();
  if (!secret) return { ok: false, reason: "no key" };
  try {
    const res = await fetch(`${API}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json", accept: "application/json" },
      cache: "no-store",
    });
    const body = (await res.json().catch(() => null)) as (T & { errors?: { code?: string; description?: string }[] }) | null;
    if (!res.ok || !body) {
      const e = body?.errors?.[0];
      let reason = `Tap ${res.status}${e ? `: ${e.code ?? ""} ${e.description ?? ""}`.trimEnd() : ""}`;
      // On a rejected key, say what kind of key is set (its public prefix and length only) to help fix it.
      if (res.status === 401) reason += ` (key type: ${secret.match(/^[a-z]{2}_(test|live)_/)?.[0] ?? "unknown prefix"}, ${secret.length} chars)`;
      console.error("Tap API error", path, reason);
      return { ok: false, reason };
    }
    return { ok: true, data: body };
  } catch (err) {
    // Never echo the error message itself: for a bad header it contains the key.
    const code = (err as { cause?: { code?: string } })?.cause?.code;
    const { wellFormed } = tapConfig();
    console.error("Tap request failed", path, code ?? (err as Error)?.name);
    return { ok: false, reason: !wellFormed ? "key format: expected sk_test_… or sk_live_…" : `network ${code ?? (err as Error)?.name ?? ""}`.trim() };
  }
}

export function createTapCharge(input: {
  orderId: string;
  amount: number;
  customer: { name: string; email: string };
  redirectUrl: string;
  webhookUrl?: string;
}) {
  const [first, ...rest] = input.customer.name.trim().split(/\s+/);
  return call<TapCharge>("/charges", {
    method: "POST",
    body: JSON.stringify({
      amount: input.amount,
      currency: "SAR",
      customer_initiated: true,
      threeDSecure: true,
      save_card: false,
      description: `NOVIX order ${input.orderId}`,
      metadata: { order_id: input.orderId },
      reference: { transaction: `${input.orderId}-${Date.now()}`, order: input.orderId },
      receipt: { email: true, sms: false },
      customer: { first_name: first || "Customer", last_name: rest.join(" ") || undefined, email: input.customer.email },
      source: { id: "src_all" },
      ...(input.webhookUrl ? { post: { url: input.webhookUrl } } : {}),
      redirect: { url: input.redirectUrl },
    }),
  });
}

export async function getTapCharge(id: string): Promise<TapCharge | null> {
  if (!/^chg_[\w]{6,80}$/.test(id)) return null;
  const r = await call<TapCharge>(`/charges/${encodeURIComponent(id)}`);
  return r.ok ? r.data : null;
}
