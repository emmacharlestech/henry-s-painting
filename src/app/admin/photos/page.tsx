import { Suspense } from "react";
import { PhotoSlotCard } from "@/components/admin/content-editors";
import { AdminHeader, Loading } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { publicStorageUrl } from "@/lib/env";
import { CONTENT_KEYS, PHOTO_SLOTS, type PhotoOverride, type PhotoSlot } from "@/lib/site-sections";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Site photos" };

async function Photos() {
  await requireAdmin("/admin/photos");
  const db = await createClient();
  const { data } = await db.from("site_content").select("value").eq("key", CONTENT_KEYS.photos).maybeSingle();
  const saved = (data?.value ?? {}) as Record<string, PhotoOverride>;
  return (
    <ul className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
      {Object.entries(PHOTO_SLOTS).map(([slot, d]: [string, PhotoSlot]) => {
        const o = saved[slot];
        return (
          <PhotoSlotCard
            key={slot}
            p={{ slot, label: d.label, page: d.page, aspect: d.aspect, src: o?.path ? publicStorageUrl(o.path) : d.src, alt: o?.alt || d.alt, custom: Boolean(o?.path), hidden: Boolean(o?.hidden) }}
          />
        );
      })}
    </ul>
  );
}

export default function AdminPhotosPage() {
  return (
    <>
      <AdminHeader
        title="Site photos"
        description="The photos on the homepage, About, Services, Lessons and Commission pages. Replace one with your own, edit its description, or remove it from the site. Artwork photos are changed on each artwork's page."
      />
      <Suspense fallback={<Loading />}>
        <Photos />
      </Suspense>
    </>
  );
}
