"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { whatsappLink } from "@/lib/site";

/**
 * Preview-mode delivery for forms: a prefilled WhatsApp message to the studio.
 * Used only while Supabase is not configured.
 */
export function sendViaWhatsApp(lines: (string | false | null | undefined)[]) {
  const text = lines.filter(Boolean).join("\n");
  const url = whatsappLink(text);
  window.open(url, "_blank", "noopener,noreferrer");
  return url;
}

export function SentPanel({
  title,
  body,
  url,
  note,
  reference,
}: {
  title: string;
  body: string;
  /** WhatsApp link: in preview mode to reopen the message, online as an optional follow-up. */
  url?: string;
  note?: string;
  reference?: string;
}) {
  return (
    <div role="status" className="flex flex-col items-start gap-5 border border-line bg-paper p-8 sm:p-10">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-success/10 text-success">
        <CheckIcon />
      </span>
      <h2 className="text-3xl text-navy">{title}</h2>
      {reference && (
        <p className="text-sm text-stone">
          Your reference: <strong className="font-medium text-charcoal tabular-nums">{reference}</strong>
        </p>
      )}
      <p className="max-w-[56ch] leading-7 text-stone">{body}</p>
      {note && <p className="max-w-[56ch] border-l-2 border-gold-deep pl-4 text-sm leading-6 text-charcoal">{note}</p>}
      <div className="flex flex-wrap gap-3">
        {url && (
          <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClass(reference ? "outline" : "primary")}>
            <WhatsAppIcon size={18} /> {reference ? "Also message on WhatsApp" : "Open WhatsApp again"}
          </a>
        )}
        <Link href="/" className={buttonClass(reference ? "primary" : "outline")}>
          Back to home
        </Link>
      </div>
    </div>
  );
}

/** Invisible field that people never fill in but simple bots do. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Website
        <input tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}

export function FormMessage({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="border-l-2 border-danger bg-danger/5 px-4 py-3 text-sm text-danger">
      {message}
    </p>
  );
}
