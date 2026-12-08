import type { Metadata } from "next";
import Link from "next/link";
import { ArtworkFrame } from "@/components/artwork/artwork-card";
import { buttonClass } from "@/components/ui/button";
import { Container, PageHeader } from "@/components/ui/primitives";
import { getFeaturedArtworks } from "@/lib/catalog";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Henry",
  description: "Henry's Art is a studio and gallery on Ziks Avenue, Awka, making paintings, pencil portraits and sculpture by hand.",
  alternates: { canonical: "/about" },
};

/* Henry's biography and portrait go here once he supplies them (see docs/DESIGN-SPEC.md, "Content we still need"). */
export default async function AboutPage() {
  const works = (await getFeaturedArtworks(3)).slice(0, 3);
  return (
    <>
      <PageHeader eyebrow="About" title="About Henry" crumbs={[{ label: "About" }]} />
      <Container className="grid gap-12 py-12 sm:py-16 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
        <div className="flex max-w-[62ch] flex-col gap-6 text-lg leading-8 text-charcoal">
          <p className="font-serif text-2xl leading-10 text-navy italic">&ldquo;{site.tagline}.&rdquo;</p>
          <p>
            Henry&apos;s Art is the studio and gallery of the artist Henry, at Shop No. 20, De Patricks Plaza on Ziks
            Avenue in Awka, Anambra State.
          </p>
          <p>
            The studio works across painting, pencil drawing and sculpture, from realist portraits to sculpted masks
            and relief work. It also offers printing and teaches art to children, teens and adults.
          </p>
          <p>
            Most pieces begin as a conversation. Whether you are buying from the collection or commissioning something
            new, Henry starts with the story behind it.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/shop" className={buttonClass("primary")}>
              See the collection
            </Link>
            <Link href="/contact" className={buttonClass("outline")}>
              Visit the studio
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-5 self-start">
          {works.map((a, i) => (
            <Link key={a.slug} href={`/artwork/${a.slug}`} className={`group ${i === 0 ? "col-span-2 mx-auto w-2/3" : ""}`} aria-label={a.title}>
              <ArtworkFrame artwork={a} sizes="(min-width: 1024px) 220px, 45vw" />
            </Link>
          ))}
        </div>
      </Container>
    </>
  );
}
