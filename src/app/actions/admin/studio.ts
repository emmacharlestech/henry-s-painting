"use server";

import { updateTag } from "next/cache";
import type { AdminState } from "@/components/admin/forms";
import { audit, nairaToKobo, requireAdmin, slugify } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/* ------------------------------ Lessons ------------------------------ */

export async function saveLesson(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const name = str(form, "name");
  if (name.length < 2 || name.length > 80) return { ok: false, message: "Enter a programme name (2–80 characters)." };
  const feeRaw = str(form, "fee");
  const fee = feeRaw ? nairaToKobo(feeRaw) : null;
  if (feeRaw && fee == null) return { ok: false, message: "Enter the fee in naira, e.g. 30000, or leave it empty." };
  const capRaw = str(form, "capacity");
  const capacity = capRaw ? Number.parseInt(capRaw, 10) : null;
  if (capRaw && (!Number.isInteger(capacity) || capacity! < 1)) return { ok: false, message: "Capacity must be a whole number, or empty." };
  const row = {
    name,
    slug: slugify(name),
    audience: str(form, "audience") || null,
    description: str(form, "description").slice(0, 2000) || null,
    schedule: str(form, "schedule").slice(0, 300) || null,
    fee_kobo: fee,
    capacity,
    is_open: form.get("is_open") === "on",
    sort_order: Number.parseInt(str(form, "sort_order") || "0", 10) || 0,
  };
  const db = await createClient();
  const { error } = id ? await db.from("lessons").update(row).eq("id", id) : await db.from("lessons").insert(row);
  if (error) return { ok: false, message: error.code === "23505" ? "A programme with that name already exists." : error.message };
  await audit(admin, id ? "update" : "create", "lesson", id || row.slug, { name });
  updateTag("catalog");
  return { ok: true, message: id ? "Saved." : "Programme added." };
}

export async function deleteLesson(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const db = await createClient();
  const { error } = await db.from("lessons").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  await audit(admin, "delete", "lesson", id);
  updateTag("catalog");
  return { ok: true, message: "Programme deleted. Its registrations are kept." };
}

export async function updateRegistration(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const status = str(form, "status");
  if (!["new", "confirmed", "waitlisted", "cancelled"].includes(status)) return { ok: false, message: "Choose a valid status." };
  const lesson = str(form, "lesson_id");
  const db = await createClient();
  const { error } = await db
    .from("lesson_registrations")
    .update({ status: status as "new", admin_note: str(form, "admin_note").slice(0, 2000) || null, lesson_id: /^[0-9a-f-]{36}$/.test(lesson) ? lesson : null })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };
  await audit(admin, "update", "lesson_registration", id, { status });
  return { ok: true, message: "Saved." };
}

/* ----------------------------- Enquiries ----------------------------- */

export async function updateEnquiry(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const status = str(form, "status");
  if (!["new", "in_progress", "answered", "archived"].includes(status)) return { ok: false, message: "Choose a valid status." };
  const db = await createClient();
  const { error } = await db.from("enquiries").update({ status: status as "new", admin_note: str(form, "admin_note").slice(0, 2000) || null }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  await audit(admin, "update", "enquiry", id, { status });
  return { ok: true, message: "Saved." };
}
