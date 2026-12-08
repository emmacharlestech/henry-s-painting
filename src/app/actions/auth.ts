"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { backendEnabled } from "@/lib/env";
import { site } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { EMAIL_RE, PHONE_RE, safeNext, validatePassword, type Errors } from "@/lib/validation";

export type AuthState = { errors?: Errors; message?: string; success?: string } | null;

const UNAVAILABLE: AuthState = { message: "Accounts are not available yet." };
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function origin() {
  const h = await headers();
  return h.get("origin") ?? site.url;
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  if (!backendEnabled) return UNAVAILABLE;
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const errors: Errors = {};
  if (!EMAIL_RE.test(email)) errors.email = "Enter your email address.";
  if (!password) errors.password = "Enter your password.";
  if (Object.keys(errors).length) return { errors };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") return { message: "Please confirm your email first. Check your inbox for the link we sent." };
    return { message: "Email or password is incorrect." };
  }
  redirect(safeNext(str(form, "next")));
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  if (!backendEnabled) return UNAVAILABLE;
  const fullName = str(form, "full_name");
  const phone = str(form, "phone");
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const errors: Errors = {};
  if (fullName.length < 2 || fullName.length > 120) errors.full_name = "Enter your full name.";
  if (phone && !PHONE_RE.test(phone)) errors.phone = "Check the phone number.";
  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";
  const pw = validatePassword(password);
  if (pw) errors.password = pw;
  if (Object.keys(errors).length) return { errors };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, phone },
      emailRedirectTo: `${await origin()}/auth/confirm?next=/account`,
    },
  });
  if (error) {
    if (error.code === "weak_password") return { errors: { password: "Choose a stronger password." } };
    if (error.code === "over_email_send_rate_limit") return { message: "Too many attempts. Please wait a few minutes and try again." };
    return { message: "We couldn't create your account. Please try again." };
  }
  // With email confirmation on, no session is returned until the link is clicked.
  if (data.session) redirect("/account");
  return { success: `We've sent a confirmation link to ${email}. Open it to activate your account.` };
}

export async function requestPasswordReset(_: AuthState, form: FormData): Promise<AuthState> {
  if (!backendEnabled) return UNAVAILABLE;
  const email = str(form, "email").toLowerCase();
  if (!EMAIL_RE.test(email)) return { errors: { email: "Enter a valid email address." } };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await origin()}/auth/confirm?next=/reset-password` });
  // Same answer whether or not the account exists, so emails can't be probed.
  return { success: `If an account exists for ${email}, we've sent a link to reset the password.` };
}

export async function updatePassword(_: AuthState, form: FormData): Promise<AuthState> {
  if (!backendEnabled) return UNAVAILABLE;
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  const pw = validatePassword(password);
  if (pw) return { errors: { password: pw } };
  if (password !== confirm) return { errors: { confirm: "The passwords don't match." } };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return { message: "Your reset link has expired. Request a new one." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return { errors: { password: "Choose a password you haven't used before." } };
    return { message: "We couldn't update your password. Please try again." };
  }
  return { success: "Your password has been updated." };
}

export async function signOut() {
  if (backendEnabled) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
