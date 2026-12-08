// Tests the checkout database functions directly (no Paystack needed):
// pricing from the database, reservations, retries, idempotent payment confirmation,
// amount-mismatch protection, double-sale protection, expiry and order tracking.
// Optionally tests the webhook endpoint if a server is running with a known secret:
//   WEBHOOK_TEST_URL=http://localhost:3000 WEBHOOK_TEST_SECRET=sk_test_dummy node scripts/verify-commerce.mjs
import { createHmac, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim()]),
);
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const anon = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
const stamp = Date.now();
let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}
const created = { artworks: [], emails: [`buyer-${stamp}@example.com`, `second-${stamp}@example.com`] };
const order = (email, items, extra = {}) =>
  db.rpc("create_order", { p: { email, phone: "08031234567", full_name: "Test Buyer", fulfilment: "delivery", address: { line1: "1 Test Street", city: "Awka", state: "Anambra" }, items, ...extra } });
const addPayment = async (o) => {
  const reference = `${o.order_number}-${randomBytes(5).toString("hex")}`;
  await db.from("payments").insert({ order_id: o.order_id, reference, amount_kobo: o.total_kobo });
  return reference;
};
const confirm = (reference, amount, currency = "NGN") =>
  db.rpc("confirm_payment", { p_reference: reference, p_amount_kobo: amount, p_currency: currency, p_channel: "card", p_paid_at: new Date().toISOString(), p_response: { test: true } });
const artwork = async (slug) => (await db.from("artworks").select("availability, stock, reserved_until").eq("slug", slug).single()).data;

