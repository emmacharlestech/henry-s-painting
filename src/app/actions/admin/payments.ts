"use server";

import { updateTag } from "next/cache";
import type { AdminState } from "@/components/admin/forms";
import { audit, requireOwner } from "@/lib/admin";
import { PAYSTACK_KEY_RE, checkPaystackKey, encryptSecret, keyHint } from "@/lib/payment-settings";
import { createAdminClient } from "@/lib/supabase/admin";

const NOT_SET_UP = "The payments table isn't set up in the database yet. Ask your developer to apply migration 20261211000004_payment_settings.sql.";
const dbError = (e: { code?: string; message: string }) => (e.code === "PGRST205" || e.code === "42P01" ? NOT_SET_UP : e.message);

/** Owner only. Checks the key with Paystack, then stores it encrypted. The key is never sent back to the browser. */
export async function savePaystackKey(_: AdminState, form: FormData): Promise<AdminState> {
  const owner = await requireOwner("/admin/payments");
  const key = String(form.get("secret_key") ?? "").trim();
  if (key.startsWith("pk_")) return { ok: false, errors: { secret_key: "That's the Public Key. Paste the Secret Key (it starts with sk_live_ or sk_test_)." } };
  if (!PAYSTACK_KEY_RE.test(key)) return { ok: false, errors: { secret_key: "Paste the Secret Key from Paystack. It starts with sk_live_ or sk_test_." } };
  const check = await checkPaystackKey(key);
  if (!check.ok) return { ok: false, errors: { secret_key: check.message } };

  const mode = key.startsWith("sk_live_") ? "live" : "test";
  const { error } = await createAdminClient()
    .from("payment_settings")
    .upsert({ id: true, paystack_secret_enc: encryptSecret(key), paystack_key_hint: keyHint(key), paystack_mode: mode, updated_by: owner.id });
  if (error) return { ok: false, message: dbError(error) };
  await audit(owner, "connect", "paystack", null, { mode });
  updateTag("payments");
  return {
    ok: true,
    message: mode === "live" ? "Paystack is connected. Customers can now pay by card, bank transfer and USSD." : "Paystack is connected in TEST mode. Use Paystack's test cards; no real money moves. Switch to the live key when you're ready.",
  };
}

export async function disconnectPaystack(): Promise<AdminState> {
  const owner = await requireOwner("/admin/payments");
  const { error } = await createAdminClient().from("payment_settings").upsert({ id: true, paystack_secret_enc: null, paystack_key_hint: null, paystack_mode: null, updated_by: owner.id });
  if (error) return { ok: false, message: dbError(error) };
  await audit(owner, "disconnect", "paystack", null);
  updateTag("payments");
  return { ok: true, message: "Paystack is disconnected from the dashboard." };
}
