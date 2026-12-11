import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCart } from "@/components/artwork/add-to-cart";
import { MobileBuyBar } from "@/components/artwork/mobile-buy-bar";
import { SaveButton } from "@/components/artwork/save-button";
import { backendEnabled } from "@/lib/env";
import { ArtworkGrid, AvailabilityBadge } from "@/components/artwork/artwork-card";
import { buttonClass } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/icons";
import { Breadcrumbs, Container, SampleNotice, SectionHeading } from "@/components/ui/primitives";
import { getAllArtworks, getArtwork, getCategory, getRelatedArtworks } from "@/lib/catalog";
import { formatNaira } from "@/lib/format";
import { site, whatsappLink } from "@/lib/site";

export async function generateStaticParams() {
  const all = await getAllArtworks();
  // Next.js needs at least one param at build time; an empty catalogue renders not-found.
  return all.length ? all.map((a) => ({ slug: a.slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata(props: PageProps<"/artwork/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const artwork = await getArtwork(slug);
  if (!artwork) return {};
  const image = artwork.images[0];
  return {
    title: artwork.title,
    description: `${artwork.title}: ${artwork.medium}. ${artwork.description}`.slice(0, 160),
    alternates: { canonical: `/artwork/${artwork.slug}` },
    openGraph: { siteName: site.name, locale: "en_NG", title: artwork.title, description: artwork.description, images: [{ url: image.src, alt: image.alt }] },
  };
}

export default function ArtworkPage(props: PageProps<"/artwork/[slug]">) {
  return (
    <Suspense fallback={<ArtworkSkeleton />}>
      <ArtworkDetail params={props.params} />
    </Suspense>
  );
}

function ArtworkSkeleton() {
  return (
    <Container className="grid gap-10 py-12 lg:grid-cols-[1.1fr_0.9fr]" aria-label="Loading artwork">
      <div className="aspect-[4/5] animate-pulse rounded-card bg-line/50" />
      <div className="flex flex-col gap-4">
        <div className="h-10 w-2/3 animate-pulse bg-line/50" />
        <div className="h-5 w-1/3 animate-pulse bg-line/50" />
        <div className="h-24 animate-pulse bg-line/50" />
      </div>
    </Container>
  );
}

/** Params are read inside Suspense so artworks published after the build render on demand (ISR). */
async function ArtworkDetail({ params }: { params: PageProps<"/artwork/[slug]">["params"] }) {
  const { slug } = await params;
  const artwork = await getArtwork(slug);
  if (!artwork) notFound();
  const [category, related] = await Promise.all([getCategory(artwork.categorySlug), getRelatedArtworks(artwork)]);
  const image = artwork.images[0];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: artwork.title,
    description: artwork.description,
    image: new URL(image.src, site.url).href,
    brand: { "@type": "Brand", name: site.name },
    offers: {
      "@type": "Offer",
      priceCurrency: "NGN",
      price: artwork.priceKobo / 100,
      availability: artwork.status === "available" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      url: `${site.url}/artwork/${artwork.slug}`,
    },
  };

  const details: [string, string][] = [
    ["Medium", artwork.medium],
    ["Size", artwork.dimensions],
    ["Type", artwork.kind === "original" ? "Original, one of a kind" : "Print"],
    ...(artwork.year ? ([["Year", String(artwork.year)]] as [string, string][]) : []),
    ["Collection", category?.name ?? "—"],
  ];

  return (
    <>
      {!artwork.sample && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <Container className="flex flex-col gap-8 py-8 sm:py-12">
        <Breadcrumbs
          items={[
            { label: "Shop", href: "/shop" },
            ...(category ? [{ label: category.name, href: `/collections/${category.slug}` }] : []),
            { label: artwork.title },
          ]}
        />

        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div className="-mx-4 flex items-start justify-center bg-paper px-6 py-8 ring-1 ring-line sm:mx-0 sm:rounded-card sm:p-14">
            <div className="relative w-full max-w-[22rem] overflow-hidden rounded-md shadow-[0_24px_50px_-28px_rgba(17,29,45,0.5)]">
              <Image src={image.src} alt={image.alt} width={image.width} height={image.height} unoptimized={image.src.endsWith(".svg")} quality={85} priority sizes="(min-width: 1024px) 352px, 90vw" className="h-auto w-full" />
            </div>
          </div>

          <div className="flex flex-col gap-7 lg:sticky lg:top-28 lg:self-start">
            <div className="flex flex-col gap-3">
              {category && (
                <Link href={`/collections/${category.slug}`} className="text-eyebrow text-gold-deep uppercase hover:text-navy">
                  {category.name}
                </Link>
              )}
              <h1 className="text-4xl leading-tight text-navy sm:text-5xl">{artwork.title}</h1>
              <p className="text-stone">{artwork.medium}</p>
            </div>

            <div id="buy-panel" className="flex flex-col gap-7">
            <div className="flex items-center gap-5 border-y border-line py-5">
              <span className="text-2xl font-medium text-charcoal tabular-nums">{formatNaira(artwork.priceKobo)}</span>
              <AvailabilityBadge status={artwork.status} />
            </div>

            <AddToCart slug={artwork.slug} status={artwork.status} stock={artwork.stock} />
            </div>
            {backendEnabled && !artwork.sample && <SaveButton slug={artwork.slug} />}

            <a
              href={whatsappLink(`Hello Henry's Art, I'm interested in "${artwork.title}" (${site.url}/artwork/${artwork.slug}).`)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass("text", "md", "self-start")}
            >
              <WhatsAppIcon size={18} /> Ask about this piece on WhatsApp
            </a>

            <p className="max-w-[60ch] leading-7 text-charcoal">{artwork.description}</p>

            <dl className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-3 border-t border-line pt-6 text-sm">
              {details.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-stone">{k}</dt>
                  <dd className="text-charcoal">{v}</dd>
                </div>
              ))}
            </dl>

            <p className="text-[13px] leading-6 text-stone">
              Delivered anywhere in Nigeria. Delivery cost depends on your location and is shown at checkout.
            </p>

            {artwork.sample && <SampleNotice />}
          </div>
        </div>
      </Container>

      {related.length > 0 && (
        <section className="mt-12 border-t border-line py-16 sm:py-20">
          <Container className="flex flex-col gap-10">
            <SectionHeading title="You may also like" />
            <ArtworkGrid artworks={related} />
          </Container>
        </section>
      )}

      <MobileBuyBar slug={artwork.slug} title={artwork.title} price={formatNaira(artwork.priceKobo)} status={artwork.status} stock={artwork.stock} />
    </>
  );
}
