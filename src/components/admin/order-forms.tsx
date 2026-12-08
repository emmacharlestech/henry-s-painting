"use client";

import { useActionState, useId } from "react";
import { saveOrderNote, updateOrderStatus } from "@/app/actions/admin/orders";
import { Select, Textarea } from "@/components/ui/fields";
import { StateMessage, SubmitButton } from "./forms";

const NEXT: Record<string, { value: string; label: string }[]> = {
  pending_payment: [{ value: "cancelled", label: "Cancel order" }],
  paid: [
    { value: "processing", label: "Being prepared" },
    { value: "ready", label: "Ready (for collection or dispatch)" },
    { value: "shipped", label: "Shipped / on its way" },
    { value: "delivered", label: "Delivered" },
    { value: "refunded", label: "Refunded" },
    { value: "cancelled", label: "Cancelled" },
  ],
};

export function OrderStatusForm({ orderNumber, status }: { orderNumber: string; status: string }) {
  const p = useId();
  const [state, action] = useActionState(updateOrderStatus, null);
  const options = NEXT[status] ?? NEXT.paid.filter((o) => o.value !== status);
  if (status === "cancelled" || status === "refunded") return <p className="text-sm text-stone">This order is closed.</p>;
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="order_number" value={orderNumber} />
      <label htmlFor={`${p}-s`} className="text-sm font-medium">
        New status
      </label>
      <Select id={`${p}-s`} name="status" defaultValue={options[0]?.value}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
      <label htmlFor={`${p}-n`} className="text-sm font-medium">
        Message to the customer <span className="font-normal text-stone">(optional)</span>
      </label>
      <Textarea id={`${p}-n`} name="note" rows={3} placeholder="e.g. Sent by courier, tracking number 123456" className="min-h-0" />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="notify" defaultChecked className="h-4 w-4 accent-navy" /> Notify the customer (email and account)
      </label>
      <SubmitButton size="sm" className="self-start">
        Update status
      </SubmitButton>
      <StateMessage state={state} />
    </form>
  );
}

export function OrderNoteForm({ orderNumber, note, attention }: { orderNumber: string; note: string; attention: boolean }) {
  const p = useId();
  const [state, action] = useActionState(saveOrderNote, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="order_number" value={orderNumber} />
      <label htmlFor={`${p}-note`} className="text-sm font-medium">
        Internal note <span className="font-normal text-stone">(only admins see this)</span>
      </label>
      <Textarea id={`${p}-note`} name="admin_note" rows={4} defaultValue={note} className="min-h-0" />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="needs_attention" defaultChecked={attention} className="h-4 w-4 accent-navy" /> Needs attention
      </label>
      <SubmitButton size="sm" variant="outline" className="self-start">
        Save note
      </SubmitButton>
      <StateMessage state={state} />
    </form>
  );
}
