"use client";

import { useActionState, useId } from "react";
import { updateProfile } from "@/app/actions/account";
import { FormMessage } from "@/components/forms/whatsapp-submit";
import { buttonClass } from "@/components/ui/button";
import { Field, Input, describedBy } from "@/components/ui/fields";

export function ProfileForm({ profile, email }: { profile: { full_name: string | null; phone: string | null; marketing_opt_in: boolean }; email: string }) {
  const p = useId();
  const [state, action, pending] = useActionState(updateProfile, null);
  return (
    <form action={action} noValidate className="grid gap-6 border border-line bg-paper p-6 sm:grid-cols-2 sm:p-8">
      <Field id={`${p}-full_name`} label="Full name" required error={state?.errors?.full_name}>
        <Input id={`${p}-full_name`} name="full_name" autoComplete="name" defaultValue={profile.full_name ?? ""} aria-invalid={!!state?.errors?.full_name} aria-describedby={describedBy(`${p}-full_name`, undefined, state?.errors?.full_name)} />
      </Field>
      <Field id={`${p}-phone`} label="Phone / WhatsApp" error={state?.errors?.phone}>
        <Input id={`${p}-phone`} name="phone" type="tel" autoComplete="tel" defaultValue={profile.phone ?? ""} aria-invalid={!!state?.errors?.phone} aria-describedby={describedBy(`${p}-phone`, undefined, state?.errors?.phone)} />
      </Field>
      <Field id={`${p}-email`} label="Email" hint="Contact the studio to change your sign-in email." className="sm:col-span-2" required>
        <Input id={`${p}-email`} value={email} readOnly disabled aria-describedby={`${p}-email-hint`} />
      </Field>
      <label className="flex items-start gap-3 text-sm sm:col-span-2">
        <input type="checkbox" name="marketing_opt_in" defaultChecked={profile.marketing_opt_in} className="mt-0.5 h-5 w-5 shrink-0 accent-navy" />
        <span>Email me about new work and studio news. You can turn this off any time.</span>
      </label>
      <div className="flex flex-col gap-3 sm:col-span-2">
        <FormMessage message={state?.message} />
        {state?.success && (
          <p role="status" className="text-sm text-success">
            {state.success}
          </p>
        )}
        <button type="submit" disabled={pending} className={buttonClass("primary", "md", "self-start")}>
          {pending ? "Saving…" : "Save details"}
        </button>
      </div>
    </form>
  );
}
