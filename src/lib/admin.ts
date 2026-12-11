import "server-only";
import { notFound, redirect } from "next/navigation";
import { getSessionUser, type SessionUser } from "./auth";
import { ARTWORK_BUCKET } from "./env";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";

export type AdminRole = "admin" | "owner";
export interface AdminUser extends SessionUser {
  role: AdminRole;
  name: string;
}

/**
 * Gate for every admin page and server action. Verifies the session (JWT) and the
 * profile role on the server. The database's RLS policies check is_admin() again,
 * so admin writes go through the user's own client, not the service role.
 */
export async function requireAdmin(next = "/admin"): Promise<AdminUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("role, full_name").eq("id", user.id).single();
  if (!data || (data.role !== "admin" && data.role !== "owner")) notFound(); // hide the admin area from non-admins
  return { ...user, role: data.role, name: data.full_name ?? user.email };
}

export async function requireOwner(next = "/admin/team"): Promise<AdminUser> {
  const admin = await requireAdmin(next);
  if (admin.role !== "owner") notFound(); // hide the admin area from non-admins
  return admin;
}

/** Records who changed what. Written with the service role after the admin check. */
export async function audit(actor: AdminUser, action: string, entity: string, entityId: string | null, details?: Record<string, unknown>) {
  const { error } = await createAdminClient()
    .from("audit_log")
    .insert({ actor_id: actor.id, action, entity, entity_id: entityId, details: details ?? null });
  if (error) console.error("audit log failed", error.message);
}

/**
 * Deletes files from the public artworks bucket. Uses the service role because Storage only deletes
 * objects the caller can also SELECT, and the bucket has no select policy (files are served via public URLs).
 * Call it only after requireAdmin(), with paths read from the database or validated by the caller.
 */
export async function removeArtworkFiles(paths: string[]) {
  const clean = paths.filter((p) => p && !p.includes(".."));
  if (!clean.length) return;
  const { error } = await createAdminClient().storage.from(ARTWORK_BUCKET).remove(clean);
  if (error) console.error("storage remove failed", error.message);
}

/** Slug prefix used by scripts/placeholders.mjs for the temporary sample artworks. */
export const SAMPLE_PREFIX = "placeholder-";

/** Admin-facing slug helper: "Portrait in Red" → "portrait-in-red". */
export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** "₦45,000" / "45000" / "45,000.50" → kobo. Returns null if not a valid amount. */
export function nairaToKobo(input: string): number | null {
  const cleaned = input.replace(/[₦,\s]/g, "");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}
