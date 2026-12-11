"use client";

import { useActionState, useState } from "react";
import { changeDisplayName, changeLoginEmail, changeLoginPassword } from "@/app/actions/admin/account";
import { Input } from "@/components/ui/fields";
import { StateMessage, SubmitButton, type AdminState } from "./forms";

function Field({ id, name, label, hint, error, ...input }: { id: string; name?: string; label: string; hint?: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Input id={id} name={name ?? id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} {...input} />
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-[13px] text-stone">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

const ok = (s: AdminState) => (s && !s.errors ? s : null);

export function EmailForm({ current }: { current: string }) {
  const [state, action] = useActionState(changeLoginEmail, null);
  const [value, setValue] = useState(""); // kept when the form submits, so a mistake doesn't wipe it
  const e = state?.errors ?? {};
  return (
    <form action={action} className="flex max-w-md flex-col gap-4" noValidate>
      <p className="text-sm text-stone">
        You sign in with <strong className="font-medium text-charcoal">{current}</strong>.
      </p>
      <Field id="email" label="New sign-in email" type="email" autoComplete="email" value={value} onChange={(ev) => setValue(ev.target.value)} error={e.email} />
      <Field id="email_current_password" name="current_password" label="Your current password" type="password" autoComplete="current-password" hint="To confirm it's you." error={e.current_password} />
      <div className="flex items-center gap-4">
        <SubmitButton size="sm">Change email</SubmitButton>
        <StateMessage state={ok(state)} />
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changeLoginPassword, null);
  const [show, setShow] = useState(false);
  const e = state?.errors ?? {};
  const type = show ? "text" : "password";
  return (
    <form action={action} className="flex max-w-md flex-col gap-4" noValidate>
      <Field id="current_password" label="Current password" type={type} autoComplete="current-password" error={e.current_password} />
      <Field id="password" label="New password" type={type} autoComplete="new-password" hint="At least 8 characters. A short sentence is easy to remember and hard to guess." error={e.password} />
      <Field id="confirm" label="Type the new password again" type={type} autoComplete="new-password" error={e.confirm} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={show} onChange={(ev) => setShow(ev.target.checked)} className="h-4 w-4 accent-navy" /> Show passwords
      </label>
      <div className="flex items-center gap-4">
        <SubmitButton size="sm">Change password</SubmitButton>
        <StateMessage state={ok(state)} />
      </div>
    </form>
  );
}

export function NameForm({ name }: { name: string }) {
  const [state, action] = useActionState(changeDisplayName, null);
  return (
    <form action={action} className="flex max-w-md flex-col gap-4" noValidate>
      <Field id="full_name" label="Your name" defaultValue={name} autoComplete="name" error={state?.errors?.full_name} />
      <div className="flex items-center gap-4">
        <SubmitButton size="sm">Save name</SubmitButton>
        <StateMessage state={ok(state)} />
      </div>
    </form>
  );
}
