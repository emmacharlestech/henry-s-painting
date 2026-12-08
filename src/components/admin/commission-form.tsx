"use client";

import { useActionState, useId } from "react";
import { updateCommission } from "@/app/actions/admin/commissions";
import { Input, Select, Textarea } from "@/components/ui/fields";
import { StateMessage, SubmitButton } from "./forms";

const OPTIONS = [
  ["new", "New"],
  ["reviewing", "Reviewing"],
  ["quoted", "Quote sent"],
  ["accepted", "Accepted by customer"],
  ["in_progress", "In progress"],
  ["completed", "Completed"],
  ["declined", "Declined"],
  ["cancelled", "Cancelled"],
];

export function CommissionForm({ c }: { c: { reference: string; status: string; quote: string; quote_note: string; admin_note: string } }) {
  const p = useId();
  const [state, action] = useActionState(updateCommission, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="reference" value={c.reference} />
      <label className="flex flex-col gap-1.5 text-sm font-medium" htmlFor={`${p}-s`}>
        Status
        <Select id={`${p}-s`} name="status" defaultValue={c.status}>
          {OPTIONS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium" htmlFor={`${p}-q`}>
        Quote (₦)
        <Input id={`${p}-q`} name="quote" inputMode="decimal" defaultValue={c.quote} placeholder="250000" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium" htmlFor={`${p}-qn`}>
        What the quote includes
        <Textarea id={`${p}-qn`} name="quote_note" rows={2} defaultValue={c.quote_note} placeholder="Size, medium, framing, delivery time" className="min-h-0" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium" htmlFor={`${p}-m`}>
        Message to the customer <span className="font-normal text-stone">(sent with the update)</span>
        <Textarea id={`${p}-m`} name="message" rows={3} className="min-h-0" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="notify" defaultChecked className="h-4 w-4 accent-navy" /> Notify the customer when the status changes
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium" htmlFor={`${p}-an`}>
        Internal note <span className="font-normal text-stone">(only admins see this)</span>
        <Textarea id={`${p}-an`} name="admin_note" rows={3} defaultValue={c.admin_note} className="min-h-0" />
      </label>
      <SubmitButton size="sm" className="self-start">
        Save
      </SubmitButton>
      <StateMessage state={state} />
    </form>
  );
}
