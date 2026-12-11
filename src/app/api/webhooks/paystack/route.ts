import { NextResponse, type NextRequest } from "next/server";
import { settlePayment } from "@/lib/orders";
import { isValidWebhookSignature, paymentsEnabled } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Paystack webhook (set in Paystack dashboard → Settings → API Keys & Webhooks).
 * 1. Rejects requests whose x-paystack-signature doesn't match the raw body.
 * 2. Records each event once (unique event_key), so retries are harmless.
 * 3. Settles charge events through settlePayment(), which re-verifies with Paystack.
 * Responds 200 quickly for valid events; Paystack retries non-2xx responses.
 */
export async function POST(request: NextRequest) {
  if (!(await paymentsEnabled())) return NextResponse.json({ error: "payments not configured" }, { status: 503 });

  const raw = await request.text();
  if (!(await isValidWebhookSignature(raw, request.headers.get("x-paystack-signature")))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let event: { event?: string; data?: { id?: number | string; reference?: string; status?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const type = event.event ?? "unknown";
  const reference = event.data?.reference ?? null;
  const eventKey = `${type}:${event.data?.id ?? reference ?? "none"}:${event.data?.status ?? ""}`;

  const admin = createAdminClient();
  const { error: insertError } = await admin.from("payment_events").insert({ event_key: eventKey, event_type: type, reference, payload: event });
  if (insertError) {
    if (insertError.code === "23505") return NextResponse.json({ received: true, duplicate: true });
    console.error("payment event insert failed", insertError.message);
    return NextResponse.json({ error: "storage error" }, { status: 500 }); // Paystack will retry
  }

  if (reference && type.startsWith("charge.")) {
    try {
      const outcome = await settlePayment(reference);
      await admin.from("payment_events").update({ processed_at: new Date().toISOString() }).eq("event_key", eventKey);
      return NextResponse.json({ received: true, status: outcome.status });
    } catch (e) {
      console.error("webhook settle failed", e instanceof Error ? e.message : e);
      // Allow a retry: remove the event record so the next delivery is processed.
      await admin.from("payment_events").delete().eq("event_key", eventKey);
      return NextResponse.json({ error: "processing failed" }, { status: 500 });
    }
  }
  return NextResponse.json({ received: true });
}
