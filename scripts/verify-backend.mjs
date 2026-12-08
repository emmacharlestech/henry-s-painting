// End-to-end checks of the Supabase setup: schema, seed, storage, RLS and role protection.
// Creates two temporary users and test rows, then deletes everything it created.
// Usage: node scripts/verify-backend.mjs
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split(/\r?\n/)
    .map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2].trim()]),
);
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(URL_, env.SUPABASE_SECRET_KEY, opts);
const anon = () => createClient(URL_, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, opts);

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

const created = { users: [], commissions: [], enquiries: [], paths: [] };
const stamp = Date.now();

try {
  // 1. Schema and seed
  const cats = await admin.from("categories").select("slug");
  check("categories seeded", cats.data?.length === 4, `${cats.data?.length ?? cats.error?.message}`);
  const svcs = await admin.from("services").select("slug");
  check("services seeded", svcs.data?.length === 5, `${svcs.data?.length ?? svcs.error?.message}`);
  const settings = await admin.from("site_settings").select("pickup_enabled").single();
  check("site settings row exists", !settings.error, settings.error?.message);
  const { data: buckets } = await admin.storage.listBuckets();
  const b = Object.fromEntries((buckets ?? []).map((x) => [x.id, x.public]));
  check("artworks bucket is public", b.artworks === true);
  check("commission-references bucket is private", b["commission-references"] === false);
  const rl = await admin.rpc("check_rate_limit", { p_key: `verify:${stamp}`, p_max: 1, p_window_seconds: 60 });
  const rl2 = await admin.rpc("check_rate_limit", { p_key: `verify:${stamp}`, p_max: 1, p_window_seconds: 60 });
  check("rate limiter allows then blocks", rl.data === true && rl2.data === false, rl.error?.message);

  // 2. Anonymous visitor
  const a = anon();
  const aCats = await a.from("categories").select("slug");
  check("visitor can read categories", aCats.data?.length === 4, aCats.error?.message);
  const aArt = await a.from("artworks").select("slug");
  check("visitor can query published artworks", !aArt.error, aArt.error?.message);
  for (const t of ["profiles", "orders", "commissions", "enquiries", "newsletter_subscribers", "payments", "audit_log"]) {
    const r = await a.from(t).select("*").limit(1);
    check(`visitor cannot read ${t}`, !r.error ? r.data.length === 0 : true, r.error?.code);
  }
  const ins = await a.from("enquiries").insert({ full_name: "Bot", phone: "08031234567", message: "Direct insert attempt" });
  check("visitor cannot insert directly into enquiries", !!ins.error, ins.error?.code ?? "insert succeeded!");
  const rlAnon = await a.rpc("check_rate_limit", { p_key: "x", p_max: 1, p_window_seconds: 1 });
  check("visitor cannot call rate limiter", !!rlAnon.error, rlAnon.error?.code);
  const up = await a.storage.from("artworks").upload(`verify-${stamp}.png`, new Blob(["x"], { type: "image/png" }));
  check("visitor cannot upload artwork images", !!up.error, up.error?.message);

  // 3. Signed-in customers
  const mk = async (n) => {
    const email = `verify-${stamp}-${n}@example.com`;
    const password = `Verify-${stamp}-pw!`;
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: `Test Customer ${n}`, phone: "08031234567" } });
    if (error) throw new Error(`createUser: ${error.message}`);
    created.users.push(data.user.id);
    const c = anon();
    const s = await c.auth.signInWithPassword({ email, password });
    if (s.error) throw new Error(`signIn: ${s.error.message}`);
    return { id: data.user.id, c };
  };
  const u1 = await mk(1);
  const u2 = await mk(2);

  const p1 = await u1.c.from("profiles").select("full_name, role").eq("id", u1.id).single();
  check("profile auto-created on sign-up", p1.data?.full_name === "Test Customer 1" && p1.data?.role === "customer", p1.error?.message);
  const other = await u1.c.from("profiles").select("id").eq("id", u2.id);
  check("customer cannot read another customer's profile", other.data?.length === 0, other.error?.message);
  const esc = await u1.c.from("profiles").update({ role: "owner" }).eq("id", u1.id);
  const after = await admin.from("profiles").select("role").eq("id", u1.id).single();
  check("customer cannot make themselves owner", after.data?.role === "customer", esc.error?.message ?? "no error returned");
  const upd = await u1.c.from("profiles").update({ phone: "08099999999" }).eq("id", u1.id);
  check("customer can update own phone", !upd.error, upd.error?.message);

  // Commission owned by user 1, created like the server action does
  const com = await admin.from("commissions").insert({ user_id: u1.id, artwork_type: "painting", idea: "A family portrait for our living room wall.", budget_range: "Not sure yet", full_name: "Test Customer 1", phone: "08031234567" }).select("id, reference").single();
  check("commission insert with reference number", !!com.data?.reference?.startsWith("CM-"), com.error?.message ?? com.data?.reference);
  if (com.data) created.commissions.push(com.data.id);
  const mine = await u1.c.from("commissions").select("reference");
  const theirs = await u2.c.from("commissions").select("reference");
  check("customer sees own commission", mine.data?.length === 1, mine.error?.message);
  check("other customer cannot see it", theirs.data?.length === 0, theirs.error?.message);

  const badCom = await admin.from("commissions").insert({ artwork_type: "tattoo", idea: "short", budget_range: "x", full_name: "A", phone: "1" });
  check("database rejects invalid commission data", !!badCom.error, badCom.error?.code);

  // 4. Private photo upload via one-time signed URL
  if (com.data) {
    const path = `${com.data.id}/1-verify.png`;
    const signed = await admin.storage.from("commission-references").createSignedUploadUrl(path);
    const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="), (c) => c.charCodeAt(0));
    const upl = await anon().storage.from("commission-references").uploadToSignedUrl(signed.data.path, signed.data.token, new Blob([png], { type: "image/png" }), { contentType: "image/png" });
    check("browser upload with signed token works", !upl.error, upl.error?.message);
    if (!upl.error) created.paths.push(path);
    const dl = await anon().storage.from("commission-references").download(path);
    check("visitor cannot download private photo", !!dl.error);
    const dl2 = await u2.c.storage.from("commission-references").download(path);
    check("other customer cannot download private photo", !!dl2.error);
  }

  // Saved artworks: no artworks yet, so check isolation on the table itself
  const sv = await u1.c.from("saved_artworks").insert({ user_id: u2.id, artwork_id: "00000000-0000-0000-0000-000000000000" });
  check("customer cannot save on behalf of someone else", !!sv.error, sv.error?.code);

  // Notifications: customer can't create them
  const nt = await u1.c.from("notifications").insert({ user_id: u1.id, title: "Fake" });
  check("customer cannot create notifications", !!nt.error, nt.error?.code);
} catch (e) {
  fail++;
  console.log(`FAIL  unexpected error: ${e.message}`);
} finally {
  if (created.paths.length) await admin.storage.from("commission-references").remove(created.paths);
  for (const id of created.commissions) await admin.from("commissions").delete().eq("id", id);
  for (const id of created.users) await admin.auth.admin.deleteUser(id);
  await admin.from("rate_limit_hits").delete().like("key", "verify:%");
  console.log(`\n${pass} passed, ${fail} failed. Test users and rows removed.`);
  process.exit(fail ? 1 : 0);
}
