"use server";

import { after } from "next/server";
import type { AdminState } from "@/components/admin/forms";
import { audit, nairaToKobo, requireAdmin } from "@/lib/admin";
import { emailCommissionUpdate } from "@/lib/email";
import { formatNaira } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const STATUSES = ["new", "reviewing", "quoted", "accepted", "in_progress", "completed", "declined", "cancelled"] as const;
const LABEL: Record<string, string> = { reviewing: "Henry is reviewing your request", quoted: "Your quote is ready", accepted: "Your commission is confirmed", in_progress: "Work on your piece has started", completed: "Your piece is complete", declined: "Update on your request", cancelled: "Your commission has been cancelled" };

export async function updateCommission(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const reference = str(form, "reference");
  const status = str(form, "status") as (typeof STATUSES)[number];
  if (!STATUSES.includes(status)) return { ok: false, message: "Choose a valid status." };
  const quoteRaw = str(form, "quote");
  const quote = quoteRaw ? nairaToKobo(quoteRaw) : null;
  if (quoteRaw && quote == null) return { ok: false, message: "Enter the quote in naira, e.g. 250000." };
  if (status === "quoted" && quote == null) return { ok: false, message: "Enter the quote amount before marking it as quoted." };
  const quoteNote = str(form, "quote_note").slice(0, 1000);
  const message = str(form, "message").slice(0, 1000);
  const notify = form.get("notify") === "on";

  const db = await createClient();
  const { data: before } = await db.from("commissions").select("status, user_id").eq("reference", reference).single();
  if (!before) return { ok: false, message: "Commission not found." };
  const { error } = await db
    .from("commissions")
    .update({ status, quote_kobo: quote, quote_note: quoteNote || null, admin_note: str(form, "admin_note").slice(0, 4000) || null })
    .eq("reference", reference);
  if (error) return { ok: false, message: error.message };

  if (notify && status !== before.status && LABEL[status]) {
    const body = [status === "quoted" && quote != null ? `Quote: ${formatNaira(quote)}${quoteNote ? `. ${quoteNote}` : ""}` : null, message || null].filter(Boolean).join("\n\n");
    if (before.user_id) {
      await db.from("notifications").insert({ user_id: before.user_id, title: `${LABEL[status]} (${reference})`, body: body || null, link: "/account/commissions" });
    }
    after(() => emailCommissionUpdate(reference, `${LABEL[status]}.${body ? `\n\n${body}` : ""}\n\nReply to this email or message the studio on WhatsApp with any questions.`).catch(() => {}));
  }
  await audit(admin, "update", "commission", reference, { from: before.status, to: status, quote });
  return { ok: true, message: notify && status !== before.status ? "Saved and the customer was notified." : "Saved." };
}
