"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { requestPasswordReset, signIn, signUp, updatePassword, type AuthState } from "@/app/actions/auth";
import { FormMessage } from "@/components/forms/whatsapp-submit";
import { buttonClass } from "@/components/ui/button";
import { Field, Input, describedBy } from "@/components/ui/fields";
import { CheckIcon } from "@/components/ui/icons";

function Success({ text }: { text: string }) {
  return (
    <div role="status" className="flex gap-3 border border-success/30 bg-success/5 p-4 text-sm leading-6 text-charcoal">
      <CheckIcon size={18} className="mt-0.5 shrink-0 text-success" />
      <p>{text}</p>
    </div>
  );
}

function useField(p: string, state: AuthState) {
  return (k: string) => ({
    id: `${p}-${k}`,
    name: k,
    "aria-invalid": !!state?.errors?.[k],
    "aria-describedby": describedBy(`${p}-${k}`, undefined, state?.errors?.[k]),
  });
}

const card = "flex flex-col gap-6 border border-line bg-paper p-6 sm:p-10";

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const p = useId();
  const [state, action, pending] = useActionState(signIn, null);
  const f = useField(p, state);
  return (
    <form action={action} className={card} noValidate>
      <input type="hidden" name="next" value={next} />
      {linkError && <FormMessage message="That link has expired or was already used. Sign in, or request a new link." />}
      <Field id={`${p}-email`} label="Email" required error={state?.errors?.email}>
        <Input {...f("email")} type="email" autoComplete="email" required />
      </Field>
      <Field id={`${p}-password`} label="Password" required error={state?.errors?.password}>
        <Input {...f("password")} type="password" autoComplete="current-password" required />
      </Field>
      <FormMessage message={state?.message} />
      <button type="submit" disabled={pending} className={buttonClass("primary", "md", "w-full")}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <div className="flex flex-wrap justify-between gap-3 text-sm">
        <Link href="/forgot-password" className="text-stone underline underline-offset-4 hover:text-navy">
          Forgot your password?
        </Link>
        <Link href={`/register${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-gold-deep underline underline-offset-4">
          Create an account
        </Link>
      </div>
    </form>
  );
}

export function RegisterForm() {
  const p = useId();
  const [state, action, pending] = useActionState(signUp, null);
  const f = useField(p, state);
  if (state?.success) return <Success text={state.success} />;
  return (
    <form action={action} className={card} noValidate>
      <Field id={`${p}-full_name`} label="Full name" required error={state?.errors?.full_name}>
        <Input {...f("full_name")} autoComplete="name" required />
      </Field>
      <Field id={`${p}-phone`} label="Phone / WhatsApp" error={state?.errors?.phone}>
        <Input {...f("phone")} type="tel" autoComplete="tel" />
      </Field>
      <Field id={`${p}-email`} label="Email" required error={state?.errors?.email}>
        <Input {...f("email")} type="email" autoComplete="email" required />
      </Field>
      <Field id={`${p}-password`} label="Password" required hint="At least 8 characters." error={state?.errors?.password}>
        <Input {...f("password")} type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <FormMessage message={state?.message} />
      <button type="submit" disabled={pending} className={buttonClass("primary", "md", "w-full")}>
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="text-[13px] leading-6 text-stone">
        By creating an account you agree to our{" "}
        <Link href="/terms" className="underline underline-offset-4">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          privacy policy
        </Link>
        . Already have one?{" "}
        <Link href="/login" className="text-gold-deep underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const p = useId();
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  const f = useField(p, state);
  if (state?.success) return <Success text={state.success} />;
  return (
    <form action={action} className={card} noValidate>
      <Field id={`${p}-email`} label="Email" required error={state?.errors?.email}>
        <Input {...f("email")} type="email" autoComplete="email" required />
      </Field>
      <FormMessage message={state?.message} />
      <button type="submit" disabled={pending} className={buttonClass("primary", "md", "w-full")}>
        {pending ? "Sending…" : "Send reset link"}
      </button>
      <Link href="/login" className="text-sm text-stone underline underline-offset-4 hover:text-navy">
        Back to sign in
      </Link>
    </form>
  );
}

export function NewPasswordForm({ title = "Save new password" }: { title?: string }) {
  const p = useId();
  const [state, action, pending] = useActionState(updatePassword, null);
  const f = useField(p, state);
  return (
    <form action={action} className={card} noValidate>
      {state?.success && <Success text={state.success} />}
      <Field id={`${p}-password`} label="New password" required hint="At least 8 characters." error={state?.errors?.password}>
        <Input {...f("password")} type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <Field id={`${p}-confirm`} label="Confirm new password" required error={state?.errors?.confirm}>
        <Input {...f("confirm")} type="password" autoComplete="new-password" required />
      </Field>
      <FormMessage message={state?.message} />
      <button type="submit" disabled={pending} className={buttonClass("primary", "md", "w-full sm:w-auto sm:self-start")}>
        {pending ? "Saving…" : title}
      </button>
    </form>
  );
}
