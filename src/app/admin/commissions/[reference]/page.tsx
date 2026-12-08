import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StatusBadge } from "@/components/account/status";
import { CommissionForm } from "@/components/admin/commission-form";
import { AdminHeader, Loading, Panel, dateTime } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { COMMISSION_BUCKET } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Commission" };
const TYPE: Record<string, string> = { painting: "Painting", "pencil-drawing": "Pencil drawing", sculpture: "Sculpture", other: "Something else" };

async function Detail({ params }: { params: PageProps<"/admin/commissions/[reference]">["params"] }) {
  const { reference } = await params;
  await requireAdmin(`/admin/commissions/${reference}`);
  const db = await createClient();
  const { data: c } = await db.from("commissions").select("*, commission_images(storage_path)").eq("reference", reference.toUpperCase()).maybeSingle();
  if (!c) notFound();
  // Private photos: short-lived signed links, allowed for admins by the storage policy.
  const paths = (c.commission_images ?? []).map((i: { storage_path: string }) => i.storage_path);
  const { data: signed } = paths.length ? await db.storage.from(COMMISSION_BUCKET).createSignedUrls(paths, 600) : { data: [] };
  const phoneDigits = c.phone.replace(/\D/g, "").replace(/^0/, "234");

  return (
    <>
      <AdminHeader title={`${TYPE[c.artwork_type] ?? c.artwork_type} · ${c.reference}`} description={`Received ${dateTime(c.created_at)}`} back={{ href: "/admin/commissions", label: "Commissions" }} actions={<StatusBadge status={c.status} />} />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-6">
          <Panel title="The idea">
            <p className="leading-7 whitespace-pre-line">{c.idea}</p>
            <dl className="grid grid-cols-[8rem_1fr] gap-y-2 border-t border-line pt-4 text-sm">
              <dt className="text-stone">Size</dt>
              <dd>{c.dimensions ?? "Not given"}</dd>
              <dt className="text-stone">Needed by</dt>
              <dd>{c.deadline ?? "Flexible"}</dd>
              <dt className="text-stone">Budget</dt>
              <dd>{c.budget_range}</dd>
            </dl>
          </Panel>
          <Panel title={`Reference photos (${paths.length})`}>
            {signed?.length ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {signed.map((s, i) =>
                  s.signedUrl ? (
                    <li key={s.path ?? i}>
                      <a href={s.signedUrl} target="_blank" rel="noopener noreferrer" className="block">
                        {/* eslint-disable-next-line @next/next/no-img-element -- short-lived private URL; not for the image optimiser */}
                        <img src={s.signedUrl} alt={`Reference photo ${i + 1}`} className="aspect-square w-full object-cover ring-1 ring-line" />
                      </a>
                    </li>
                  ) : null,
                )}
              </ul>
            ) : (
              <p className="text-sm text-stone">No photos were uploaded. The customer may send them on WhatsApp.</p>
            )}
            {paths.length > 0 && <p className="text-[12px] text-stone">Links expire after 10 minutes. Refresh the page to view again.</p>}
          </Panel>
        </div>
        <div className="flex flex-col gap-6">
          <Panel title="Customer">
            <p className="text-sm">
              <strong className="font-medium">{c.full_name}</strong>
              <br />
              {c.phone} ·{" "}
              <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noopener noreferrer" className="text-gold-deep underline underline-offset-4">
                WhatsApp
              </a>
              {c.email && (
                <>
                  <br />
                  <a href={`mailto:${c.email}`} className="text-gold-deep underline underline-offset-4">
                    {c.email}
                  </a>
                </>
              )}
              {c.location && (
                <>
                  <br />
                  <span className="text-stone">{c.location}</span>
                </>
              )}
            </p>
            {!c.user_id && <p className="text-[12px] text-stone">Sent without an account: updates go by email{c.email ? "" : " (none given, so contact them by phone)"}.</p>}
          </Panel>
          <Panel title="Quote and progress">
            <CommissionForm c={{ reference: c.reference, status: c.status, quote: c.quote_kobo != null ? String(Number(c.quote_kobo) / 100) : "", quote_note: c.quote_note ?? "", admin_note: c.admin_note ?? "" }} />
          </Panel>
        </div>
      </div>
    </>
  );
}

export default function AdminCommissionPage(props: PageProps<"/admin/commissions/[reference]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail params={props.params} />
    </Suspense>
  );
}
