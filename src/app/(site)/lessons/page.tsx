import type { Metadata } from "next";
import Image from "next/image";
import { LessonForm } from "@/components/forms/simple-forms";
import { Container, PageHeader } from "@/components/ui/primitives";
import { SectionPosts } from "@/components/site/section-posts";
import { getOpenLessons, getPageContent } from "@/lib/content";
import { backendEnabled } from "@/lib/env";
import { formatNaira } from "@/lib/format";

export const metadata: Metadata = {
  title: "Art lessons",
  description: "Learn drawing, painting and sculpture with a working artist at Henry's Art studio in Awka. Register your interest online.",
  alternates: { canonical: "/lessons" },
};

export default async function LessonsPage() {
  const [programmes, page] = await Promise.all([getOpenLessons(), getPageContent()]);
  const aside = page.photo("lessons.aside");
  const pair = [page.photo("lessons.first"), page.photo("lessons.second")].filter((p) => p !== null);
  const intro = page.text("lessons.intro").paragraphs.join(" ");
  const posts = page.posts("lessons");
  return (
    <>
      <PageHeader
        eyebrow="Learning of Art"
        title="Art lessons at the studio"
        intro={intro || undefined}
        crumbs={[{ label: "Lessons" }]}
      />
      <Container className="grid gap-12 py-12 sm:py-16 lg:grid-cols-[18rem_1fr] lg:gap-16">
        <aside className="flex flex-col gap-6 text-sm leading-6 text-stone">
          {aside && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-card ring-1 ring-line max-lg:mx-auto max-lg:w-full max-lg:max-w-sm">
              <Image src={aside.src} alt={aside.alt} fill quality={85} sizes="(min-width: 1024px) 288px, 384px" className="object-cover" />
            </div>
          )}
          <div className="flex flex-col gap-2 border-t border-navy pt-5">
            <h2 className="font-serif text-lg text-navy">What you can learn</h2>
            <ul className="flex flex-col gap-1.5">
              <li>Drawing and pencil portraiture</li>
              <li>Painting</li>
              <li>Sculpture</li>
            </ul>
          </div>
          <div className="flex flex-col gap-2 border-t border-navy pt-5">
            <h2 className="font-serif text-lg text-navy">Who it&apos;s for</h2>
            <p>Children, teens and adults. Students under 18 register with a parent or guardian.</p>
          </div>
          <div className="flex flex-col gap-2 border-t border-navy pt-5">
            <h2 className="font-serif text-lg text-navy">Where</h2>
            <p>At the studio: Shop No. 20, De Patricks Plaza, Ziks Avenue, Awka.</p>
          </div>
        </aside>
        <div className="flex flex-col gap-6">
          {pair.length > 0 && (
            <>
              <div className={pair.length === 2 ? "grid grid-cols-2 gap-4 sm:gap-6" : "mx-auto w-full max-w-md"}>
                {pair.map((p, i) => (
                  <div key={i} className={`relative aspect-[4/5] overflow-hidden rounded-card ring-1 ring-line ${i === 1 ? "sm:translate-y-8" : ""}`}>
                    <Image src={p.src} alt={p.alt} fill preload={i === 0} quality={85} sizes={pair.length === 2 ? "(min-width: 1280px) 390px, (min-width: 1024px) 32vw, 46vw" : "448px"} className="object-cover" />
                  </div>
                ))}
              </div>
              {pair.length === 2 && <div className="h-2 sm:h-8" aria-hidden="true" />}
            </>
          )}
          {posts.length > 0 && <SectionPosts posts={posts} className="lg:grid-cols-2" headingLevel="h2" />}
          {programmes.length > 0 && (
            <section className="flex flex-col gap-4">
              <h2 className="text-3xl text-navy">Current programmes</h2>
              <ul className="grid gap-4 sm:grid-cols-2">
                {programmes.map((l) => (
                  <li key={l.slug} className="flex flex-col gap-2 border border-line bg-paper p-5">
                    <h3 className="font-serif text-xl text-navy">{l.name}</h3>
                    {l.audience && <p className="text-sm text-stone">{l.audience}</p>}
                    {l.description && <p className="text-sm leading-6">{l.description}</p>}
                    <p className="mt-auto pt-2 text-sm">
                      {l.schedule}
                      {l.schedule && l.feeKobo != null && " · "}
                      {l.feeKobo != null && <strong className="font-medium tabular-nums">{formatNaira(l.feeKobo)}</strong>}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <h2 className="text-3xl text-navy">Register your interest</h2>
          <LessonForm online={backendEnabled} />
        </div>
      </Container>
    </>
  );
}
