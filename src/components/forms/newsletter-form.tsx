"use client";

import { useId, useState, useTransition } from "react";
import { subscribeNewsletter } from "@/app/actions/forms";
import { cn } from "@/lib/format";
import { Honeypot } from "./whatsapp-submit";

export function NewsletterForm({ tone = "light" }: { tone?: "light" | "dark" }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const dark = tone === "dark";

  if (status?.ok) {
    return (
      <p role="status" className={cn("text-sm", dark ? "text-ivory/85" : "text-success")}>
        {status.text}
      </p>
    );
  }

  return (
    <form
      noValidate
      className="relative flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await subscribeNewsletter({ email, website });
          setStatus(res.ok ? { ok: true, text: "Thank you. You're on the list." } : { ok: false, text: res.errors?.email ?? res.message ?? "Please try again." });
        });
      }}
    >
      <Honeypot value={website} onChange={setWebsite} />
      <label htmlFor={id} className="sr-only">
        Email address
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type="email"
          autoComplete="email"
          required
          placeholder="Your email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={status ? !status.ok : undefined}
          aria-describedby={status && !status.ok ? `${id}-msg` : undefined}
          className={cn(
            "h-11 min-w-0 flex-1 rounded-frame border px-3.5 text-[15px] focus:outline-none",
            dark ? "border-ivory/25 bg-navy-soft text-ivory placeholder:text-ivory/50 focus:border-gold" : "border-line bg-paper text-charcoal placeholder:text-stone/70 focus:border-navy",
          )}
        />
        <button
          type="submit"
          disabled={pending}
          className={cn("h-11 shrink-0 rounded-frame px-5 text-sm font-medium transition-colors disabled:opacity-50", dark ? "bg-gold text-navy hover:bg-ivory" : "bg-navy text-ivory hover:bg-navy-soft")}
        >
          {pending ? "Joining…" : "Subscribe"}
        </button>
      </div>
      {status && !status.ok && (
        <p id={`${id}-msg`} role="alert" className={cn("text-[13px]", dark ? "text-gold" : "text-danger")}>
          {status.text}
        </p>
      )}
    </form>
  );
}
