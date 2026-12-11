"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { AdminState } from "@/components/admin/forms";
import { SAMPLE_PREFIX, audit, removeArtworkFiles, nairaToKobo, requireAdmin, slugify } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const UUID = /^[0-9a-f-]{36}$/;

/** Create or update an artwork. Runs as the admin user, so RLS checks is_admin() too. */
export async function saveArtwork(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const title = str(form, "title");
  const slug = slugify(str(form, "slug") || title);
  const kind = str(form, "kind") === "print" ? "print" : "original";
  const price = nairaToKobo(str(form, "price"));
  const stock = kind === "original" ? 1 : Number.parseInt(str(form, "stock") || "0", 10);
  const yearRaw = str(form, "year");
  const year = yearRaw ? Number.parseInt(yearRaw, 10) : null;
  const availability = ["available", "reserved", "sold"].includes(str(form, "availability")) ? str(form, "availability") : "available";
  const publish = form.get("is_published") === "on";

  const errors: Record<string, string> = {};
  if (title.length < 2 || title.length > 120) errors.title = "Enter a title (2–120 characters).";
  if (!slug) errors.slug = "Enter a web address name using letters and numbers.";
  if (price == null) errors.price = "Enter a price in naira, e.g. 150000.";
  if (!Number.isInteger(stock) || stock < 0 || stock > 10000) errors.stock = "Enter how many prints are available.";
  if (year != null && (!Number.isInteger(year) || year < 1900 || year > 2100)) errors.year = "Enter a year like 2026, or leave it empty.";
  if (str(form, "description").length > 2000) errors.description = "Keep the description under 2,000 characters.";
  if (Object.keys(errors).length) return { ok: false, errors, message: "Please fix the highlighted fields." };

  const row = {
    title,
    slug,
    category_id: UUID.test(str(form, "category_id")) ? str(form, "category_id") : null,
    kind,
    medium: str(form, "medium") || null,
    dimensions: str(form, "dimensions") || null,
    year,
    description: str(form, "description") || null,
    story: str(form, "story") || null,
    price_kobo: price,
    stock: kind === "original" && availability === "sold" ? 0 : stock,
    availability,
    reserved_until: availability === "reserved" ? undefined : null,
    is_featured: form.get("is_featured") === "on",
    is_published: publish,
  };

  const db = await createClient();
  if (publish && id) {
    const { count } = await db.from("artwork_images").select("id", { count: "exact", head: true }).eq("artwork_id", id);
    if (!count) return { ok: false, message: "Add at least one photo before publishing. Untick “Published” to save as a draft." };
  }
  let savedId = id;
  if (id) {
    const { data: before } = await db.from("artworks").select("is_published, published_at").eq("id", id).single();
    const { error } = await db.from("artworks").update({ ...row, published_at: publish && !before?.published_at ? new Date().toISOString() : undefined }).eq("id", id);
    if (error) return { ok: false, message: error.code === "23505" ? "Another artwork already uses that web address name." : `Couldn't save: ${error.message}` };
    await audit(admin, "update", "artwork", id, { title, publish });
  } else {
    // New works start as drafts until photos are added.
    const { data, error } = await db.from("artworks").insert({ ...row, is_published: false, created_by: admin.id, published_at: null }).select("id").single();
    if (error || !data) return { ok: false, message: error?.code === "23505" ? "Another artwork already uses that web address name." : `Couldn't create: ${error?.message}` };
    savedId = data.id;
    await audit(admin, "create", "artwork", data.id, { title });
  }
  updateTag("catalog");
  if (!id) redirect(`/admin/artworks/${savedId}?created=1`);
  return { ok: true, message: publish ? "Saved. The artwork is live on the site." : "Saved as a draft. It isn't visible on the site." };
}

