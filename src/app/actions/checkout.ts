"use server";

import { headers } from "next/headers";
import { revalidateTag } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { backendEnabled } from "@/lib/env";
import { initializeTransaction, newReference, paymentsEnabled } from "@/lib/paystack";
import { withinRateLimit } from "@/lib/request";
import { site } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { EMAIL_RE, validateCheckout, type CheckoutInput, type Errors } from "@/lib/validation";

export type CheckoutResult = { ok: true; redirectTo: string } | { ok: false; errors?: Errors; message?: string };

const DB_ERRORS: Record<string, string> = {
  CART_EMPTY: "Your cart is empty.",
  CART_TOO_LARGE: "Please split very large orders, or contact the studio.",
  BAD_QUANTITY: "One of the quantities in your cart isn't available. Please check your cart.",
  PICKUP_UNAVAILABLE: "Collection from the studio isn't available right now. Please choose delivery.",
  ADDRESS_REQUIRED: "Enter your full delivery address.",
};

/**
 * Creates the order (prices, stock and delivery fee are worked out in the database),
 * starts a Paystack transaction on the server and returns Paystack's checkout URL.
 * Nothing here marks an order paid: only settlePayment() does, after verifying with Paystack.
 */
export async function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  if (!backendEnabled || !(await paymentsEnabled())) return { ok: false, message: "Online payment isn't available yet. Please order on WhatsApp." };
  if (input.website) return { ok: false, message: "Please try again." };
  const errors = validateCheckout(input);
  if (Object.keys(errors).length) return { ok: false, errors };
  const items = (input.items ?? []).filter((i) => /^[a-z0-9-]{1,120}$/.test(i.slug) && Number.isInteger(i.qty));
  if (!items.length) return { ok: false, message: DB_ERRORS.CART_EMPTY };
  if (!(await withinRateLimit("checkout", 10, 3600))) return { ok: false, message: "Too many checkout attempts. Please wait a few minutes." };

  const user = await getSessionUser();
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("create_order", {
    p: {
      user_id: user?.id ?? null,
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      full_name: input.name.trim(),
      fulfilment: input.fulfilment,
      address: input.fulfilment === "delivery" ? { line1: input.address.trim(), city: input.city.trim(), state: input.state } : null,
      note: input.notes.trim(),
      items,
    },
  });

  if (error) {
    const code = error.message.split(":")[0];
    if (code === "UNAVAILABLE") {
      const title = error.message.slice("UNAVAILABLE:".length).trim();
      revalidateTag("catalog", "max");
      return { ok: false, message: `Sorry, “${title}” has just been sold or reserved by another buyer. Please remove it from your cart and try again.` };
    }
    if (DB_ERRORS[code]) return { ok: false, message: DB_ERRORS[code] };
    console.error("create_order failed", error.message);
    return { ok: false, message: "We couldn't create your order. Please try again." };
  }

  const order = data as { order_id: string; order_number: string; total_kobo: number };
  const reference = newReference(order.order_number);
  const origin = (await headers()).get("origin") ?? site.url;

  try {
    const { error: payError } = await admin.from("payments").insert({ order_id: order.order_id, reference, amount_kobo: order.total_kobo });
    if (payError) throw new Error(payError.message);
    const tx = await initializeTransaction({
      email: input.email.trim().toLowerCase(),
      amountKobo: order.total_kobo,
      reference,
      callbackUrl: `${origin}/checkout/success`,
      metadata: { order_number: order.order_number, cancel_action: `${origin}/checkout/failed?reference=${reference}` },
    });
    revalidateTag("catalog", "max"); // reserved originals show as reserved
    return { ok: true, redirectTo: tx.authorization_url };
  } catch (e) {
    console.error("payment initialisation failed", e instanceof Error ? e.message : e);
    await admin.rpc("fail_payment", { p_reference: reference, p_status: "failed", p_response: { error: "initialize_failed" } });
    return { ok: false, message: "We couldn't connect to the payment provider. Please try again in a moment." };
  }
}

/* ------------------------------ Tracking ------------------------------ */

export type TrackResult =
  | {
      ok: true;
      order: {
        order_number: string;
        status: string;
        created_at: string;
        fulfilment: string;
        total_kobo: number;
        delivery_fee_confirmed: boolean;
        items: { title: string; quantity: number }[];
        history: { status: string; note: string | null; at: string }[];
      };
    }
  | { ok: false; message: string };

export async function trackOrder(input: { orderNumber: string; email: string }): Promise<TrackResult> {
  if (!backendEnabled) return { ok: false, message: "Order tracking isn't available yet." };
  const number = input.orderNumber.trim().toUpperCase();
  const email = input.email.trim().toLowerCase();
  if (!/^HA-\d{6}$/.test(number) || !EMAIL_RE.test(email)) {
    return { ok: false, message: "Enter your order number (like HA-001001) and the email you used at checkout." };
  }
  if (!(await withinRateLimit("track", 20, 3600))) return { ok: false, message: "Too many lookups. Please wait a few minutes." };
  const { data } = await createAdminClient().rpc("track_order", { p_number: number, p_email: email });
  if (!data) return { ok: false, message: "We couldn't find an order with that number and email. Check both and try again." };
  return { ok: true, order: data };
}