try {
  const { data: cat } = await db.from("categories").select("id").eq("slug", "painting").single();
  const orig = `test-original-${stamp}`, print = `test-print-${stamp}`, hidden = `test-hidden-${stamp}`;
  const { data: arts, error } = await db.from("artworks").insert([
    { slug: orig, title: "Test Original", category_id: cat.id, kind: "original", price_kobo: 15000000, stock: 1, is_published: true },
    { slug: print, title: "Test Print", category_id: cat.id, kind: "print", price_kobo: 2500000, stock: 3, is_published: true },
    { slug: hidden, title: "Test Draft", category_id: cat.id, kind: "original", price_kobo: 100, stock: 1, is_published: false },
  ]).select("id");
  if (error) throw new Error(`setup: ${error.message}`);
  created.artworks = arts.map((a) => a.id);

  // Pricing comes from the database, not the request
  const r1 = await order(created.emails[0], [{ slug: orig, qty: 1, price: 1 }, { slug: print, qty: 2 }]);
  check("order created", !r1.error, r1.error?.message);
  const o1 = r1.data;
  check("total computed in database (₦150,000 + 2 × ₦25,000)", o1?.subtotal_kobo === 20000000 && o1?.total_kobo === 20000000, `${o1?.total_kobo}`);
  check("delivery marked unconfirmed while zones are inactive", o1?.delivery_fee_confirmed === false);
  check("original is reserved", (await artwork(orig)).availability === "reserved");

  const bad = await order(created.emails[0], [{ slug: hidden, qty: 1 }]);
  check("unpublished artwork can't be ordered", bad.error?.message.startsWith("UNAVAILABLE"), bad.error?.message);
  const qty = await order(created.emails[0], [{ slug: orig, qty: 2 }]);
  check("original can't be ordered twice", !!qty.error, qty.error?.message);
  const tooMany = await order(created.emails[0], [{ slug: print, qty: 5 }]);
  check("print can't exceed stock", tooMany.error?.message.startsWith("UNAVAILABLE"), tooMany.error?.message);

  // Someone else can't buy a reserved original
  const other = await order(created.emails[1], [{ slug: orig, qty: 1 }]);
  check("another buyer can't order a reserved original", other.error?.message.startsWith("UNAVAILABLE"), other.error?.message);

  // Same customer retrying replaces their own unpaid order
  const r2 = await order(created.emails[0], [{ slug: orig, qty: 1 }, { slug: print, qty: 2 }]);
  check("same customer can retry checkout", !r2.error, r2.error?.message);
  const { data: first } = await db.from("orders").select("status").eq("id", o1.order_id).single();
  check("earlier unpaid order is cancelled on retry", first.status === "cancelled");
  const o2 = r2.data;

  // Payment confirmation
  const ref = await addPayment(o2);
  const mm = await confirm(ref, o2.total_kobo - 100);
  check("amount mismatch is refused", mm.data?.status === "mismatch", JSON.stringify(mm.data ?? mm.error?.message));
  const { data: flagged } = await db.from("orders").select("status, needs_attention").eq("id", o2.order_id).single();
  check("mismatch flags the order and keeps it unpaid", flagged.status === "pending_payment" && flagged.needs_attention);

  const r3 = await order(created.emails[0], [{ slug: orig, qty: 1 }, { slug: print, qty: 2 }]);
  const o3 = r3.data;
  const ref3 = await addPayment(o3);
  const ok = await confirm(ref3, o3.total_kobo);
  check("verified payment marks order paid", ok.data?.status === "paid", JSON.stringify(ok.data ?? ok.error?.message));
  const again = await confirm(ref3, o3.total_kobo);
  check("second confirmation is a no-op (idempotent)", again.data?.status === "already");
  const a1 = await artwork(orig), p1 = await artwork(print);
  check("original marked sold", a1.availability === "sold" && a1.stock === 0);
  check("print stock reduced once (3 → 1)", p1.stock === 1, `${p1.stock}`);
  const { data: hist } = await db.from("order_status_history").select("status").eq("order_id", o3.order_id);
  check("history records placed + paid", hist.map((h) => h.status).join(",") === "pending_payment,paid");

  const sold = await order(created.emails[1], [{ slug: orig, qty: 1 }]);
  check("sold original can't be ordered", sold.error?.message.startsWith("UNAVAILABLE"));
  const wrongCur = await confirm(ref3, o3.total_kobo, "USD");
  check("already-paid reference ignores later calls", wrongCur.data?.status === "already");

  // Expiry releases holds
  const r4 = await order(created.emails[1], [{ slug: print, qty: 1 }]);
  await db.from("orders").update({ created_at: new Date(Date.now() - 31 * 60000).toISOString() }).eq("id", r4.data.order_id);
  await db.rpc("release_expired_reservations");
  const { data: exp } = await db.from("orders").select("status").eq("id", r4.data.order_id).single();
  check("unpaid order expires after 30 minutes", exp.status === "cancelled");

  // Tracking
  const t1 = await db.rpc("track_order", { p_number: o3.order_number.toLowerCase(), p_email: created.emails[0].toUpperCase() });
  check("tracking works with order number + email", t1.data?.status === "paid" && t1.data.items.length === 2);
  const t2 = await db.rpc("track_order", { p_number: o3.order_number, p_email: "someone@else.com" });
  check("tracking needs the matching email", t2.data === null);

  // Visitors can't call any of this directly
  for (const fn of ["create_order", "confirm_payment", "track_order", "release_expired_reservations"]) {
    const args = fn === "create_order" ? { p: {} } : fn === "track_order" ? { p_number: "x", p_email: "y" } : fn === "confirm_payment" ? { p_reference: "x", p_amount_kobo: 1, p_currency: "NGN", p_channel: "x", p_paid_at: null, p_response: {} } : {};
    const r = await anon.rpc(fn, args);
    check(`visitor cannot call ${fn}`, !!r.error, r.error?.code);
  }

  // Webhook endpoint (optional)
  if (process.env.WEBHOOK_TEST_URL && process.env.WEBHOOK_TEST_SECRET) {
    const url = `${process.env.WEBHOOK_TEST_URL}/api/webhooks/paystack`;
    const body = JSON.stringify({ event: "charge.success", data: { id: stamp, reference: `HA-999999-${"0".repeat(10)}`, status: "success" } });
    const sig = createHmac("sha512", process.env.WEBHOOK_TEST_SECRET).update(body).digest("hex");
    const badSig = await fetch(url, { method: "POST", body, headers: { "x-paystack-signature": "00" + sig.slice(2), "content-type": "application/json" } });
    check("webhook rejects a bad signature", badSig.status === 401, `${badSig.status}`);
    const good = await fetch(url, { method: "POST", body, headers: { "x-paystack-signature": sig, "content-type": "application/json" } });
    const goodBody = await good.json();
    check("webhook accepts a valid signature", good.status === 200, `${good.status} ${JSON.stringify(goodBody)}`);
    const dup = await (await fetch(url, { method: "POST", body, headers: { "x-paystack-signature": sig, "content-type": "application/json" } })).json();
    check("webhook ignores a duplicate delivery", dup.duplicate === true);
    await db.from("payment_events").delete().like("event_key", `%:${stamp}:%`);
  }
} catch (e) {
  check("unexpected error", false, e.message);
} finally {
  const { data: orders } = await db.from("orders").select("id").in("email", created.emails);
  if (orders?.length) await db.from("orders").delete().in("id", orders.map((o) => o.id));
  if (created.artworks.length) await db.from("artworks").delete().in("id", created.artworks);
  await db.from("rate_limit_hits").delete().gte("hit_at", new Date(stamp - 60000).toISOString());
  console.log(`\n${pass} passed, ${fail} failed. Test artworks and orders removed.`);
  process.exit(fail ? 1 : 0);
}
