"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import type { AdminState } from "@/components/admin/forms";
import { audit, requireAdmin } from "@/lib/admin";
import { emailOrderStatus } from "@/lib/email";
import { createClient } from "@/lib/supabase/server";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const STATUSES = ["pending_payment", "paid", "processing", "ready", "shipped", "delivered", "cancelled", "refunded"] as const;
const LABEL: Record<string, string> = { processing: "Being prepared", ready: "Ready", shipped: "On its way", delivered: "Delivered", cancelled: "Cancelled", refunded: "Refunded", paid: "Paid", pending_payment: "Awaiting payment" };

/** Moves an order along. Payment status itself only changes through verified Paystack payments. */
export async function updateOrderStatus(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const number = str(form, "order_number");
  const status = str(form, "status") as (typeof STATUSES)[number];
  const note = str(form, "note").slice(0, 1000);
  const notify = form.get("notify") === "on";
  if (!STATUSES.includes(status) || status === "paid" || status === "pending_payment") return { ok: false, message: "Choose a valid status." };

  const db = await createClient();
  const { data: order } = await db.from("orders").select("id, status, user_id").eq("order_number", number).single();
  if (!order) return { ok: false, message: "Order not found." };
  if (order.status === status) return { ok: false, message: "The order already has that status." };
  if (order.status === "pending_payment" && !["cancelled"].includes(status)) return { ok: false, message: "This order hasn't been paid. It can only be cancelled." };

  const { error } = await db.from("orders").update({ status }).eq("id", order.id);
  if (error) return { ok: false, message: error.message };
  await db.from("order_status_history").insert({ order_id: order.id, status, note: note || null, created_by: admin.id });

  // Cancelling an unpaid order frees any originals it was holding.
  if (status === "cancelled" && order.status === "pending_payment") {
    const { data: items } = await db.from("order_items").select("artwork_id").eq("order_id", order.id);
    const ids = (items ?? []).map((i) => i.artwork_id).filter(Boolean) as string[];
    if (ids.length) await db.from("artworks").update({ availability: "available", reserved_until: null }).in("id", ids).eq("availability", "reserved");
    updateTag("catalog");
  }

  if (notify) {
    if (order.user_id) {
      await db.from("notifications").insert({ user_id: order.user_id, title: `Order ${number}: ${LABEL[status]}`, body: note || null, link: `/account/orders/${number}` });
    }
    after(() => emailOrderStatus(number, status, note || null).catch((e) => console.error("status email failed", e)));
  }
  await audit(admin, "status", "order", number, { from: order.status, to: status, notified: notify });
  return { ok: true, message: `Marked as ${LABEL[status].toLowerCase()}${notify ? " and the customer was notified" : ""}.` };
}

export async function saveOrderNote(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const number = str(form, "order_number");
  const db = await createClient();
  const { error } = await db
    .from("orders")
    .update({ admin_note: str(form, "admin_note").slice(0, 4000) || null, needs_attention: form.get("needs_attention") === "on" })
    .eq("order_number", number);
  if (error) return { ok: false, message: error.message };
  await audit(admin, "note", "order", number);
  return { ok: true, message: "Saved." };
}
