import { Suspense } from "react";
import { ArtworkForm } from "@/components/admin/artwork-form";
import { AdminHeader, Loading, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Add artwork" };

async function Form() {
  await requireAdmin("/admin/artworks/new");
  const db = await createClient();
  const { data: categories } = await db.from("categories").select("id, name").order("sort_order");
  return (
    <Panel>
      <ArtworkForm
        hasImages={false}
        categories={categories ?? []}
        values={{ title: "", slug: "", category_id: null, kind: "original", medium: "", dimensions: "", year: "", price: "", stock: "1", availability: "available", description: "", story: "", is_featured: false, is_published: false }}
      />
    </Panel>
  );
}

export default function NewArtworkPage() {
  return (
    <>
      <AdminHeader title="Add artwork" description="Enter the details first. You'll add photos on the next screen, then publish." back={{ href: "/admin/artworks", label: "Artworks" }} />
      <Suspense fallback={<Loading />}>
        <Form />
      </Suspense>
    </>
  );
}
