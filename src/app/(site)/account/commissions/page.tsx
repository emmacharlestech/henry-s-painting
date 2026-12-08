import type { Metadata } from "next";
import { AccountPage } from "@/components/account/account-page";
import { StatusBadge, formatDate } from "@/components/account/status";
import { EmptyState } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your commissions", robots: { index: false } };

const TYPE_LABEL: Record<string, string> = { painting: "Painting", "pencil-drawing": "Pencil drawing", sculpture: "Sculpture", other: "Other" };

async function Commissions() {
  const user = await requireUser("/account/commissions");
  const supabase = await createClient();
  const { data } = await supabase
    .from("commissions")
    .select("reference, artwork_type, idea, status, quote_kobo, quote_note, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (!data?.length) {
    return <EmptyState title="No commission requests yet" body="Requests you send while signed in appear here, with Henry's quote when it's ready." action={{ label: "Start a commission", href: "/commission" }} />;
  }
  return (
    <ul className="flex flex-col gap-4">
      {data.map((c) => (
        <li key={c.reference} className="flex flex-col gap-3 border border-line bg-paper p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-serif text-xl text-navy">
              {TYPE_LABEL[c.artwork_type] ?? c.artwork_type} <span className="text-sm font-sans text-stone tabular-nums">· {c.reference}</span>
            </p>
            <StatusBadge status={c.status} />
          </div>
          <p className="line-clamp-2 text-sm leading-6 text-stone">{c.idea}</p>
          {c.quote_kobo != null && (
            <p className="text-sm">
              Quote: <strong className="font-medium tabular-nums">{formatNaira(Number(c.quote_kobo))}</strong>
              {c.quote_note && <span className="text-stone"> · {c.quote_note}</span>}
            </p>
          )}
          <p className="text-[13px] text-stone">Sent {formatDate(c.created_at)}</p>
        </li>
      ))}
    </ul>
  );
}

export default function CommissionsPage() {
  return (
    <AccountPage>
      <Commissions />
    </AccountPage>
  );
}
