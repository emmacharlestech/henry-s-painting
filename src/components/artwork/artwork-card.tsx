import Image from "next/image";
import Link from "next/link";
import { formatNaira, cn } from "@/lib/format";
import type { Artwork, ArtworkStatus } from "@/lib/types";

const statusLabel: Record<ArtworkStatus, string> = {
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
};

export function AvailabilityBadge({ status, className }: { status: ArtworkStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[12px] font-medium tracking-wide",
        status === "available" && "text-success",
        status === "reserved" && "text-warning",
        status === "sold" && "text-stone",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "available" && "bg-success",
          status === "reserved" && "bg-warning",
          status === "sold" && "bg-stone",
        )}
      />
      {statusLabel[status]}
    </span>
  );
}

/** Artwork presented on a white mat with a hairline, like a framed print. */
export function ArtworkFrame({
  artwork,
  sizes,
  priority,
  className,
}: {
  artwork: Artwork;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const img = artwork.images[0];
  return (
    <div className={cn("relative rounded-card bg-paper p-[7%] ring-1 ring-line", className)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-ivory">
        <Image
          src={img.src}
          alt={img.alt}
          fill
          sizes={sizes}
          unoptimized={img.src.endsWith(".svg")}
          quality={85}
          priority={priority}
          className="object-cover transition-transform duration-500 ease-gallery group-hover:scale-[1.03]"
        />
      </div>
    </div>
  );
}

export function ArtworkCard({ artwork, priority }: { artwork: Artwork; priority?: boolean }) {
  return (
    <article className="group relative flex flex-col gap-4">
      <ArtworkFrame artwork={artwork} priority={priority} sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw" />
      {artwork.sample && (
        <span className="absolute top-3 left-3 rounded-sm bg-navy/85 px-2 py-0.5 text-[10px] tracking-[0.14em] text-ivory uppercase">
          Sample
        </span>
      )}
      <div className="flex flex-col gap-1">
        <h3 className="text-lg leading-6 text-navy">
          <Link href={`/artwork/${artwork.slug}`} className="after:absolute after:inset-0">
            {artwork.title}
          </Link>
        </h3>
        <p className="text-[13px] text-stone">{artwork.medium}</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <span className={cn("text-[15px] font-medium tabular-nums", artwork.status === "sold" ? "text-stone line-through decoration-stone/50" : "text-charcoal")}>
            {formatNaira(artwork.priceKobo)}
          </span>
          <AvailabilityBadge status={artwork.status} />
        </div>
      </div>
    </article>
  );
}

/** `heading` adds a visually hidden h2 for pages where the grid sits straight under the h1 (cards use h3). */
export function ArtworkGrid({ artworks, priorityCount = 0, heading }: { artworks: Artwork[]; priorityCount?: number; heading?: string }) {
  return (
    <>
      {heading && <h2 className="sr-only">{heading}</h2>}
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-14">
        {artworks.map((a, i) => (
          <li key={a.slug}>
            <ArtworkCard artwork={a} priority={i < priorityCount} />
          </li>
        ))}
      </ul>
    </>
  );
}
