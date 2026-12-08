"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { whatsappLink } from "@/lib/site";

/**
 * Phase 3 delivery for form submissions: a prefilled WhatsApp message to the studio.
 * Phase 4 replaces this with a server action that saves to Supabase and emails the studio,
 * keeping WhatsApp as an optional follow-up.
 */
export function sendViaWhatsApp(lines: (string | false | null | undefined)[]) {
  const text = lines.filter(Boolean).join("\n");
  const url = whatsappLink(text);
  window.open(url, "_blank", "noopener,noreferrer");
  return url;
}

export function SentPanel({ title, body, url, note }: { title: string; body: string; url: string; note?: string }) {
  return (
    <div role="status" className="flex flex-col items-start gap-5 border border-line bg-paper p-8 sm:p-10">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-success/10 text-success">
        <CheckIcon />
      </span>
      <h2 className="text-3xl text-navy">{title}</h2>
      <p className="max-w-[56ch] leading-7 text-stone">{body}</p>
      {note && <p className="max-w-[56ch] border-l-2 border-gold-deep pl-4 text-sm leading-6 text-charcoal">{note}</p>}
      <div className="flex flex-wrap gap-3">
        <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>
          <WhatsAppIcon size={18} /> Open WhatsApp again
        </a>
        <Link href="/" className={buttonClass("outline")}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
