import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getPaystackSecret, paymentsConfigured } from "./payment-settings";

/**
 * Paystack server helpers. The secret key is only ever read here, on the server.
 * Docs: https://paystack.com/docs/api/transaction/ and /docs/payments/webhooks/
 */
const API = "https://api.paystack.co";

/** The key saved in Admin → Payments, or PAYSTACK_SECRET_KEY from the environment. */
async function secretKey() {
  const key = await getPaystackSecret();
  if (!key) throw new Error("Paystack is not connected (Admin → Payments)");
  return key;
}

export const paymentsEnabled = paymentsConfigured;

/** Unique, unguessable transaction reference tied to the order number. */
export function newReference(orderNumber: string) {
  return `${orderNumber}-${randomBytes(5).toString("hex")}`;
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${await secretKey()}`, "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const body = (await res.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: T };
  if (!res.ok || !body.status || !body.data) {
    throw new Error(`Paystack ${path.split("?")[0]} failed: ${res.status} ${body.message ?? ""}`.trim());
  }
  return body.data;
}

export async function initializeTransaction(input: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}) {
  return call<{ authorization_url: string; access_code: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo,
      currency: "NGN",
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
  });
}

export interface VerifiedTransaction {
  status: "success" | "failed" | "abandoned" | "reversed" | "ongoing" | "pending" | "processing" | "queued";
  reference: string;
  amount: number;
  currency: string;
  channel: string | null;
  paid_at: string | null;
  gateway_response: string | null;
  id: number;
}

/** Asks Paystack directly whether a transaction succeeded. Never trust the browser for this. */
export async function verifyTransaction(reference: string) {
  return call<VerifiedTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

/** Paystack signs webhook bodies with HMAC-SHA512 of the raw body using the secret key. */
export async function isValidWebhookSignature(rawBody: string, signature: string | null) {
  if (!signature) return false;
  const key = await getPaystackSecret();
  if (!key) return false;
  const expected = createHmac("sha512", key).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Keeps only what we need from Paystack's response for the audit trail (no card data). */
export function auditSnapshot(t: VerifiedTransaction) {
  return {
    id: t.id,
    status: t.status,
    reference: t.reference,
    amount: t.amount,
    currency: t.currency,
    channel: t.channel,
    paid_at: t.paid_at,
    gateway_response: t.gateway_response,
  };
}
