"use server";

import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { emailStudioAlert } from "@/lib/email";
import { getSessionUser } from "@/lib/auth";
import { COMMISSION_BUCKET, backendEnabled } from "@/lib/env";
import { withinRateLimit } from "@/lib/request";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  AGE_GROUPS,
  EMAIL_RE,
  REFERENCE_MAX_FILES,
  validateCommission,
  validateEnquiry,
  validateLesson,
  validateReferenceFile,
  type CommissionInput,
  type EnquiryInput,
  type Errors,
  type LessonInput,
} from "@/lib/validation";

/**
 * Public form submissions. Each action re-validates on the server, checks a honeypot,
 * applies a per-IP rate limit, then writes with the service role (no anonymous table
 * access exists in the database).
 */

export type FormResult =
  | { ok: true; reference?: string }
  | { ok: false; errors?: Errors; message?: string };

const TOO_MANY = "Too many submissions from your connection. Please wait a few minutes and try again.";
const UNAVAILABLE = "Online submissions are not available right now. Please message the studio on WhatsApp.";
const FAILED = "Something went wrong saving your request. Please try again, or message the studio on WhatsApp.";
const clean = (v: string | undefined | null) => {
  const s = (v ?? "").trim();
  return s.length ? s : null;
};

/* ----------------------------- Enquiries ----------------------------- */

export async function submitEnquiry(input: EnquiryInput & { website?: string }): Promise<FormResult> {
  if (!backendEnabled) return { ok: false, message: UNAVAILABLE };
  if (input.website) return { ok: true }; // honeypot: quietly drop bots
  const errors = validateEnquiry(input);
  if (Object.keys(errors).length) return { ok: false, errors };
  if (!(await withinRateLimit("enquiry", 5, 3600))) return { ok: false, message: TOO_MANY };

  const user = await getSessionUser();
  const { error } = await createAdminClient().from("enquiries").insert({
    user_id: user?.id ?? null,
    full_name: input.name.trim(),
    phone: input.phone.trim(),
    email: clean(input.email),
    topic: clean(input.topic),
    message: input.message.trim(),
  });
  if (error) {
    console.error("enquiry insert failed", error.message);
    return { ok: false, message: FAILED };
  }
  after(() => emailStudioAlert(`New message: ${input.topic || "General enquiry"}`, `${input.name.trim()} (${input.phone.trim()}${input.email ? `, ${input.email.trim()}` : ""}) wrote:

${input.message.trim()}`).catch(() => {}));
  return { ok: true };
}

/* ------------------------------ Lessons ------------------------------ */

export async function submitLessonRegistration(input: LessonInput & { website?: string }): Promise<FormResult> {
  if (!backendEnabled) return { ok: false, message: UNAVAILABLE };
  if (input.website) return { ok: true };
  const errors = validateLesson(input);
  if (Object.keys(errors).length) return { ok: false, errors };
  if (!(await withinRateLimit("lesson", 5, 3600))) return { ok: false, message: TOO_MANY };

  const user = await getSessionUser();
  const { error } = await createAdminClient().from("lesson_registrations").insert({
    user_id: user?.id ?? null,
    student_name: input.name.trim(),
    age_group: input.age as keyof typeof AGE_GROUPS,
    guardian_name: input.age === "adult" ? null : clean(input.guardian),
    phone: input.phone.trim(),
    email: clean(input.email),
    interest: input.interest,
    preferred_schedule: clean(input.schedule),
    notes: clean(input.notes),
  });
  if (error) {
    console.error("lesson registration insert failed", error.message);
    return { ok: false, message: FAILED };
  }
  after(() => emailStudioAlert(`New lesson registration: ${input.name.trim()}`, `${input.name.trim()} (${AGE_GROUPS[input.age as keyof typeof AGE_GROUPS]}) wants to learn ${input.interest}.
Phone: ${input.phone.trim()}${input.guardian ? `
Guardian: ${input.guardian.trim()}` : ""}${input.notes ? `
Notes: ${input.notes.trim()}` : ""}`).catch(() => {}));
  return { ok: true };
}

/* ----------------------------- Newsletter ---------------------------- */

export async function subscribeNewsletter(input: { email: string; website?: string }): Promise<FormResult> {
  if (!backendEnabled) return { ok: false, message: UNAVAILABLE };
  if (input.website) return { ok: true };
  const email = input.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) return { ok: false, errors: { email: "Enter a valid email address." } };
  if (!(await withinRateLimit("newsletter", 5, 3600))) return { ok: false, message: TOO_MANY };

  const { error } = await createAdminClient().from("newsletter_subscribers").insert({ email, source: "website" });
  // 23505 = already subscribed; treat as success without revealing whether the email exists.
  if (error && error.code !== "23505") {
    console.error("newsletter insert failed", error.message);
    return { ok: false, message: FAILED };
  }
  return { ok: true };
}

