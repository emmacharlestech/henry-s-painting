/**
 * Validation shared by browser forms (instant feedback) and server actions (the real gate).
 * The database repeats the key limits as CHECK constraints.
 */
export type Errors = Partial<Record<string, string>>;

export const PHONE_RE = /^\+?[\d\s-]{10,15}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const COMMISSION_TYPES = ["painting", "pencil-drawing", "sculpture", "other"] as const;
export const BUDGETS = ["Under ₦50,000", "₦50,000 – ₦150,000", "₦150,000 – ₦500,000", "₦500,000 – ₦1,000,000", "Above ₦1,000,000", "Not sure yet"] as const;
export const AGE_GROUPS = { child: "Child (under 12)", teen: "Teen (12–17)", adult: "Adult (18+)" } as const;
export const LESSON_INTERESTS = ["Drawing", "Painting", "Sculpture", "Not sure yet"] as const;
export const LESSON_SCHEDULES = ["Weekdays", "Weekends", "School holidays"] as const;
export const ENQUIRY_TOPICS = ["General enquiry", "Buying an artwork", "Commission", "Printing", "Art lessons", "Order or delivery"] as const;

export const REFERENCE_MAX_FILES = 5;
export const REFERENCE_MAX_BYTES = 8 * 1024 * 1024;
export const REFERENCE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"] as const;

const len = (v: string | undefined | null) => (v ?? "").trim().length;

export function validateContact(d: { name?: string; phone?: string; email?: string }, e: Errors = {}) {
  if (len(d.name) < 2 || len(d.name) > 120) e.name = "Enter your name.";
  if (!PHONE_RE.test((d.phone ?? "").trim())) e.phone = "Enter a phone number we can reach you on, e.g. 0803 123 4567.";
  if (d.email && (!EMAIL_RE.test(d.email.trim()) || len(d.email) > 254)) e.email = "Check the email address.";
  return e;
}

export interface CommissionInput {
  type: string;
  idea: string;
  dimensions: string;
  deadline: string;
  budget: string;
  name: string;
  phone: string;
  email: string;
  location: string;
}

export function validateCommissionStep(step: number, d: CommissionInput): Errors {
  const e: Errors = {};
  if (step === 0 && !COMMISSION_TYPES.includes(d.type as (typeof COMMISSION_TYPES)[number])) e.type = "Choose the kind of artwork you want.";
  if (step === 1 && (len(d.idea) < 20 || len(d.idea) > 4000)) e.idea = "Tell us a little more (at least 20 characters).";
  if (step === 2) {
    if (!BUDGETS.includes(d.budget as (typeof BUDGETS)[number])) e.budget = "Choose a budget range, or “Not sure yet”.";
    if (len(d.dimensions) > 120) e.dimensions = "Keep the size under 120 characters.";
    if (d.deadline && !/^\d{4}-\d{2}-\d{2}$/.test(d.deadline)) e.deadline = "Choose a valid date.";
  }
  if (step === 3) {
    validateContact(d, e);
    if (len(d.location) > 120) e.location = "Keep the location under 120 characters.";
  }
  return e;
}

export function validateCommission(d: CommissionInput): Errors {
  return { ...validateCommissionStep(0, d), ...validateCommissionStep(1, d), ...validateCommissionStep(2, d), ...validateCommissionStep(3, d) };
}

export function validateReferenceFile(f: { type: string; size: number }): string | null {
  if (!REFERENCE_TYPES.includes(f.type as (typeof REFERENCE_TYPES)[number])) return "Only JPG, PNG, WebP or HEIC photos.";
  if (f.size <= 0 || f.size > REFERENCE_MAX_BYTES) return "Each photo must be under 8 MB.";
  return null;
}

export interface LessonInput {
  name: string;
  age: string;
  guardian: string;
  phone: string;
  email: string;
  interest: string;
  schedule: string;
  notes: string;
}

export function validateLesson(d: LessonInput): Errors {
  const e: Errors = {};
  if (len(d.name) < 2 || len(d.name) > 120) e.name = "Enter the student's name.";
  if (!(d.age in AGE_GROUPS)) e.age = "Choose an age group.";
  if (d.age !== "adult" && d.age in AGE_GROUPS && len(d.guardian) < 2) e.guardian = "Enter a parent or guardian's name.";
  validateContact({ phone: d.phone, email: d.email, name: "ok" }, e);
  if (!LESSON_INTERESTS.includes(d.interest as (typeof LESSON_INTERESTS)[number])) e.interest = "Choose what you'd like to learn.";
  if (d.schedule && !LESSON_SCHEDULES.includes(d.schedule as (typeof LESSON_SCHEDULES)[number])) e.schedule = "Choose a preferred time.";
  if (len(d.notes) > 2000) e.notes = "Keep notes under 2,000 characters.";
  return e;
}

export interface EnquiryInput {
  name: string;
  phone: string;
  email: string;
  topic: string;
  message: string;
}

export function validateEnquiry(d: EnquiryInput): Errors {
  const e = validateContact(d);
  if (d.topic && !ENQUIRY_TOPICS.includes(d.topic as (typeof ENQUIRY_TOPICS)[number])) e.topic = "Choose a topic.";
  if (len(d.message) < 10 || len(d.message) > 4000) e.message = "Write a short message (at least 10 characters).";
  return e;
}

export function validatePassword(pw: string): string | null {
  if (pw.length < 8) return "Use at least 8 characters.";
  if (pw.length > 72) return "Use 72 characters or fewer.";
  return null;
}

/** Only allow redirects to paths on this site. */
export function safeNext(next: string | null | undefined, fallback = "/account") {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export interface CheckoutInput {
  name: string;
  phone: string;
  email: string;
  fulfilment: "delivery" | "pickup";
  address: string;
  city: string;
  state: string;
  notes: string;
  items: { slug: string; qty: number }[];
  website?: string;
}

export function validateCheckout(d: CheckoutInput): Errors {
  const e = validateContact(d);
  if (!d.email || !EMAIL_RE.test(d.email.trim())) e.email = "Enter your email address for the receipt.";
  if (d.fulfilment === "delivery") {
    if (len(d.address) < 5 || len(d.address) > 200) e.address = "Enter your delivery address.";
    if (len(d.city) < 2 || len(d.city) > 80) e.city = "Enter your city or town.";
    if (len(d.state) < 2 || len(d.state) > 40) e.state = "Choose your state.";
  }
  if (len(d.notes) > 1000) e.notes = "Keep notes under 1,000 characters.";
  return e;
}
