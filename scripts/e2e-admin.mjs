// Admin dashboard end-to-end test against a running site and the Supabase project in .env.local.
// Usage: npm start (port 3000), then node scripts/e2e-admin.mjs
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { launch } from "./lib/browser.mjs";

const BASE = process.argv[2] ?? "http://localhost:3000";
const env = Object.fromEntries(readFileSync(new URL("../.env.local", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim()]));
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const stamp = Date.now();
let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}
const step = async (name, fn) => { try { await fn(); } catch (e) { check(name, false, e.message); } };

const users = [];
const mkUser = async (role, name) => {
  const email = `admin-e2e-${stamp}-${users.length}-${role}@example.com`, password = `Adm-${stamp}-pw!`;
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
  if (error) throw error;
  users.push(data.user.id);
  if (role !== "customer") await db.from("profiles").update({ role }).eq("id", data.user.id);
  return { email, password, id: data.user.id };
};
const png = join(tmpdir(), `ha-art-${stamp}.png`);
// A valid 8×10 RGB PNG built from scratch, so the browser can read its dimensions.
function makePng(w, h) {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const t = Buffer.from(type); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = 198; raw[o + 1] = 161; raw[o + 2] = 91; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
writeFileSync(png, makePng(8, 10));

const b = await launch(BASE);
const signIn = async (u) => {
  await b.goto("/login");
  await b.type("Email", u.email);
  await b.type("Password", u.password);
  await b.click("Sign in");
  await b.waitFor(`location.pathname === "/account"`, "account after sign in");
};
const signOut = async () => {
  await b.goto("/account/settings");
  await b.click("Sign out", "form button");
  await b.waitFor(`location.pathname === "/"`, "home after sign out");
};
let artworkId = null, orderNumber = null, commissionRef = null;
const slug = `e2e-artwork-${stamp}`;
const before = { intro: null, zone: null };

try {
  await step("customer blocked", async () => {
    const c = await mkUser("customer", "Plain Customer");
    await signIn(c);
    await b.goto("/admin");
    check("customer gets not-found at /admin", await b.evaluate(b.hasText("isn't in the gallery")));
    await signOut();
  });

  const admin = await mkUser("admin", "Ada Admin");
  await step("admin dashboard", async () => {
    await signIn(admin);
    await b.waitFor(b.hasText("Open admin dashboard"), "admin link on account page");
    check("admin sees the dashboard link on their account", true);
    await b.goto("/admin");
    await b.waitFor(b.hasText("Welcome, Ada"), "overview");
    check("overview loads for admin", true);
    await b.goto("/admin/team");
    check("admin (not owner) can't open Team", await b.evaluate(b.hasText("isn't in the gallery")));
  });

  await step("create artwork", async () => {
    await b.goto("/admin/artworks/new");
    await b.type("Title", `E2E Artwork ${stamp}`);
    await b.evaluate(`(()=>{const el=${b.field("Web address name")};el.focus();el.select()})()`);
    await b.send("Input.insertText", { text: slug });
    await b.type("Price (₦)", "125000");
    await b.type("Medium", "Oil on canvas");
    await b.click("Create and add photos");
    await b.waitFor(`location.pathname.startsWith("/admin/artworks/") && !location.pathname.endsWith("/new")`, "edit page", 30000);
    artworkId = await b.evaluate(`location.pathname.split("/").pop()`);
    const { data } = await db.from("artworks").select("price_kobo, is_published").eq("id", artworkId).single();
    check("artwork created as a draft with price in kobo", data?.price_kobo === 12500000 && data?.is_published === false);
  });

  await step("publish needs a photo", async () => {
    await b.click("Publish now");
    await b.waitFor(b.hasText("Add at least one photo before publishing."), "photo required message");
    check("publishing without a photo is refused", true);
  });

  await step("upload photo and publish", async () => {
    await b.setFile('input[type="file"]', png);
    await b.waitFor(`document.body.innerText.includes("Main photo")`, "uploaded photo", 40000);
    const { data: imgs } = await db.from("artwork_images").select("storage_path, width, height").eq("artwork_id", artworkId);
    check("photo stored with its dimensions", imgs?.length === 1 && imgs[0].width === 8 && imgs[0].height === 10, JSON.stringify(imgs?.[0]));
    await b.click("Publish now");
    await b.waitFor(b.hasText("Published."), "published message");
    await b.goto(`/artwork/${slug}`);
    await b.waitFor(b.hasText(`E2E Artwork ${stamp}`), "artwork page renders on demand");
    check("published artwork is live on its own page", true);
    await b.goto("/shop");
    check("and listed in the shop", await b.evaluate(b.hasText(`E2E Artwork ${stamp}`)));
  });

  await step("delivery zone", async () => {
    const { data: z } = await db.from("delivery_zones").select("id, fee_kobo, is_active, estimated_days").eq("name", "Anambra").single();
    before.zone = z;
    await b.goto("/admin/settings");
    await b.evaluate(`(()=>{const f=[...document.querySelectorAll("form")].find(f=>f.querySelector('input[name="name"]')?.value==="Anambra");const fee=f.querySelector('input[name="fee"]');fee.focus();fee.select()})()`);
    await b.send("Input.insertText", { text: "3500" });
    await b.evaluate(`(()=>{const f=[...document.querySelectorAll("form")].find(f=>f.querySelector('input[name="name"]')?.value==="Anambra");const a=f.querySelector('input[name="is_active"]');if(!a.checked)a.click();[...f.querySelectorAll("button")].find(x=>x.textContent.includes("Save zone")).click()})()`);
    await b.waitFor(b.hasText("Checkout now charges this fee"), "zone saved");
    const { data } = await db.from("delivery_zones").select("fee_kobo, is_active").eq("name", "Anambra").single();
    check("Anambra delivery fee set to ₦3,500 and active", data.fee_kobo === 350000 && data.is_active);
  });

  await step("order status", async () => {
    const cust = await mkUser("customer", "Order Customer");
    const { data: o, error } = await db.rpc("create_order", { p: { user_id: cust.id, email: cust.email, phone: "08031234567", full_name: "Order Customer", fulfilment: "delivery", address: { line1: "1 Road", city: "Awka", state: "Anambra" }, items: [{ slug, qty: 1 }] } });
    if (error) throw error;
    check("order picks up the new delivery fee", o.delivery_kobo === 350000 && o.total_kobo === 12850000, `${o.total_kobo}`);
    orderNumber = o.order_number;
    const reference = `${orderNumber}-${"a".repeat(10)}`;
    await db.from("payments").insert({ order_id: o.order_id, reference, amount_kobo: o.total_kobo });
    await db.rpc("confirm_payment", { p_reference: reference, p_amount_kobo: o.total_kobo, p_currency: "NGN", p_channel: "card", p_paid_at: new Date().toISOString(), p_response: {} });
    await b.goto(`/admin/orders/${orderNumber}`);
    await b.evaluate(`document.querySelector('select[name="status"]').value`);
    await b.evaluate(`(()=>{const s=document.querySelector('select[name="status"]');const set=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set;set.call(s,"shipped");s.dispatchEvent(new Event("change",{bubbles:true}))})()`);
    await b.type("Message to the customer", "Sent by courier, tracking 12345");
    await b.click("Update status");
    await b.waitFor(b.hasText("Marked as on its way"), "status updated");
    const { data: ord } = await db.from("orders").select("status").eq("order_number", orderNumber).single();
    const { data: notes } = await db.from("notifications").select("title").eq("user_id", cust.id);
    check("order marked shipped", ord.status === "shipped");
    check("customer notified in their account", (notes ?? []).some((n) => n.title.includes("On its way")));
  });

  await step("commission quote", async () => {
    const { data: c } = await db.from("commissions").insert({ artwork_type: "sculpture", idea: "A bust of my father for the family house entrance.", budget_range: "Not sure yet", full_name: `E2E Commission ${stamp}`, phone: "08031234567" }).select("reference").single();
    commissionRef = c.reference;
    await b.goto(`/admin/commissions/${commissionRef}`);
    await b.evaluate(`(()=>{const s=document.querySelector('select[name="status"]');const set=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set;set.call(s,"quoted");s.dispatchEvent(new Event("change",{bubbles:true}))})()`);
    await b.type("Quote (₦)", "450000");
    await b.click("Save", "form button");
    await b.waitFor(b.hasText("Saved"), "commission saved");
    const { data } = await db.from("commissions").select("status, quote_kobo").eq("reference", commissionRef).single();
    check("commission quoted at ₦450,000", data.status === "quoted" && data.quote_kobo === 45000000);
  });

  await step("content", async () => {
    const { data: row } = await db.from("site_content").select("value").eq("key", "home.intro").maybeSingle();
    before.intro = row;
    await b.goto("/admin/content");
    await b.evaluate(`(()=>{const f=[...document.querySelectorAll("form")].find(f=>f.querySelector('input[name="key"]')?.value==="home.intro");const t=f.querySelector("textarea");t.focus();t.select()})()`);
    await b.send("Input.insertText", { text: `E2E intro ${stamp}` });
    await b.evaluate(`[...document.querySelectorAll("form")].find(f=>f.querySelector('input[name="key"]')?.value==="home.intro").querySelector("button").click()`);
    await b.waitFor(b.hasText("The site is updated"), "content saved");
    await b.goto("/");
    check("homepage shows the edited introduction", await b.evaluate(b.hasText(`E2E intro ${stamp}`)));
  });

  await step("audit log", async () => {
    const { data } = await db.from("audit_log").select("action, entity").in("entity", ["artwork", "order", "commission", "delivery_zone", "site_content"]).gte("created_at", new Date(stamp).toISOString());
    check("admin changes are recorded in the audit log", (data?.length ?? 0) >= 6, `${data?.length} entries`);
  });
} catch (e) {
  check("unexpected error", false, e.message);
} finally {
  // Restore and clean up
  if (orderNumber) await db.from("orders").delete().eq("order_number", orderNumber);
  if (commissionRef) await db.from("commissions").delete().eq("reference", commissionRef);
  if (artworkId) {
    const { data: imgs } = await db.from("artwork_images").select("storage_path").eq("artwork_id", artworkId);
    if (imgs?.length) await db.storage.from("artworks").remove(imgs.map((i) => i.storage_path));
    await db.from("artworks").delete().eq("id", artworkId);
  }
  if (before.zone) await db.from("delivery_zones").update({ fee_kobo: before.zone.fee_kobo, is_active: before.zone.is_active, estimated_days: before.zone.estimated_days }).eq("id", before.zone.id);
  // Put the intro back through the admin form while still signed in: unlike a direct database write, the save
  // action refreshes the site's "catalog" cache, so the test text, artwork and fee stop being served at once.
  let restoredViaUi = false;
  try {
    await b.goto("/admin/content");
    const original = JSON.stringify(before.intro?.value ?? ""); // empty = clear, the site shows its default text
    await b.evaluate(`(()=>{const f=[...document.querySelectorAll("form")].find(f=>f.querySelector('input[name="key"]')?.value==="home.intro");const t=f.querySelector("textarea");
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(t,${original});t.dispatchEvent(new Event("input",{bubbles:true}));f.querySelector("button").click()})()`);
    await b.waitFor(`document.body.innerText.includes("The site is updated") || document.body.innerText.includes("The site shows its default text")`, "intro restored");
    await b.goto("/");
    restoredViaUi = !(await b.evaluate(b.hasText(`E2E intro ${stamp}`)));
    check("homepage no longer shows the test introduction", restoredViaUi);
  } catch (e) {
    check("intro restored through the dashboard", false, e.message);
  }
  await b.close();
  if (!restoredViaUi) {
    if (before.intro) await db.from("site_content").update({ value: before.intro.value }).eq("key", "home.intro");
    else await db.from("site_content").delete().eq("key", "home.intro");
  }
  await db.from("audit_log").delete().gte("created_at", new Date(stamp).toISOString());
  await db.from("rate_limit_hits").delete().gte("hit_at", new Date(stamp - 60000).toISOString());
  for (const id of users) await db.auth.admin.deleteUser(id);
  console.log(`\n${pass} passed, ${fail} failed. Test data removed and settings restored.`);
  process.exit(fail ? 1 : 0);
}
