import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { cacheLife, cacheTag } from "next/cache";
import { backendEnabled } from "./env";
import { createAdminClient } from "./supabase/admin";

/**
 * The Paystack secret key the owner saves in Admin → Payments.
 * Stored encrypted (AES-256-GCM) in public.payment_settings, which only the service role can read.
 * The encryption key is derived from the server's Supabase secret, so a copy of the database alone
 * can't reveal it. If that secret is ever rotated, the owner simply enters the Paystack key again.
 * PAYSTACK_SECRET_KEY in the environment still works and is used when nothing is saved here.
 */

export const PAYSTACK_KEY_RE = /^sk_(test|live)_[A-Za-z0-9]{20,80}$/;

function cipherKey() {
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("Supabase secret key is not configured");
  return createHash("sha256").update(`henrys-art/payment-settings/v1:${secret}`).digest();
}

export function encryptSecret(plain: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", cipherKey(), iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), data.toString("base64")].join(".");
}

function decryptSecret(stored: string): string | null {
  try {
    const [v, iv, tag, data] = stored.split(".");
    if (v !== "v1") return null;
    const d = createDecipheriv("aes-256-gcm", cipherKey(), Buffer.from(iv, "base64"));
    d.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([d.update(Buffer.from(data, "base64")), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export interface PaymentStatus {
  source: "dashboard" | "environment" | "none";
  mode: "test" | "live" | null;
  hint: string | null;
  /** Saved in the dashboard but can't be decrypted (server secret changed): re-enter it. */
  unreadable: boolean;
  updatedAt: string | null;
}

async function readRow() {
  const { data } = await createAdminClient().from("payment_settings").select("paystack_secret_enc, paystack_key_hint, paystack_mode, updated_at").eq("id", true).maybeSingle();
  return data;
}

export const keyHint = (key: string) => `${key.slice(0, 8)}…${key.slice(-4)}`;
const envKey = () => (PAYSTACK_KEY_RE.test(process.env.PAYSTACK_SECRET_KEY ?? "") ? process.env.PAYSTACK_SECRET_KEY! : null);

/** The key to charge with, read fresh on every payment call. Dashboard first, then the environment. */
export async function getPaystackSecret(): Promise<string | null> {
  if (backendEnabled) {
    try {
      const row = await readRow();
      const key = row?.paystack_secret_enc ? decryptSecret(row.paystack_secret_enc) : null;
      if (key) return key;
    } catch (e) {
      console.error("payment settings read failed", e instanceof Error ? e.message : e);
    }
  }
  return envKey();
}

/** For the owner's Payments page. Never returns the key itself. */
export async function getPaymentStatus(): Promise<PaymentStatus> {
  const row = backendEnabled ? await readRow().catch(() => null) : null;
  if (row?.paystack_secret_enc) {
    const ok = decryptSecret(row.paystack_secret_enc) != null;
    if (ok || !envKey())
      return { source: "dashboard", mode: (row.paystack_mode as "test" | "live") ?? null, hint: row.paystack_key_hint, unreadable: !ok, updatedAt: row.updated_at };
  }
  const env = envKey();
  if (env) return { source: "environment", mode: env.startsWith("sk_live_") ? "live" : "test", hint: keyHint(env), unreadable: false, updatedAt: null };
  return { source: "none", mode: null, hint: null, unreadable: false, updatedAt: null };
}

/** Whether checkout should offer card payment. Cached; Admin → Payments refreshes it with updateTag("payments"). */
export async function paymentsConfigured(): Promise<boolean> {
  "use cache";
  cacheLife("hours");
  cacheTag("payments");
  return (await getPaystackSecret()) != null;
}

/** Asks Paystack whether a secret key works, without moving money. */
export async function checkPaystackKey(key: string): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const res = await fetch("https://api.paystack.co/balance", { headers: { Authorization: `Bearer ${key}` }, cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (res.ok) return { ok: true };
    if (res.status === 401) return { ok: false, message: "Paystack didn't accept this key. Copy the Secret Key again from Paystack → Settings → API Keys & Webhooks." };
    return { ok: false, message: `Paystack answered with an error (${res.status}). Please try again in a minute.` };
  } catch {
    return { ok: false, message: "Couldn't reach Paystack to check the key. Check the connection and try again." };
  }
}
