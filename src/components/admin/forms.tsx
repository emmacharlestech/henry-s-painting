"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/format";

export type AdminState = { ok?: boolean; message?: string; errors?: Partial<Record<string, string>> } | null;

export function SubmitButton({ children, pendingText = "Saving…", variant = "primary", size = "md", className }: { children: React.ReactNode; pendingText?: string; variant?: "primary" | "outline"; size?: "md" | "sm"; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={buttonClass(variant, size, className)}>
      {pending ? pendingText : children}
    </button>
  );
}

export function StateMessage({ state }: { state: AdminState }) {
  if (!state?.message) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={cn("text-sm", state.ok ? "text-success" : "text-danger")}>
      {state.message}
    </p>
  );
}

/** Form bound to a server action that returns AdminState; shows the result inline. */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (prev: AdminState, form: FormData) => Promise<AdminState>;
  children: (state: AdminState) => React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className={className} noValidate>
      {children(state)}
    </form>
  );
}

/**
 * Destructive action with an inline confirmation step (no browser dialogs).
 * Renders a button; after the first click it asks "Are you sure?" with Confirm / Cancel.
 */
export function ConfirmAction({
  action,
  fields,
  label,
  question,
  confirmLabel = "Yes, continue",
}: {
  action: (prev: AdminState, form: FormData) => Promise<AdminState>;
  fields: Record<string, string>;
  label: string;
  question: string;
  confirmLabel?: string;
}) {
  const [asking, setAsking] = useState(false);
  const [state, formAction] = useActionState(action, null);
  return (
    <div className="flex flex-col gap-2">
      {!asking ? (
        <button type="button" onClick={() => setAsking(true)} className="self-start text-sm text-danger underline underline-offset-4">
          {label}
        </button>
      ) : (
        <form action={formAction} className="flex flex-col gap-3 border border-danger/30 bg-danger/5 p-4" role="alertdialog" aria-label={question}>
          {Object.entries(fields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <p className="text-sm text-charcoal">{question}</p>
          <div className="flex flex-wrap gap-2">
            <SubmitButton size="sm" pendingText="Working…" className="bg-danger hover:bg-danger/90">
              {confirmLabel}
            </SubmitButton>
            <button type="button" onClick={() => setAsking(false)} className={buttonClass("outline", "sm")}>
              Cancel
            </button>
          </div>
        </form>
      )}
      <StateMessage state={state} />
    </div>
  );
}
