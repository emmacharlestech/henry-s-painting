import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArtworkFrame, ArtworkGrid } from "@/components/artwork/artwork-card";
import { buttonClass } from "@/components/ui/button";
import { ArrowRightIcon, TikTokIcon, WhatsAppIcon } from "@/components/ui/icons";
import { Container, EmptyState, Eyebrow, SectionHeading } from "@/components/ui/primitives";
import { getCategories, getCategoryCounts, getFeaturedArtworks, getServices } from "@/lib/catalog";
import { getPageContent, getSiteContent } from "@/lib/content";
import { SectionPosts } from "@/components/site/section-posts";
import { cn } from "@/lib/format";
import { NewsletterForm } from "@/components/forms/newsletter-form";
import { HeroBackdrop } from "@/components/home/hero-backdrop";
import { backendEnabled } from "@/lib/env";
import { site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [featured, categories, services, counts, content, page] = await Promise.all([getFeaturedArtworks(8), getCategories(), getServices(), getCategoryCounts(), getSiteContent(), getPageContent()]);
  const studioPhoto = page.photo("home.studio");
  const studio = page.text("home.studio");
  const commissionPhoto = page.photo("home.commission");
  const commission = page.text("home.commission");
  const lessonsPhoto = page.photo("home.lessons");
  const lessons = page.text("home.lessons");
  const posts = page.posts("home");
  const { testimonials } = content;
  const wall = featured.slice(0, 4);
  // Keep the featured grid in full rows of four once there are enough works.
  const featuredRows = featured.length > 4 ? featured.slice(0, featured.length - (featured.length % 4)) : featured;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ArtGallery",
    name: site.name,
    slogan: site.tagline,
    description: site.description,
    url: site.url,
    telephone: site.contact.phoneE164,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: site.address.city,
      addressRegion: site.address.state,
      addressCountry: "NG",
    },
    sameAs: [site.social.tiktok.url, content.instagramUrl].filter(Boolean),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* 1. Hero */}
      <section className="on-navy relative overflow-hidden bg-navy text-ivory">
        <HeroBackdrop />
        <Container className="relative grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
          <div className="flex flex-col gap-7">
            <Eyebrow light>Studio &amp; Gallery · Awka, Anambra</Eyebrow>
            <h1 className="text-[2.5rem] leading-[3rem] sm:text-[3.25rem] sm:leading-[3.75rem] lg:text-display text-ivory">
              Every great design begins with a&nbsp;<em className="text-gold">story</em>.
            </h1>
            <p className="max-w-[52ch] text-lg leading-8 text-ivory/75">
              {content.homeIntro}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/shop" className={buttonClass("gold")}>
                Explore the collection
              </Link>
              <Link href="/commission" className={buttonClass("outline-light")}>
                Commission a piece
              </Link>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-[13px] text-ivory/70">
              <li>Delivery across Nigeria</li>
              <li aria-hidden="true" className="hidden text-line sm:list-item">
                |
              </li>
              <li>Commissions from your photos</li>
              <li aria-hidden="true" className="hidden text-line sm:list-item">
                |
              </li>
              <li>Art lessons at the studio</li>
            </ul>
          </div>

          {wall.length > 0 ? (
            /* Gallery wall: up to four works hung in a staggered 2×2, echoing the studio's flyer */
            <div className="mx-auto grid w-full max-w-[30rem] grid-cols-2 gap-4 sm:gap-6">
              {wall.map((a, i) => (
                <Link key={a.slug} href={`/artwork/${a.slug}`} className={`group ${i % 2 === 1 ? "translate-y-8" : ""}`} aria-label={a.title}>
                  <ArtworkFrame artwork={a} priority sizes="(min-width: 1024px) 240px, 45vw" className="shadow-[0_24px_50px_-20px_rgba(0,0,0,0.7)] ring-1 ring-gold/30" />
                </Link>
              ))}
            </div>
          ) : (
            /* Before the first artworks are published: a framed list of what the studio makes */
            <div className="on-navy mx-auto w-full max-w-[30rem] bg-navy p-3 shadow-[0_24px_50px_-28px_rgba(17,29,45,0.6)]">
              <div className="flex flex-col gap-5 border border-gold/40 px-8 py-10 text-ivory">
                <p className="text-eyebrow text-gold uppercase">From the studio</p>
                <ul className="flex flex-col divide-y divide-ivory/10 font-serif text-2xl">
                  {services.map((s) => (
                    <li key={s.slug} className="py-3">
                      <Link href={s.cta.href} className="hover:text-gold">
                        {s.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </Container>
      </section>

      {/* 2. Featured works */}
      <section className="py-20 sm:py-24">
        <Container className="flex flex-col gap-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading eyebrow="The collection" title="Featured works" intro="A selection of pieces from the studio. Every original is one of a kind." />
            <Link href="/shop" className={buttonClass("text")}>
              View all works <ArrowRightIcon size={16} />
            </Link>
          </div>
          {featured.length > 0 ? (
            <ArtworkGrid artworks={featuredRows} />
          ) : (
            <EmptyState
              title="New work is being added"
              body="The online collection opens soon. In the meantime, Henry can create a piece for you, or tell you what is available at the studio."
              action={{ label: "Commission a piece", href: "/commission" }}
            />
          )}
          {featured.some((a) => a.sample) && (
            <p className="text-[13px] text-stone">
              Preview: these are Henry&apos;s pieces, but titles and prices are samples until the full catalogue is added.
            </p>
          )}
        </Container>
      </section>

      {/* 3. Categories */}
      <section className="bg-sand py-20 sm:py-24">
        <Container className="flex flex-col gap-12">
          <SectionHeading eyebrow="Browse" title="Collections" />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c) => {
              const n = counts[c.slug] ?? 0;
              return (
                <li key={c.slug}>
                  <Link href={`/collections/${c.slug}`} className="group flex h-full flex-col gap-3 border-t-4 border-gold bg-paper p-7 shadow-[0_12px_30px_-22px_rgba(17,29,45,0.5)] transition-colors hover:bg-navy [&:hover_*]:text-ivory">
                    <span className="text-[12px] tracking-wide text-stone tabular-nums">
                      {n} {n === 1 ? "work" : "works"}
                    </span>
                    <span className="font-serif text-2xl text-navy">{c.name}</span>
                    <span className="text-sm leading-6 text-stone">{c.description}</span>
                    <span className="mt-auto inline-flex items-center gap-2 pt-3 text-sm text-gold-deep">
                      Explore <ArrowRightIcon size={16} className="transition-transform group-hover:translate-x-1" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      {/* 4. Studio introduction */}
      <section className="py-20 sm:py-24">
        <Container className={cn("grid items-center gap-10", studioPhoto && "lg:grid-cols-2 lg:gap-20")}>
          {studioPhoto && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-card shadow-[0_24px_50px_-28px_rgba(17,29,45,0.55)] ring-1 ring-line lg:aspect-square">
              <Image src={studioPhoto.src} alt={studioPhoto.alt} fill quality={85} sizes="(min-width: 1280px) 560px, (min-width: 1024px) 45vw, 100vw" className="object-cover" />
            </div>
          )}
          <div className={cn("flex flex-col gap-6 text-lg leading-8 text-stone", !studioPhoto && "max-w-[62ch]")}>
            <SectionHeading eyebrow="The studio" title={studio.title} />
            {studio.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            <Link href="/about" className={buttonClass("text", "md", "self-start text-base")}>
              About Henry <ArrowRightIcon size={16} />
            </Link>
          </div>
        </Container>
      </section>

      {/* 4b. Write-ups added in the dashboard */}
      {posts.length > 0 && (
        <section className="border-t border-line py-20 sm:py-24">
          <Container className="flex flex-col gap-12">
            <SectionHeading eyebrow="From the studio" title="News and stories" />
            <SectionPosts posts={posts} />
          </Container>
        </section>
      )}

      {/* 5. Services */}
      <section className="on-navy bg-navy py-20 text-ivory sm:py-24">
        <Container className="flex flex-col gap-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading light eyebrow="What we do" title="Services" />
            <Link href="/services" className={buttonClass("text", "md", "text-gold! decoration-gold/60 hover:decoration-gold")}>
              All services <ArrowRightIcon size={16} />
            </Link>
          </div>
          <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
            {services.map((s) => (
              <li key={s.slug} className="flex flex-col gap-3 border-t-2 border-gold pt-5">
                <h3 className="text-xl text-ivory">{s.name}</h3>
                <p className="text-sm leading-6 text-ivory/70">{s.summary}</p>
                <Link href={s.cta.href} className="mt-auto pt-2 text-sm text-gold underline-offset-4 hover:underline">
                  {s.cta.label}
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 6. Commission band */}
      <section className="bg-gold py-20 text-navy sm:py-24 [&_p]:text-navy/85">
        <Container className={cn("grid gap-12", commissionPhoto && "lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-16")}>
          <div className="flex flex-col gap-8">
            <SectionHeading eyebrow="Commissions" title={commission.title} intro={commission.paragraphs.join(" ") || undefined} />
            <ol className="grid gap-4 sm:grid-cols-3">
              {[
                ["Share your idea", "Describe what you want and send reference photos."],
                ["Receive a quote", "Henry confirms size, medium, price and timing."],
                ["Watch it come to life", "Your piece is made by hand and delivered to you."],
              ].map(([title, body], i) => (
                <li key={title} className="on-navy flex flex-col gap-2 rounded-card bg-navy p-5 text-ivory">
                  <span className="font-serif text-3xl text-gold tabular-nums">{i + 1}</span>
                  <span className="font-serif text-lg leading-6">{title}</span>
                  <span className="text-sm leading-6 text-ivory/70">{body}</span>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-3">
              <Link href="/commission" className={buttonClass("primary")}>
                Start a commission
              </Link>
              <a href={whatsappLink("Hello Henry's Art, I'd like to discuss a commission.")} target="_blank" rel="noopener noreferrer" className={buttonClass("outline")}>
                <WhatsAppIcon size={18} /> Discuss on WhatsApp
              </a>
            </div>
          </div>
          {commissionPhoto && (
            <div className="relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-card shadow-[0_30px_60px_-30px_rgba(17,29,45,0.6)] ring-1 ring-navy/15">
              <Image src={commissionPhoto.src} alt={commissionPhoto.alt} fill quality={85} sizes="(min-width: 1024px) 448px, 90vw" className="object-cover" />
            </div>
          )}
        </Container>
      </section>

      {/* 7. Art lessons */}
      <section className="bg-sand py-20 sm:py-24">
        <Container className={cn("grid gap-10 border-l-4 border-gold bg-paper p-8 shadow-[0_16px_40px_-28px_rgba(17,29,45,0.5)] sm:p-12", lessonsPhoto && "lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16")}>
          <div className="flex flex-col gap-8">
            <SectionHeading eyebrow="Learning of Art" title={lessons.title} intro={lessons.paragraphs.join(" ") || undefined} />
            <Link href="/lessons" className={buttonClass("primary", "md", "self-start")}>
              Register for lessons
            </Link>
          </div>
          {lessonsPhoto && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-card ring-1 ring-line">
              <Image src={lessonsPhoto.src} alt={lessonsPhoto.alt} fill quality={85} sizes="(min-width: 1280px) 460px, (min-width: 1024px) 38vw, 90vw" className="object-cover" />
            </div>
          )}
        </Container>
      </section>

      {/* 8. Testimonials: only shown when real ones exist */}
      {testimonials.length > 0 && (
        <section className="border-t border-line py-20 sm:py-24">
          <Container className="flex flex-col gap-12">
            <SectionHeading eyebrow="Kind words" title="From our clients" />
            <ul className="grid gap-8 md:grid-cols-3">
              {testimonials.map((t) => (
                <li key={t.name}>
                  <figure className="flex h-full flex-col gap-4 border-t border-navy pt-6">
                    <blockquote className="font-serif text-lg leading-8 text-navy">&ldquo;{t.quote}&rdquo;</blockquote>
                    <figcaption className="mt-auto text-sm text-stone">
                      {t.name}
                      {t.context && `, ${t.context}`}
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {/* 9. Newsletter (needs the backend to store subscribers) */}
      {backendEnabled && (
        <section className="on-navy bg-navy-soft py-16 text-ivory sm:py-20">
          <Container className="grid gap-8 lg:grid-cols-[1fr_28rem] lg:items-center lg:gap-16">
            <SectionHeading light eyebrow="Newsletter" title="New work, first" intro="Be the first to see new pieces and hear about art classes. No spam; unsubscribe any time." />
            <NewsletterForm tone="dark" />
          </Container>
        </section>
      )}

      {/* 10. Social */}
      <section className="bg-sand py-16">
        <Container className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div className="flex flex-col gap-2">
            <Eyebrow>From the studio</Eyebrow>
            <p className="font-serif text-2xl text-navy sm:text-3xl">See new work as it is made.</p>
            <p className="text-sm text-stone">Instagram: {site.social.instagram.label}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={site.social.tiktok.url} target="_blank" rel="noopener noreferrer" className={buttonClass("outline")}>
              <TikTokIcon size={16} /> Follow {site.social.tiktok.label}
            </a>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className={buttonClass("outline")}>
              <WhatsAppIcon size={18} /> WhatsApp
            </a>
          </div>
        </Container>
      </section>
    </>
  );
}
