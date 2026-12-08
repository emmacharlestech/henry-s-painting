import type { Metadata } from "next";
import { LessonForm } from "@/components/forms/simple-forms";
import { Container, PageHeader } from "@/components/ui/primitives";
import { backendEnabled } from "@/lib/env";

export const metadata: Metadata = {
  title: "Art lessons",
  description: "Learn drawing, painting and sculpture with a working artist at Henry's Art studio in Awka. Register your interest online.",
  alternates: { canonical: "/lessons" },
};

export default function LessonsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Learning of Art"
        title="Art lessons at the studio"
        intro="Learn to draw, paint and sculpt with a working artist. Register your interest below and the studio will contact you with class dates, times and fees."
        crumbs={[{ label: "Lessons" }]}
      />
      <Container className="grid gap-12 py-12 sm:py-16 lg:grid-cols-[18rem_1fr] lg:gap-16">
        <aside className="flex flex-col gap-6 text-sm leading-6 text-stone">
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
          <h2 className="text-3xl text-navy">Register your interest</h2>
          <LessonForm online={backendEnabled} />
        </div>
      </Container>
    </>
  );
}
