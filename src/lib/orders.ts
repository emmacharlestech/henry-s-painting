import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { after } from "next/server";
import { emailOrderPaid } from "./email";
import { backendEnabled } from "./env";
import { auditSnapshot, verifyTransaction } from "./paystack";
import { createAdminClient } from "./supabase/admin";
import { createPublicClient } from "./supabase/public";

export interface DeliveryZone {
  name: string;
  states: string[];
  feeKobo: number;
  estimatedDays: string | null;
}

/** Active delivery zones and whether shop pickup is offered (public data, cached). */
export async function getCheckoutOptions(): Promise<{ zones: DeliveryZone[]; pickupEnabled: boolean; pickupNote: string | null }> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  if (!backendEnabled) return { zones: [], pickupEnabled: false, pickupNote: null };
  const db = createPublicClient();
  const [zones, settings] = await Promise.all([
    db.from("delivery_zones").select("name, states, fee_kobo, estimated_days").eq("is_active", true).order("sort_order"),
    db.from("site_settings").select("pickup_enabled, pickup_note").maybeSingle(),
  ]);
  return {
    zones: (zones.data ?? []).map((z) => ({ name: z.name, states: z.states, feeKobo: Number(z.fee_kobo), estimatedDays: z.estimated_days })),
    pickupEnabled: Boolean(settings.data?.pickup_enabled),
    pickupNote: settings.data?.pickup_note ?? null,
  };
}

export type PaymentOutcome =
  | { status: "paid"; orderNumber: string; email: string }
  | { status: "pending"; orderNumber?: string }
  | { status: "failed"; orderNumber?: string; reason: string }
  | { status: "unknown" };

const REF_RE = /^HA-\d{6}-[0-9a-f]{10}$/;

/**
 * The single place a payment becomes "paid". Asks Paystack directly (never trusts the
 * browser), then records it with the idempotent confirm_payment() database function.
 * Used by both the customer's return page and the webhook.
 */
export async function settlePayment(reference: string): Promise<PaymentOutcome> {
  if (!REF_RE.test(reference)) return { status: "unknown" };
  const admin = createAdminClient();
  const { data: payment } = await admin.from("payments").select("status, orders(order_number, email)").eq("reference", reference).maybeSingle();
  if (!payment) return { status: "unknown" };
  const order = (Array.isArray(payment.orders) ? payment.orders[0] : payment.orders) as { order_number: string; email: string } | null;
  if (payment.status === "success" && order) return { status: "paid", orderNumber: order.order_number, email: order.email };

  const tx = await verifyTransaction(reference);
  if (tx.status === "success") {
    const { data, error } = await admin.rpc("confirm_payment", {
      p_reference: reference,
      p_amount_kobo: tx.amount,
      p_currency: tx.currency,
      p_channel: tx.channel,
      p_paid_at: tx.paid_at,
      p_response: auditSnapshot(tx),
    });
    if (error) throw new Error(`confirm_payment failed: ${error.message}`);
    const result = data as { status: string; order_number?: string; email?: string };
    if (result.status === "paid") {
      // First confirmation: refresh availability in the catalogue and send emails after responding.
      revalidateTag("catalog", "max");
      after(() => emailOrderPaid(result.order_number!).catch((e) => console.error("order email failed", e)));
    }
    if (result.status === "paid" || result.status === "already") {
      return { status: "paid", orderNumber: result.order_number!, email: result.email! };
    }
    if (result.status === "mismatch") {
      return { status: "failed", orderNumber: result.order_number, reason: "The amount paid did not match the order. The studio has been alerted and will contact you." };
    }
    return { status: "unknown" };
  }
  if (tx.status === "failed" || tx.status === "abandoned" || tx.status === "reversed") {
    await admin.rpc("fail_payment", { p_reference: reference, p_status: tx.status === "reversed" ? "reversed" : tx.status, p_response: auditSnapshot(tx) });
    return { status: "failed", orderNumber: order?.order_number, reason: tx.gateway_response ?? "The payment was not completed." };
  }
  return { status: "pending", orderNumber: order?.order_number };
}
