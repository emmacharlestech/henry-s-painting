"use server";

import { updateTag } from "next/cache";
import type { AdminState } from "@/components/admin/forms";
import { audit, requireAdmin, slugify } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function saveCategory(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const name = str(form, "name");
  const slug = slugify(str(form, "slug") || name);
  const description = str(form, "description");
  const sort = Number.parseInt(str(form, "sort_order") || "0", 10);
  if (name.length < 2 || name.length > 60) return { ok: false, message: "Enter a name (2–60 characters)." };
  if (description.length > 500) return { ok: false, message: "Keep the description under 500 characters." };
  const row = { name, slug, description: description || null, sort_order: Number.isFinite(sort) ? sort : 0, is_published: form.get("is_published") === "on" };
  const db = await createClient();
  const { error } = id ? await db.from("categories").update(row).eq("id", id) : await db.from("categories").insert(row);
  if (error) return { ok: false, message: error.code === "23505" ? "Another collection already uses that web address name." : error.message };
  await audit(admin, id ? "update" : "create", "category", id || slug, { name });
  updateTag("catalog");
  return { ok: true, message: id ? "Saved." : "Collection added." };
}

export async function deleteCategory(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const db = await createClient();
  const { count } = await db.from("artworks").select("id", { count: "exact", head: true }).eq("category_id", id);
  if (count) return { ok: false, message: `Move or delete its ${count} artwork${count > 1 ? "s" : ""} first.` };
  const { error } = await db.from("categories").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  await audit(admin, "delete", "category", id);
  updateTag("catalog");
  return { ok: true, message: "Collection deleted." };
}

export async function saveService(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  if (!id) return createService(admin, form);
  const summary = str(form, "summary");
  const details = str(form, "details").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 8);
  const ctaLabel = str(form, "cta_label");
  const ctaHref = str(form, "cta_href");
  if (summary.length < 10 || summary.length > 300) return { ok: false, message: "Write a summary of 10–300 characters." };
  if (ctaLabel.length < 2 || !ctaHref.startsWith("/")) return { ok: false, message: "The button needs a label and a link starting with /." };
  const db = await createClient();
  const { error } = await db.from("services").update({ name: str(form, "name") || undefined, summary, details, cta_label: ctaLabel, cta_href: ctaHref, is_published: form.get("is_published") === "on" }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  await audit(admin, "update", "service", id);
  updateTag("catalog");
  return { ok: true, message: "Service saved." };
}

async function createService(admin: Awaited<ReturnType<typeof requireAdmin>>, form: FormData): Promise<AdminState> {
  const name = str(form, "name");
  const summary = str(form, "summary");
  const details = str(form, "details").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 8);
  const ctaLabel = str(form, "cta_label") || "Ask about this";
  const ctaHref = str(form, "cta_href") || "/contact";
  const slug = slugify(name);
  if (name.length < 2 || name.length > 60 || !slug) return { ok: false, message: "Enter a service name (2–60 characters)." };
  if (summary.length < 10 || summary.length > 300) return { ok: false, message: "Write a summary of 10–300 characters." };
  if (!ctaHref.startsWith("/")) return { ok: false, message: "The button link must be a page on this site, starting with /." };
  const db = await createClient();
  const { data: last } = await db.from("services").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { error } = await db.from("services").insert({ name, slug, summary, details, cta_label: ctaLabel, cta_href: ctaHref, is_published: form.get("is_published") === "on", sort_order: (last?.sort_order ?? 0) + 1 });
  if (error) return { ok: false, message: error.code === "23505" ? "A service with that name already exists." : error.message };
  await audit(admin, "create", "service", slug, { name });
  updateTag("catalog");
  return { ok: true, message: "Service added." };
}

export async function deleteService(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const db = await createClient();
  const { data, error } = await db.from("services").delete().eq("id", id).select("name").maybeSingle();
  if (error) return { ok: false, message: error.message };
  await audit(admin, "delete", "service", id, { name: data?.name });
  updateTag("catalog");
  return { ok: true, message: "Service removed from the site." };
}
