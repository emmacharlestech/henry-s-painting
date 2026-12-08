"use client";

import { useActionState } from "react";
import { StateMessage, SubmitButton, type AdminState } from "./forms";

export function PublishToggle({ id, published, action }: { id: string; published: boolean; action: (prev: AdminState, form: FormData) => Promise<AdminState> }) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="publish" value={published ? "0" : "1"} />
      <p className="text-sm text-stone">{published ? "Visible in the shop and collections." : "Hidden from visitors. Only admins can see it."}</p>
      <SubmitButton variant={published ? "outline" : "primary"} size="sm" className="self-start">
        {published ? "Unpublish" : "Publish now"}
      </SubmitButton>
      <StateMessage state={state} />
    </form>
  );
}
