import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { PublicPost } from "@/lib/content";
import { cn } from "@/lib/format";

/**
 * Write-ups added in Admin → Website → Write-ups. Renders nothing when a section has none.
 * "grid" suits full-width sections; "stack" suits narrow side columns.
 */
export function SectionPosts({ posts, layout = "grid", className, headingLevel = "h3" }: { posts: PublicPost[]; layout?: "grid" | "stack"; className?: string; headingLevel?: "h2" | "h3" }) {
  if (!posts.length) return null;
  const H = headingLevel;
  return (
    <ul className={cn(layout === "grid" ? "grid gap-8 md:grid-cols-2 lg:grid-cols-3" : "flex flex-col gap-6", className)}>
      {posts.map((p) => (
        <li key={p.id}>
          <article className="flex h-full flex-col gap-4 border-t-2 border-gold pt-5">
            {p.image && (
              <div className="relative aspect-[4/3] overflow-hidden rounded-card ring-1 ring-line">
                <Image src={p.image.src} alt={p.image.alt} fill quality={85} sizes={layout === "grid" ? "(min-width: 1024px) 380px, (min-width: 768px) 45vw, 90vw" : "(min-width: 1024px) 288px, 90vw"} className="object-cover" />
              </div>
            )}
            <H className="font-serif text-xl leading-7 text-navy">{p.title}</H>
            <div className="flex flex-col gap-3 text-[15px] leading-7 text-stone">
              {p.paragraphs.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            {p.link && (
              <Link href={p.link.href} className="mt-auto inline-flex items-center gap-2 pt-1 text-sm text-gold-deep underline-offset-4 hover:underline">
                {p.link.label} <ArrowRightIcon size={14} />
              </Link>
            )}
          </article>
        </li>
      ))}
    </ul>
  );
}