export async function setArtworkPublished(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const publish = str(form, "publish") === "1";
  if (!UUID.test(id)) return { ok: false, message: "Unknown artwork." };
  const db = await createClient();
  if (publish) {
    const { count } = await db.from("artwork_images").select("id", { count: "exact", head: true }).eq("artwork_id", id);
    if (!count) return { ok: false, message: "Add at least one photo before publishing." };
  }
  const { data: before } = await db.from("artworks").select("published_at").eq("id", id).single();
  const { error } = await db.from("artworks").update({ is_published: publish, published_at: publish && !before?.published_at ? new Date().toISOString() : undefined }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  await audit(admin, publish ? "publish" : "unpublish", "artwork", id);
  updateTag("catalog");
  return { ok: true, message: publish ? "Published." : "Unpublished. It's hidden from the site." };
}

export async function deleteArtwork(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  if (!UUID.test(id)) return { ok: false, message: "Unknown artwork." };
  const db = await createClient();
  const { count } = await db.from("order_items").select("id", { count: "exact", head: true }).eq("artwork_id", id);
  if (count) return { ok: false, message: "This artwork is part of an order, so it can't be deleted. Unpublish it instead to hide it." };
  const { data: images } = await db.from("artwork_images").select("storage_path").eq("artwork_id", id);
  const { data: art, error } = await db.from("artworks").delete().eq("id", id).select("title").single();
  if (error) return { ok: false, message: error.message };
  if (images?.length) await removeArtworkFiles(images.map((i) => i.storage_path));
  await audit(admin, "delete", "artwork", id, { title: art?.title });
  updateTag("catalog");
  redirect("/admin/artworks?deleted=1");
}

/**
 * Delete every sample artwork and its photos in one go, once Henry's own work is in.
 * Samples that somehow ended up in an order are unpublished instead of deleted.
 */
export async function removeSampleArtworks(): Promise<AdminState> {
  const admin = await requireAdmin();
  const db = await createClient();
  const { data: samples, error } = await db.from("artworks").select("id, artwork_images(storage_path)").like("slug", `${SAMPLE_PREFIX}%`);
  if (error) return { ok: false, message: error.message };
  if (!samples?.length) return { ok: true, message: "There are no sample artworks left." };

  const ids = samples.map((s) => s.id);
  const { data: ordered } = await db.from("order_items").select("artwork_id").in("artwork_id", ids);
  const keep = new Set((ordered ?? []).map((o) => o.artwork_id));
  const doomed = samples.filter((s) => !keep.has(s.id));

  if (doomed.length) {
    const { error: delError } = await db.from("artworks").delete().in("id", doomed.map((s) => s.id));
    if (delError) return { ok: false, message: delError.message };
    const paths = doomed.flatMap((s) => s.artwork_images.map((i) => i.storage_path));
    await removeArtworkFiles(paths);
  }
  if (keep.size) await db.from("artworks").update({ is_published: false, is_featured: false }).in("id", [...keep]);

  await audit(admin, "delete_samples", "artwork", null, { deleted: doomed.length, unpublished: keep.size });
  updateTag("catalog");
  return {
    ok: true,
    message: `Removed ${doomed.length} sample ${doomed.length === 1 ? "artwork" : "artworks"}.${keep.size ? ` ${keep.size} in past orders were hidden instead.` : ""}`,
  };
}

/* ------------------------------- Images ------------------------------- */

export async function addArtworkImage(input: { artworkId: string; path: string; alt: string; width: number; height: number }): Promise<AdminState> {
  const admin = await requireAdmin();
  if (!UUID.test(input.artworkId) || !input.path.startsWith(`${input.artworkId}/`) || input.path.includes("..")) return { ok: false, message: "Invalid image." };
  const alt = input.alt.trim().slice(0, 200);
  const db = await createClient();
  const { data: last } = await db.from("artwork_images").select("sort_order").eq("artwork_id", input.artworkId).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { error } = await db.from("artwork_images").insert({
    artwork_id: input.artworkId,
    storage_path: input.path,
    alt_text: alt.length >= 3 ? alt : "Artwork photo",
    width: Number.isInteger(input.width) && input.width > 0 ? input.width : null,
    height: Number.isInteger(input.height) && input.height > 0 ? input.height : null,
    sort_order: (last?.sort_order ?? -1) + 1,
  });
  if (error) return { ok: false, message: error.message };
  await audit(admin, "add_image", "artwork", input.artworkId, { path: input.path });
  updateTag("catalog");
  return { ok: true };
}

export async function updateImageAlt(_: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const id = str(form, "id");
  const alt = str(form, "alt");
  if (alt.length < 3 || alt.length > 200) return { ok: false, message: "Describe the image in 3–200 characters." };
  const db = await createClient();
  const { error } = await db.from("artwork_images").update({ alt_text: alt }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  updateTag("catalog");
  return { ok: true, message: "Description saved." };
}

export async function moveImage(_: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const id = str(form, "id");
  const dir = str(form, "dir") === "up" ? -1 : 1;
  const db = await createClient();
  const { data: img } = await db.from("artwork_images").select("artwork_id").eq("id", id).single();
  if (!img) return { ok: false, message: "Image not found." };
  const { data: all } = await db.from("artwork_images").select("id").eq("artwork_id", img.artwork_id).order("sort_order");
  const list = (all ?? []).map((r) => r.id);
  const i = list.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return { ok: true };
  [list[i], list[j]] = [list[j], list[i]];
  await Promise.all(list.map((imageId, order) => db.from("artwork_images").update({ sort_order: order }).eq("id", imageId)));
  updateTag("catalog");
  return { ok: true };
}

export async function deleteImage(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const db = await createClient();
  const { data: img, error } = await db.from("artwork_images").delete().eq("id", id).select("storage_path, artwork_id").single();
  if (error || !img) return { ok: false, message: error?.message ?? "Image not found." };
  await removeArtworkFiles([img.storage_path]);
  await audit(admin, "delete_image", "artwork", img.artwork_id, { path: img.storage_path });
  updateTag("catalog");
  return { ok: true, message: "Photo removed." };
}
