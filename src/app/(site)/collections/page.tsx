import type { Metadata } from "next";
import Link from "next/link";
import { ArtworkFrame } from "@/components/artwork/artwork-card";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Container, PageHeader } from "@/components/ui/primitives";
import { getAllArtworks, getCategories } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Collections",
  description: "Explore Henry's Art by collection: painting, pencil drawing, sculpture and prints.",
  alternates: { canonical: "/collections" },
};

export default async function CollectionsPage() {
  const [categories, artworks] = await Promise.all([getCategories(), getAllArtworks()]);

  return (
    <>
      <PageHeader eyebrow="Browse" title="Collections" intro="Explore the studio's work by discipline." crumbs={[{ label: "Collections" }]} />
      <Container className="py-12 sm:py-16">
        <ul className="grid gap-10 sm:grid-cols-2">
          {categories.map((c) => {
            const works = artworks.filter((a) => a.categorySlug === c.slug);
            const cover = works[0];
            return (
              <li key={c.slug}>
                <Link href={`/collections/${c.slug}`} className="group grid grid-cols-[7rem_1fr] items-center gap-6 border-t border-navy pt-6 sm:grid-cols-[9rem_1fr]">
                  {cover ? (
                    <ArtworkFrame artwork={cover} sizes="144px" />
                  ) : (
                    <div className="flex aspect-[4/5] items-center justify-center rounded-card bg-paper p-3 text-center text-[12px] text-stone ring-1 ring-line">
                      New work coming soon
                    </div>
                  )}
                  <div className="flex flex-col gap-2">
                    <span className="text-[12px] text-stone tabular-nums">
                      {works.length} {works.length === 1 ? "work" : "works"}
                    </span>
                    <h2 className="text-2xl text-navy sm:text-3xl">{c.name}</h2>
                    <p className="text-sm leading-6 text-stone">{c.description}</p>
                    <span className="inline-flex items-center gap-2 pt-1 text-sm text-gold-deep">
                      View collection <ArrowRightIcon size={16} className="transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </>
  );
}