/* ----------------------------- Commissions --------------------------- */

export type StartCommissionResult =
  | { ok: true; id: string; reference: string; uploads: { path: string; token: string }[] }
  | { ok: false; errors?: Errors; message?: string };

/**
 * Step 1 of a commission submission: saves the request and returns one-time signed
 * upload tokens so the browser can upload reference photos straight to private storage.
 * (Sending photos through the server would hit Vercel's 4.5 MB request limit.)
 */
export async function startCommission(
  input: CommissionInput & { website?: string },
  files: { type: string; size: number }[],
): Promise<StartCommissionResult> {
  if (!backendEnabled) return { ok: false, message: UNAVAILABLE };
  if (input.website) return { ok: false, message: FAILED };
  const errors = validateCommission(input);
  if (files.length > REFERENCE_MAX_FILES) errors.files = `You can add up to ${REFERENCE_MAX_FILES} photos.`;
  const badFile = files.map(validateReferenceFile).find(Boolean);
  if (badFile) errors.files = badFile;
  if (Object.keys(errors).length) return { ok: false, errors };
  if (!(await withinRateLimit("commission", 5, 3600))) return { ok: false, message: TOO_MANY };

  const admin = createAdminClient();
  const user = await getSessionUser();
  const { data, error } = await admin
    .from("commissions")
    .insert({
      user_id: user?.id ?? null,
      artwork_type: input.type,
      idea: input.idea.trim(),
      dimensions: clean(input.dimensions),
      deadline: clean(input.deadline),
      budget_range: input.budget,
      full_name: input.name.trim(),
      phone: input.phone.trim(),
      email: clean(input.email),
      location: clean(input.location),
    })
    .select("id, reference")
    .single();
  if (error || !data) {
    console.error("commission insert failed", error?.message);
    return { ok: false, message: FAILED };
  }

  const uploads: { path: string; token: string }[] = [];
  for (const [i, f] of files.entries()) {
    const ext = f.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
    const path = `${data.id}/${i + 1}-${randomUUID()}.${ext}`;
    const { data: signed, error: signError } = await admin.storage.from(COMMISSION_BUCKET).createSignedUploadUrl(path);
    if (signError || !signed) {
      console.error("signed upload url failed", signError?.message);
      continue; // the request is saved; the customer can still send photos on WhatsApp
    }
    uploads.push({ path: signed.path, token: signed.token });
  }

  after(() => emailStudioAlert(`New commission request ${data.reference}`, `${input.name.trim()} (${input.phone.trim()}) wants a ${input.type}.
Budget: ${input.budget}

${input.idea.trim()}`).catch(() => {}));
  return { ok: true, id: data.id, reference: data.reference, uploads };
}

/**
 * Step 2: records the photos the browser uploaded. Only accepts files inside this
 * commission's own folder that really exist in storage, within an hour of submission.
 */
export async function finishCommission(id: string, paths: string[]): Promise<FormResult> {
  if (!backendEnabled) return { ok: false, message: UNAVAILABLE };
  if (!/^[0-9a-f-]{36}$/.test(id) || paths.length === 0 || paths.length > REFERENCE_MAX_FILES) return { ok: false, message: FAILED };
  if (!paths.every((p) => p.startsWith(`${id}/`) && !p.includes(".."))) return { ok: false, message: FAILED };

  const admin = createAdminClient();
  const { data: commission } = await admin.from("commissions").select("id, reference, created_at").eq("id", id).single();
  if (!commission || Date.now() - new Date(commission.created_at).getTime() > 60 * 60 * 1000) return { ok: false, message: FAILED };

  const { count } = await admin.from("commission_images").select("id", { count: "exact", head: true }).eq("commission_id", id);
  if ((count ?? 0) > 0) return { ok: true, reference: commission.reference };

  const { data: objects } = await admin.storage.from(COMMISSION_BUCKET).list(id, { limit: 20 });
  const existing = new Set((objects ?? []).map((o) => `${id}/${o.name}`));
  const rows = paths.filter((p) => existing.has(p)).map((storage_path) => ({ commission_id: id, storage_path }));
  if (rows.length) {
    const { error } = await admin.from("commission_images").insert(rows);
    if (error) console.error("commission images insert failed", error.message);
  }
  return { ok: true, reference: commission.reference };
}
