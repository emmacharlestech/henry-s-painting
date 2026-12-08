"use server";

import { refresh } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { backendEnabled } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { PHONE_RE, type Errors } from "@/lib/validation";

/** Signed-in customer actions. All run as the user, so RLS limits them to their own rows. */

export type ProfileState = { errors?: Errors; message?: string; success?: string } | null;

export async function updateProfile(_: ProfileState, form: FormData): Promise<ProfileState> {
  const user = await getSessionUser();
  if (!user) return { message: "Please sign in again." };
  const fullName = String(form.get("full_name") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const marketing = form.get("marketing_opt_in") === "on";
  const errors: Errors = {};
  if (fullName.length < 2 || fullName.length > 120) errors.full_name = "Enter your full name.";
  if (phone && !PHONE_RE.test(phone)) errors.phone = "Check the phone number.";
  if (Object.keys(errors).length) return { errors };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, phone: phone || null, marketing_opt_in: marketing })
    .eq("id", user.id);
  if (error) return { message: "We couldn't save your details. Please try again." };
  refresh();
  return { success: "Your details have been saved." };
}

export type SaveResult = { ok: true; saved: boolean } | { ok: false; reason: "signin" | "error" };

export async function toggleSavedArtwork(slug: string): Promise<SaveResult> {
  if (!backendEnabled) return { ok: false, reason: "error" };
  const user = await getSessionUser();
  if (!user) return { ok: false, reason: "signin" };
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return { ok: false, reason: "error" };

  const supabase = await createClient();
  const { data: artwork } = await supabase.from("artworks").select("id").eq("slug", slug).single();
  if (!artwork) return { ok: false, reason: "error" };

  const { data: existing } = await supabase
    .from("saved_artworks")
    .select("artwork_id")
    .eq("user_id", user.id)
    .eq("artwork_id", artwork.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from("saved_artworks").delete().eq("user_id", user.id).eq("artwork_id", artwork.id);
    return error ? { ok: false, reason: "error" } : { ok: true, saved: false };
  }
  const { error } = await supabase.from("saved_artworks").insert({ user_id: user.id, artwork_id: artwork.id });
  return error ? { ok: false, reason: "error" } : { ok: true, saved: true };
}

export async function markAllNotificationsRead() {
  const user = await getSessionUser();
  if (!user) return;
  const supabase = await createClient();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
  refresh();
}
