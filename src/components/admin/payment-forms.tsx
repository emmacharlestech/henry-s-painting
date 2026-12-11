"use client";

import { useActionState, useState } from "react";
import { savePaystackKey } from "@/app/actions/admin/payments";
import { Input } from "@/components/ui/fields";
import { StateMessage, SubmitButton } from "./forms";

export function PaystackKeyForm({ connected }: { connected: boolean }) {
  const [state, action] = useActionState(savePaystackKey, null);
  const [show, setShow] = useState(false);
  const error = state?.errors?.secret_key;
  return (
    <form action={action} className="flex max-w-xl flex-col gap-3">
      <label htmlFor="secret_key" className="text-sm font-medium">
        {connected ? "Replace with a new Secret Key" : "Paystack Secret Key"}
      </label>
      <div className="flex gap-2">
        <Input
          id="secret_key"
          name="secret_key"
          type={show ? "text" : "password"}
          autoComplete="off"
          spellCheck={false}
          placeholder="sk_live_…"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "secret_key-error" : "secret_key-hint"}
          className="font-mono"
        />
        <button type="button" onClick={() => setShow((s) => !s)} className="shrink-0 px-2 text-sm text-stone underline underline-offset-4">
          {show ? "Hide" : "Show"}
        </button>
      </div>
      {error ? (
        <p id="secret_key-error" role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      ) : (
        <p id="secret_key-hint" className="text-[13px] text-stone">
          We check it with Paystack before saving. It is stored encrypted and is never shown again, not even to you.
        </p>
      )}
      <div className="flex items-center gap-4">
        <SubmitButton size="sm" pendingText="Checking with Paystack…">
          {connected ? "Save new key" : "Connect Paystack"}
        </SubmitButton>
        {!error && <StateMessage state={state} />}
      </div>
    </form>
  );
}
