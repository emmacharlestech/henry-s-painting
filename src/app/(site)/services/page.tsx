import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/icons";
import { Container, PageHeader } from "@/components/ui/primitives";
import { SectionPosts } from "@/components/site/section-posts";
import { getServices } from "@/lib/catalog";
import { getPageContent } from "@/lib/content";
import { whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Services",
  description: "Painting, pencil drawing, sculpture, printing and art lessons from Henry's Art, Awka, Anambra State.",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  const [services, page] = await Promise.all([getServices(), getPageContent()]);
  const photo = page.photo("services.banner");
  const intro = page.text("services.intro").paragraphs.join(" ");
  const posts = page.posts("services");
  return (
    <>
      <PageHeader eyebrow="What we do" title="Services" intro={intro || undefined} crumbs={[{ label: "Services" }]} />
      <Container className="py-12 sm:py-16">
        {photo && (
          <div className="relative mb-12 aspect-[16/9] overflow-hidden rounded-card ring-1 ring-line sm:aspect-[12/5]">
            <Image src={photo.src} alt={photo.alt} fill preload quality={85} sizes="(min-width: 1280px) 1216px, 100vw" className="object-cover object-[55%_50%]" />
          </div>
        )}
        <ul className="flex flex-col">
          {services.map((s, i) => (
            <li key={s.slug} id={s.slug} className="grid scroll-mt-28 gap-6 border-t border-line py-10 first:border-navy lg:grid-cols-[4rem_1fr_1.2fr_auto] lg:gap-10">
              <span className="font-serif text-2xl text-gold-deep tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <div className="flex flex-col gap-3">
                <h2 className="text-3xl text-navy">{s.name}</h2>
                <p className="leading-7 text-stone">{s.summary}</p>
              </div>
              <ul className="flex flex-col gap-2 text-sm leading-6">
                {s.details.map((d) => (
                  <li key={d} className="flex gap-3">
                    <span aria-hidden="true" className="mt-2.5 h-px w-3 shrink-0 bg-gold-deep" />
                    {d}
                  </li>
                ))}
              </ul>
              <div className="flex lg:justify-end">
                <Link href={s.cta.href} className={buttonClass("outline", "md", "whitespace-nowrap")}>
                  {s.cta.label}
                </Link>
              </div>
            </li>
          ))}
        </ul>
        {posts.length > 0 && <SectionPosts posts={posts} className="border-t border-line py-10" />}
        <div className="flex flex-col items-start gap-4 border-t border-line pt-10 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-[50ch] text-stone">Not sure which service fits? Describe what you need and the studio will advise.</p>
          <a href={whatsappLink("Hello Henry's Art, I'd like some advice on a project.")} target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>
            <WhatsAppIcon size={18} /> Ask on WhatsApp
          </a>
        </div>
      </Container>
    </>
  );
}
