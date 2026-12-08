import { Suspense } from "react";
import { CategoryEditor } from "@/components/admin/category-editor";
import { AdminHeader, Loading } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Collections" };

async function Categories() {
  await requireAdmin("/admin/categories");
  const db = await createClient();
  const [{ data: cats }, { data: arts }] = await Promise.all([
    db.from("categories").select("id, name, slug, description, sort_order, is_published").order("sort_order"),
    db.from("artworks").select("category_id"),
  ]);
  const counts = new Map<string, number>();
  for (const a of arts ?? []) if (a.category_id) counts.set(a.category_id, (counts.get(a.category_id) ?? 0) + 1);
  return (
    <div className="flex flex-col gap-4">
      {(cats ?? []).map((c) => (
        <CategoryEditor key={c.id} c={{ ...c, description: c.description ?? "", count: counts.get(c.id) ?? 0 }} />
      ))}
      <h2 className="mt-4 font-serif text-xl text-navy">Add a collection</h2>
      <CategoryEditor c={{ name: "", slug: "", description: "", sort_order: (cats?.length ?? 0) + 1, is_published: true }} />
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <>
      <AdminHeader title="Collections" description="The groups artworks are listed under in the shop. Lower order numbers appear first." />
      <Suspense fallback={<Loading />}>
        <Categories />
      </Suspense>
    </>
  );
}
