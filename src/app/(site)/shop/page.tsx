import type { Metadata } from "next";
import { Suspense } from "react";
import { ArtworkGrid } from "@/components/artwork/artwork-card";
import { ShopFilters } from "@/components/artwork/shop-filters";
import { Container, EmptyState, PageHeader, SampleNotice } from "@/components/ui/primitives";
import { getCategories, searchArtworks } from "@/lib/catalog";
import type { SortOption } from "@/lib/types";

export const metadata: Metadata = {
  title: "Shop original artwork",
  description: "Browse original paintings, pencil drawings and sculpture by Henry's Art, Awka. Delivery across Nigeria.",
  alternates: { canonical: "/shop" },
};

const sorts: SortOption[] = ["newest", "price-asc", "price-desc"];
const num = (v: string | string[] | undefined) => {
  const n = typeof v === "string" ? Number.parseInt(v, 10) : Number.NaN;
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

async function Results({ searchParams }: { searchParams: PageProps<"/shop">["searchParams"] }) {
  const sp = await searchParams;
  const sort = str(sp.sort) as SortOption | undefined;
  const [categories, results] = await Promise.all([
    getCategories(),
    searchArtworks({
      q: str(sp.q),
      category: str(sp.category),
      minNaira: num(sp.min),
      maxNaira: num(sp.max),
      availableOnly: sp.available === "1",
      sort: sort && sorts.includes(sort) ? sort : "newest",
    }),
  ]);

  return (
    <>
      <ShopFilters categories={categories} resultCount={results.length} />
      {results.length > 0 ? (
        <ArtworkGrid artworks={results} priorityCount={4} heading="Artworks" />
      ) : (
        <EmptyState
          title="No artworks match"
          body="Try a different search or clear the filters. Henry can also create a piece to your brief."
          action={{ label: "Commission a piece", href: "/commission" }}
        />
      )}
    </>
  );
}

export default function ShopPage(props: PageProps<"/shop">) {
  return (
    <>
      <PageHeader
        eyebrow="The collection"
        title="Shop artwork"
        intro="Original paintings, pencil drawings and sculpture from the studio. Each original is one of a kind; once sold, it is gone."
        crumbs={[{ label: "Shop" }]}
      />
      <Container className="flex flex-col gap-10 py-12 sm:py-16">
        <SampleNotice />
        <Suspense fallback={<ShopSkeleton />}>
          <Results searchParams={props.searchParams} />
        </Suspense>
      </Container>
    </>
  );
}

function ShopSkeleton() {
  return (
    <div aria-label="Loading artworks" className="flex flex-col gap-10">
      <div className="h-11 animate-pulse bg-line/60" />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className="flex flex-col gap-4">
            <div className="aspect-[4/5] animate-pulse rounded-card bg-line/60" />
            <div className="h-4 w-2/3 animate-pulse bg-line/60" />
            <div className="h-4 w-1/3 animate-pulse bg-line/60" />
          </li>
        ))}
      </ul>
    </div>
  );
}
