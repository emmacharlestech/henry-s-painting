import { Suspense } from "react";
import { SettingsForm, ZoneForm } from "@/components/admin/settings-forms";
import { AdminHeader, Loading, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Settings & delivery" };

async function Settings() {
  await requireAdmin("/admin/settings");
  const db = await createClient();
  const [{ data: s }, { data: zones }] = await Promise.all([db.from("site_settings").select("*").maybeSingle(), db.from("delivery_zones").select("*").order("sort_order")]);
  return (
    <>
      <Panel title="Studio details">
        <SettingsForm s={{ contact_email: s?.contact_email ?? "", opening_hours: s?.opening_hours ?? "", instagram_url: s?.instagram_url ?? "", pickup_enabled: s?.pickup_enabled ?? false, pickup_note: s?.pickup_note ?? "" }} />
      </Panel>
      <Panel title="Delivery zones">
        <p className="text-sm text-stone">
          Checkout charges the fee of the active zone that includes the customer&apos;s state. If no active zone covers a state, the customer pays for the artwork only and
          you arrange delivery with them.
        </p>
        <div className="flex flex-col gap-4">
          {(zones ?? []).map((z) => (
            <ZoneForm key={z.id} z={{ id: z.id, name: z.name, states: z.states, fee: String(Number(z.fee_kobo) / 100), estimated_days: z.estimated_days ?? "", is_active: z.is_active }} />
          ))}
          <h3 className="mt-2 font-serif text-lg text-navy">Add a zone</h3>
          <ZoneForm z={{ name: "", states: [], fee: "", estimated_days: "", is_active: false }} />
        </div>
      </Panel>
    </>
  );
}

export default function AdminSettingsPage() {
  return (
    <>
      <AdminHeader title="Settings & delivery" description="Contact details shown on the site, studio collection, and delivery fees by state." />
      <Suspense fallback={<Loading />}>
        <Settings />
      </Suspense>
    </>
  );
}
