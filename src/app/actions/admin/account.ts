"use server";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { AdminState } from "@/components/admin/forms";
import { audit, requireAdmin } from "@/lib/admin";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";
import { withinRateLimit } from "@/lib/request";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { EMAIL_RE, validatePassword } from "@/lib/validation";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/**
 * Checks the signed-in admin's current password without touching their browser session:
 * a throwaway client signs in and is discarded. Rate limited against guessing.
 */
async function verifyCurrentPassword(userId: string, password: string): Promise<{ email: string } | { error: string }> {
  if (!password) return { error: "Enter your current password." };
  if (!(await withinRateLimit("admin-reauth", 10, 3600))) return { error: "Too many attempts. Please wait a while and try again." };
  const { data } = await createAdminClient().auth.admin.getUserById(userId);
  const email = data.user?.email;
  if (!email) return { error: "Your account could not be found. Sign out and in again." };
  const probe = createSupabaseClient(supabaseUrl, supabasePublishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await probe.auth.signInWithPassword({ email, password });
  if (error) return { error: "Your current password is not correct." };
  await probe.auth.signOut({ scope: "local" });
  return { email };
}

/** Changes the sign-in email straight away (no confirmation email), after the current password is confirmed. */
export async function changeLoginEmail(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin("/admin/account");
  const email = str(form, "email").toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, errors: { email: "Enter a valid email address." } };
  const check = await verifyCurrentPassword(admin.id, String(form.get("current_password") ?? ""));
  if ("error" in check) return { ok: false, errors: { current_password: check.error } };
  if (check.email.toLowerCase() === email) return { ok: false, errors: { email: "That is already your sign-in email." } };

  const { error } = await createAdminClient().auth.admin.updateUserById(admin.id, { email, email_confirm: true });
  if (error) {
    if (error.code === "email_exists" || /already/i.test(error.message)) return { ok: false, errors: { email: "Another account already uses this email." } };
    return { ok: false, message: "We couldn't change the email. Please try again." };
  }
  await audit(admin, "change_email", "profile", admin.id, { from: check.email, to: email });
  // Refresh the session so the new email is used straight away.
  await (await createClient()).auth.refreshSession();
  return { ok: true, message: `Done. Sign in with ${email} from now on.` };
}

export async function changeLoginPassword(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin("/admin/account");
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  const pw = validatePassword(password);
  if (pw) return { ok: false, errors: { password: pw } };
  if (password !== confirm) return { ok: false, errors: { confirm: "The two new passwords don't match." } };
  const check = await verifyCurrentPassword(admin.id, String(form.get("current_password") ?? ""));
  if ("error" in check) return { ok: false, errors: { current_password: check.error } };

  const { error } = await (await createClient()).auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return { ok: false, errors: { password: "Choose a password different from the current one." } };
    return { ok: false, message: "We couldn't change the password. Please try again." };
  }
  await audit(admin, "change_password", "profile", admin.id);
  return { ok: true, message: "Password changed. Use the new one next time you sign in." };
}

/** The name shown in the dashboard ("Welcome, Henry"). */
export async function changeDisplayName(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin("/admin/account");
  const name = str(form, "full_name");
  if (name.length < 2 || name.length > 120) return { ok: false, errors: { full_name: "Enter your name (2–120 characters)." } };
  const { error } = await (await createClient()).from("profiles").update({ full_name: name }).eq("id", admin.id);
  if (error) return { ok: false, message: error.message };
  return { ok: true, message: "Name saved." };
}
