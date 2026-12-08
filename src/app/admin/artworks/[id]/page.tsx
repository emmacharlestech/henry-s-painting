import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deleteArtwork, setArtworkPublished } from "@/app/actions/admin/artworks";
import { ArtworkForm } from "@/components/admin/artwork-form";
import { ConfirmAction } from "@/components/admin/forms";
import { ImageManager } from "@/components/admin/image-manager";
import { PublishToggle } from "@/components/admin/publish-toggle";
import { AdminHeader, Loading, Panel, Pill } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Edit artwork" };

async function Editor({ params, searchParams }: { params: PageProps<"/admin/artworks/[id]">["params"]; searchParams: PageProps<"/admin/artworks/[id]">["searchParams"] }) {
  const { id } = await params;
  await requireAdmin(`/admin/artworks/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const sp = await searchParams;
  const db = await createClient();
  const [{ data: a }, { data: categories }, { data: images }] = await Promise.all([
    db.from("artworks").select("*").eq("id", id).maybeSingle(),
    db.from("categories").select("id, name").order("sort_order"),
    db.from("artwork_images").select("id, storage_path, alt_text").eq("artwork_id", id).order("sort_order"),
  ]);
  if (!a) notFound();

  return (
    <>
      <AdminHeader
        title={a.title}
        back={{ href: "/admin/artworks", label: "Artworks" }}
        actions={
          <>
            {a.is_published ? <Pill tone="info">Published</Pill> : <Pill>Draft</Pill>}
            {a.is_published && (
              <Link href={`/artwork/${a.slug}`} target="_blank" className="text-sm text-gold-deep underline underline-offset-4">
                View on site
              </Link>
            )}
          </>
        }
      />
      {sp.created && <p role="status" className="text-sm text-success">Artwork created as a draft. Add photos below, then publish.</p>}

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Panel title="Details">
          <ArtworkForm
            hasImages={(images?.length ?? 0) > 0}
            categories={categories ?? []}
            values={{
              id: a.id,
              title: a.title,
              slug: a.slug,
              category_id: a.category_id,
              kind: a.kind,
              medium: a.medium ?? "",
              dimensions: a.dimensions ?? "",
              year: a.year ? String(a.year) : "",
              price: String(Number(a.price_kobo) / 100),
              stock: String(a.stock),
              availability: a.availability,
              description: a.description ?? "",
              story: a.story ?? "",
              is_featured: a.is_featured,
              is_published: a.is_published,
            }}
          />
        </Panel>
        <div className="flex flex-col gap-6">
          <Panel title="Photos">
            <ImageManager artworkId={a.id} title={a.title} images={images ?? []} />
          </Panel>
          <Panel title="Visibility">
            <PublishToggle id={a.id} published={a.is_published} action={setArtworkPublished} />
          </Panel>
          <Panel title="Delete">
            <p className="text-sm text-stone">Deleting removes the artwork and its photos permanently. Pieces that appear in an order can only be unpublished.</p>
            <ConfirmAction action={deleteArtwork} fields={{ id: a.id }} label="Delete this artwork" question={`Delete “${a.title}” and all its photos? This can't be undone.`} confirmLabel="Delete permanently" />
          </Panel>
        </div>
      </div>
    </>
  );
}

export default function EditArtworkPage(props: PageProps<"/admin/artworks/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Editor params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
