import "server-only";
import { formatNaira } from "./format";
import { site } from "./site";
import { createAdminClient } from "./supabase/admin";

/**
 * Transactional email through Resend's HTTP API (https://resend.com/docs/api-reference).
 * Without RESEND_API_KEY and EMAIL_FROM this logs and does nothing, so the site still works.
 * Call from `after()` so customers never wait on email delivery.
 */
async function send(to: string | string[], subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    console.info(`[email skipped: not configured] ${subject}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, text, reply_to: process.env.EMAIL_REPLY_TO || undefined }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) console.error(`email failed (${res.status}): ${subject}`);
}

/** Studio inbox: STUDIO_EMAIL env, or the contact email set in the admin dashboard. */
async function studioInbox(): Promise<string | null> {
  if (process.env.STUDIO_EMAIL) return process.env.STUDIO_EMAIL;
  const { data } = await createAdminClient().from("site_settings").select("contact_email").maybeSingle();
  return data?.contact_email ?? null;
}

const footer = `\n\n${site.name}\n${site.address.street}, ${site.address.city}, ${site.address.state}\nWhatsApp: ${site.contact.phoneDisplay}`;

export async function emailOrderPaid(orderNumber: string) {
  const admin = createAdminClient();
  const { data: o } = await admin
    .from("orders")
    .select("order_number, email, full_name, total_kobo, delivery_kobo, delivery_fee_confirmed, fulfilment, needs_attention, order_items(title, quantity, unit_price_kobo)")
    .eq("order_number", orderNumber)
    .single();
  if (!o) return;
  const lines = (o.order_items ?? []).map((i) => `- ${i.title}${i.quantity > 1 ? ` × ${i.quantity}` : ""}: ${formatNaira(Number(i.unit_price_kobo) * i.quantity)}`).join("\n");
  const delivery =
    o.fulfilment === "pickup"
      ? "You chose to collect from the studio. We'll let you know when it's ready."
      : o.delivery_fee_confirmed
        ? `Delivery: ${formatNaira(Number(o.delivery_kobo))} (included).`
        : "The studio will contact you to confirm the delivery cost for your location.";

  await send(
    o.email,
    `Order ${o.order_number} confirmed`,
    `Hello ${o.full_name.split(" ")[0]},\n\nThank you for your order. Your payment has been received.\n\n${lines}\n\nTotal paid: ${formatNaira(Number(o.total_kobo))}\n${delivery}\n\nTrack your order any time at ${site.url}/track-order using your order number and this email address.${footer}`,
  );
  const studio = await studioInbox();
  if (studio) {
    await send(
      studio,
      `${o.needs_attention ? "[ACTION NEEDED] " : ""}New paid order ${o.order_number}`,
      `${o.full_name} (${o.email}) paid ${formatNaira(Number(o.total_kobo))}.\n\n${lines}\n\n${o.needs_attention ? "This order needs attention: see the admin note.\n\n" : ""}${o.delivery_fee_confirmed ? "" : "Delivery fee not set for this state: contact the customer.\n"}`,
    );
  }
}

export async function emailStudioAlert(subject: string, body: string) {
  const studio = await studioInbox();
  if (studio) await send(studio, subject, body);
}

const STATUS_TEXT: Record<string, string> = {
  processing: "is being prepared",
  ready: "is ready",
  shipped: "is on its way",
  delivered: "has been delivered",
  cancelled: "has been cancelled",
  refunded: "has been refunded",
};

export async function emailOrderStatus(orderNumber: string, status: string, note: string | null) {
  const { data: o } = await createAdminClient().from("orders").select("email, full_name, fulfilment").eq("order_number", orderNumber).single();
  if (!o || !STATUS_TEXT[status]) return;
  const ready = status === "ready" && o.fulfilment === "pickup" ? " for collection at the studio" : "";
  await send(
    o.email,
    `Your order ${orderNumber} ${STATUS_TEXT[status]}${ready}`,
    `Hello ${o.full_name.split(" ")[0]},\n\nYour order ${orderNumber} ${STATUS_TEXT[status]}${ready}.${note ? `\n\n${note}` : ""}\n\nTrack it at ${site.url}/track-order${footer}`,
  );
}

export async function emailCommissionUpdate(reference: string, message: string) {
  const { data: c } = await createAdminClient().from("commissions").select("email, full_name").eq("reference", reference).single();
  if (!c?.email) return;
  await send(c.email, `Update on your commission ${reference}`, `Hello ${c.full_name.split(" ")[0]},\n\n${message}${footer}`);
}
