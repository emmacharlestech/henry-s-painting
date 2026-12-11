import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArtworkFrame } from "@/components/artwork/artwork-card";
import { buttonClass } from "@/components/ui/button";
import { Container, PageHeader } from "@/components/ui/primitives";
import { getFeaturedArtworks } from "@/lib/catalog";
import { SectionPosts } from "@/components/site/section-posts";
import { getPageContent, getSiteContent } from "@/lib/content";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Henry",
  description: "Henry's Art is a studio and gallery on Ziks Avenue, Awka, making paintings, pencil portraits and sculpture by hand.",
  alternates: { canonical: "/about" },
};

/* Henry's story is edited in Admin → Content. */
export default async function AboutPage() {
  const [featured, content, page] = await Promise.all([getFeaturedArtworks(3), getSiteContent(), getPageContent()]);
  const photo = page.photo("about.gallery");
  const posts = page.posts("about");
  const works = featured.slice(0, 3);
  return (
    <>
      <PageHeader eyebrow="About" title="About Henry" crumbs={[{ label: "About" }]} />
      <Container className="grid gap-12 py-12 sm:py-16 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
        <div className="flex max-w-[62ch] flex-col gap-6 text-lg leading-8 text-charcoal">
          <p className="font-serif text-2xl leading-10 text-navy italic">&ldquo;{site.tagline}.&rdquo;</p>
          {content.about.map((para) => (
            <p key={para.slice(0, 40)}>{para}</p>
          ))}
          {posts.length > 0 && <SectionPosts posts={posts} layout="stack" headingLevel="h2" className="pt-4" />}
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
          {photo && (
            <div className="relative col-span-2 aspect-[4/3] overflow-hidden rounded-card shadow-[0_24px_50px_-28px_rgba(17,29,45,0.55)] ring-1 ring-line">
              <Image src={photo.src} alt={photo.alt} fill quality={85} sizes="(min-width: 1024px) 420px, 90vw" className="object-cover" />
            </div>
          )}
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
