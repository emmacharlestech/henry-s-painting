import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { CommissionForm } from "@/components/forms/commission-form";
import { Container, PageHeader } from "@/components/ui/primitives";
import { SectionPosts } from "@/components/site/section-posts";
import { getPageContent } from "@/lib/content";
import { backendEnabled } from "@/lib/env";

export const metadata: Metadata = {
  title: "Commission an artwork",
  description: "Commission a painting, pencil portrait or sculpture from Henry's Art in Awka. Share your idea and reference photos and receive a quote.",
  alternates: { canonical: "/commission" },
};

export default async function CommissionPage() {
  const page = await getPageContent();
  const photo = page.photo("commission.aside");
  const intro = page.text("commission.intro").paragraphs.join(" ");
  const posts = page.posts("commission");
  return (
    <>
      <PageHeader
        eyebrow="Commissions"
        title="Commission a piece"
        intro={intro || undefined}
        crumbs={[{ label: "Commission" }]}
      />
      <Container className="grid gap-12 py-12 sm:py-16 lg:grid-cols-[1fr_18rem] lg:gap-16">
        <Suspense fallback={<div className="h-96 animate-pulse bg-line/50" />}>
          <CommissionForm online={backendEnabled} />
        </Suspense>
        <aside className="flex flex-col gap-6 text-sm leading-6 text-stone">
          {photo && (
            <div className="relative aspect-[4/5] overflow-hidden rounded-card ring-1 ring-line max-lg:mx-auto max-lg:w-full max-lg:max-w-sm">
              <Image src={photo.src} alt={photo.alt} fill quality={85} sizes="(min-width: 1024px) 288px, 384px" className="object-cover" />
            </div>
          )}
          <div className="flex flex-col gap-2 border-t border-navy pt-5">
            <h2 className="font-serif text-lg text-navy">What happens next</h2>
            <ol className="flex list-decimal flex-col gap-2 pl-5">
              <li>Henry reviews your idea and photos.</li>
              <li>You receive a quote with size, medium, price and timing.</li>
              <li>Once you accept, work begins.</li>
              <li>Your finished piece is delivered anywhere in Nigeria.</li>
            </ol>
          </div>
          {posts.length > 0 && <SectionPosts posts={posts} layout="stack" headingLevel="h2" />}
          <div className="flex flex-col gap-2 border-t border-navy pt-5">
            <h2 className="font-serif text-lg text-navy">Tips for portraits</h2>
            <p>Send clear, well-lit photos where the face fills most of the picture. Several angles help.</p>
          </div>
        </aside>
      </Container>
    </>
  );
}
