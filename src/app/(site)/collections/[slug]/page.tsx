import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArtworkGrid } from "@/components/artwork/artwork-card";
import { Container, EmptyState, PageHeader } from "@/components/ui/primitives";
import { getCategories, getCategory, searchArtworks } from "@/lib/catalog";

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.length ? categories.map((c) => ({ slug: c.slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata(props: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const category = await getCategory(slug);
  if (!category) return {};
  return {
    title: `${category.name} collection`,
    description: category.description,
    alternates: { canonical: `/collections/${category.slug}` },
  };
}

export default function CollectionPage(props: PageProps<"/collections/[slug]">) {
  return (
    <Suspense fallback={<div aria-label="Loading collection" className="mx-auto h-96 w-full max-w-7xl animate-pulse bg-line/40" />}>
      <Collection params={props.params} />
    </Suspense>
  );
}

async function Collection({ params }: { params: PageProps<"/collections/[slug]">["params"] }) {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) notFound();
  const works = await searchArtworks({ category: slug });

  return (
    <>
      <PageHeader
        eyebrow="Collection"
        title={category.name}
        intro={category.description}
        crumbs={[{ label: "Collections", href: "/collections" }, { label: category.name }]}
      />
      <Container className="py-12 sm:py-16">
        {works.length > 0 ? (
          <ArtworkGrid artworks={works} priorityCount={4} heading="Works in this collection" />
        ) : (
          <EmptyState
            title={`No ${category.name.toLowerCase()} listed yet`}
            body="New work is added regularly. Ask the studio what is available now, or commission a piece."
            action={{ label: "Contact the studio", href: "/contact" }}
          />
        )}
      </Container>
    </>
  );
}
