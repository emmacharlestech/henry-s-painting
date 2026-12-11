import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AdminHeader, FilterLinks, Loading, Pill, Table, Td, dateTime } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin";
import { publicStorageUrl } from "@/lib/env";
import { formatNaira } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Artworks" };

async function List({ searchParams }: { searchParams: PageProps<"/admin/artworks">["searchParams"] }) {
  await requireAdmin("/admin/artworks");
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const db = await createClient();
  let query = db
    .from("artworks")
    .select("id, slug, title, kind, price_kobo, stock, availability, is_published, is_featured, updated_at, category:categories(name), images:artwork_images(storage_path, sort_order)")
    .order("updated_at", { ascending: false });
  if (status === "published") query = query.eq("is_published", true);
  if (status === "draft") query = query.eq("is_published", false);
  if (status === "sold") query = query.eq("availability", "sold");
  if (q) query = query.ilike("title", `%${q.replace(/[%_]/g, "")}%`);
  const { data } = await query;

  return (
    <>
      {sp.deleted && <p role="status" className="text-sm text-success">Artwork deleted.</p>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <FilterLinks
          base="/admin/artworks"
          current={status}
          options={[
            { value: "", label: "All" },
            { value: "published", label: "Published" },
            { value: "draft", label: "Drafts" },
            { value: "sold", label: "Sold" },
          ]}
        />
        <form className="flex gap-2" role="search">
          {status && <input type="hidden" name="status" value={status} />}
          <label htmlFor="art-q" className="sr-only">
            Search artworks
          </label>
          <input id="art-q" name="q" defaultValue={q} placeholder="Search by title" className="h-9 w-52 rounded-frame border border-line bg-paper px-3 text-sm" />
          <button type="submit" className={buttonClass("outline", "sm")}>
            Search
          </button>
        </form>
      </div>
      <Table head={["", "Artwork", "Price", "Availability", "Status", "Updated"]} empty={data?.length ? undefined : q || status ? "No artworks match." : "No artworks yet. Add the first one."}>
        {(data ?? []).map((a) => {
          const img = [...(a.images ?? [])].sort((x, y) => x.sort_order - y.sort_order)[0];
          const cat = (Array.isArray(a.category) ? a.category[0] : a.category) as { name: string } | null;
          return (
            <tr key={a.id}>
              <Td className="w-16">
                <div className="relative h-14 w-12 overflow-hidden rounded-md bg-ivory ring-1 ring-line">
                  {img && <Image src={publicStorageUrl(img.storage_path)} alt="" fill sizes="48px" className="object-cover" />}
                </div>
              </Td>
              <Td>
                <Link href={`/admin/artworks/${a.id}`} className="font-medium text-navy hover:underline">
                  {a.title}
                </Link>
                <span className="block text-[12px] text-stone">
                  {cat?.name ?? "No collection"} · {a.kind === "original" ? "Original" : `Print (${a.stock} left)`}
                  {a.is_featured && " · Featured"}
                </span>
              </Td>
              <Td className="tabular-nums">{formatNaira(Number(a.price_kobo))}</Td>
              <Td>
                <Pill tone={a.availability === "available" ? "good" : a.availability === "reserved" ? "warn" : "neutral"}>{a.availability}</Pill>
              </Td>
              <Td>{a.is_published ? <Pill tone="info">Published</Pill> : <Pill>Draft</Pill>}</Td>
              <Td className="text-stone">{dateTime(a.updated_at)}</Td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}

export default function ArtworksPage(props: PageProps<"/admin/artworks">) {
  return (
    <>
      <AdminHeader
        title="Artworks"
        description="Add, edit, publish and remove pieces in the online shop."
        actions={
          <Link href="/admin/artworks/new" className={buttonClass("primary", "sm")}>
            Add artwork
          </Link>
        }
      />
      <Suspense fallback={<Loading />}>
        <List searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
