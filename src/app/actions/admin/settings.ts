"use server";

import { updateTag } from "next/cache";
import type { AdminState } from "@/components/admin/forms";
import { audit, nairaToKobo, requireAdmin, requireOwner } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { EMAIL_RE } from "@/lib/validation";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function saveSettings(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const email = str(form, "contact_email").toLowerCase();
  const instagram = str(form, "instagram_url");
  if (email && !EMAIL_RE.test(email)) return { ok: false, message: "Check the email address." };
  if (instagram && !/^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._]+\/?$/.test(instagram)) return { ok: false, message: "Use the full Instagram link, e.g. https://www.instagram.com/yourname" };
  const db = await createClient();
  const { error } = await db
    .from("site_settings")
    .update({
      contact_email: email || null,
      opening_hours: str(form, "opening_hours").slice(0, 200) || null,
      instagram_url: instagram || null,
      pickup_enabled: form.get("pickup_enabled") === "on",
      pickup_note: str(form, "pickup_note").slice(0, 200) || null,
      updated_by: admin.id,
    })
    .eq("id", true);
  if (error) return { ok: false, message: error.message };
  await audit(admin, "update", "site_settings", null);
  updateTag("catalog");
  return { ok: true, message: "Settings saved." };
}

export async function saveZone(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const name = str(form, "name");
  const states = form.getAll("states").map(String).filter(Boolean);
  const fee = nairaToKobo(str(form, "fee") || "0");
  const active = form.get("is_active") === "on";
  if (name.length < 2) return { ok: false, message: "Give the zone a name." };
  if (!states.length) return { ok: false, message: "Choose at least one state." };
  if (fee == null) return { ok: false, message: "Enter the delivery fee in naira." };
  const db = await createClient();
  // A state can only belong to one active zone, so the fee is never ambiguous.
  if (active) {
    const { data: others } = await db.from("delivery_zones").select("id, name, states").eq("is_active", true);
    const clash = (others ?? []).filter((z) => z.id !== id).flatMap((z) => z.states.filter((s: string) => states.includes(s)).map((s: string) => `${s} (${z.name})`));
    if (clash.length) return { ok: false, message: `Already covered by another active zone: ${clash.join(", ")}.` };
  }
  const row = { name, states, fee_kobo: fee, estimated_days: str(form, "estimated_days").slice(0, 40) || null, is_active: active };
  const { error } = id ? await db.from("delivery_zones").update(row).eq("id", id) : await db.from("delivery_zones").insert({ ...row, sort_order: 99 });
  if (error) return { ok: false, message: error.message };
  await audit(admin, id ? "update" : "create", "delivery_zone", id || name, { fee, active });
  updateTag("catalog");
  return { ok: true, message: active ? "Saved. Checkout now charges this fee." : "Saved (switched off)." };
}

export async function deleteZone(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const db = await createClient();
  const { error } = await db.from("delivery_zones").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  await audit(admin, "delete", "delivery_zone", id);
  updateTag("catalog");
  return { ok: true, message: "Zone deleted." };
}

/* ------------------------------ Content ------------------------------ */

export async function saveTextContent(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const key = str(form, "key");
  if (!["home.intro", "about.body"].includes(key)) return { ok: false, message: "Unknown content." };
  const value = str(form, "value").slice(0, 4000);
  const db = await createClient();
  const { error } = value
    ? await db.from("site_content").upsert({ key, value, updated_by: admin.id })
    : await db.from("site_content").delete().eq("key", key);
  if (error) return { ok: false, message: error.message };
  await audit(admin, "update", "site_content", key);
  updateTag("catalog");
  return { ok: true, message: value ? "Saved. The site is updated." : "Cleared. The site shows its default text." };
}

export async function saveTestimonials(items: { quote: string; name: string; context: string }[]): Promise<AdminState> {
  const admin = await requireAdmin();
  const clean = items
    .map((t) => ({ quote: t.quote.trim().slice(0, 600), name: t.name.trim().slice(0, 80), context: t.context.trim().slice(0, 80) }))
    .filter((t) => t.quote && t.name)
    .slice(0, 12);
  const db = await createClient();
  const { error } = await db.from("site_content").upsert({ key: "testimonials", value: clean, updated_by: admin.id });
  if (error) return { ok: false, message: error.message };
  await audit(admin, "update", "site_content", "testimonials", { count: clean.length });
  updateTag("catalog");
  return { ok: true, message: clean.length ? `Saved ${clean.length} testimonial${clean.length > 1 ? "s" : ""}.` : "Saved. The testimonials section is hidden." };
}

/* -------------------------------- Team -------------------------------- */

export async function addTeamMember(_: AdminState, form: FormData): Promise<AdminState> {
  const owner = await requireOwner();
  const email = str(form, "email").toLowerCase();
  const role = str(form, "role") === "owner" ? "owner" : "admin";
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Enter their email address." };
  // Find the account by email (Auth is only readable with the service role, after the owner check).
  const { data } = await createAdminClient().auth.admin.listUsers({ perPage: 1000 });
  const user = data?.users.find((u) => u.email?.toLowerCase() === email);
  if (!user) return { ok: false, message: "No account uses that email yet. Ask them to register on the site first, then try again." };
  const db = await createClient();
  const { error } = await db.from("profiles").update({ role }).eq("id", user.id); // trigger allows owners only
  if (error) return { ok: false, message: error.message };
  await audit(owner, "grant_role", "profile", user.id, { email, role });
  return { ok: true, message: `${email} is now ${role === "owner" ? "an owner" : "an admin"}.` };
}

export async function removeTeamMember(_: AdminState, form: FormData): Promise<AdminState> {
  const owner = await requireOwner();
  const id = str(form, "id");
  const db = await createClient();
  const { error } = await db.from("profiles").update({ role: "customer" }).eq("id", id);
  if (error) return { ok: false, message: error.message.includes("last owner") ? "You can't remove the last owner." : error.message };
  await audit(owner, "revoke_role", "profile", id);
  return { ok: true, message: "Access removed." };
}
