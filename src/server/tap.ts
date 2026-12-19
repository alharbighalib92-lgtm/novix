/**
 * Tap Payments. The customer pays on Tap's hosted page (mada, Visa, Mastercard, Apple Pay),
 * so card details never reach this server. We create a charge, send the customer to Tap,
 * and when they come back we re-read the charge with the secret key before marking anything paid.
 */

const API = "https://api.tap.company/v2";

export const tapConfig = () => {
  const secret = process.env.TAP_SECRET_KEY ?? "";
  return { enabled: !!secret, secret, live: secret.startsWith("sk_live_") };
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

async function call<T>(path: string, init?: RequestInit): Promise<T | null> {
  const { secret } = tapConfig();
  if (!secret) return null;
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json", accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("Tap API error", res.status, path);
    return null;
  }
  return (await res.json()) as T;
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

export function getTapCharge(id: string) {
  if (!/^chg_[\w]{6,80}$/.test(id)) return Promise.resolve(null);
  return call<TapCharge>(`/charges/${encodeURIComponent(id)}`);
}
