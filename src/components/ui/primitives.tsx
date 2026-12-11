import Link from "next/link";
import { cn } from "@/lib/format";
import { buttonClass } from "./button";

export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10", className)}>{children}</div>;
}

export function Eyebrow({ className, children, light = false }: { className?: string; children: React.ReactNode; light?: boolean }) {
  // gold on navy, gold-deep on light backgrounds (gold-deep on navy fails contrast).
  return <p className={cn("text-eyebrow uppercase", light ? "text-gold" : "text-gold-deep", className)}>{children}</p>;
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = "left",
  light = false,
  as: Tag = "h2",
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  align?: "left" | "center";
  light?: boolean;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("flex flex-col gap-4", align === "center" && "items-center text-center")}>
      {eyebrow && <Eyebrow light={light}>{eyebrow}</Eyebrow>}
      <Tag
        className={cn(
          Tag === "h1" ? "text-[2.125rem] leading-[2.625rem] sm:text-5xl sm:leading-[3.5rem]" : "text-[1.75rem] leading-9 sm:text-4xl sm:leading-[2.75rem]",
          light ? "text-ivory" : "text-navy",
        )}
      >
        {title}
      </Tag>
      {intro && (
        <p className={cn("max-w-[62ch] text-base leading-7 sm:text-lg sm:leading-8", light ? "text-ivory/75" : "text-stone")}>
          {intro}
        </p>
      )}
    </div>
  );
}

/** Page header used at the top of every inner page. */
export function PageHeader({
  eyebrow,
  title,
  intro,
  crumbs,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  crumbs?: { label: string; href?: string }[];
}) {
  return (
    <header className="on-navy relative overflow-hidden bg-navy text-ivory">
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full border border-gold/20" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-10 h-44 w-44 rounded-full border border-gold/15" />
      <Container className="relative flex flex-col gap-6 py-12 sm:py-16">
        {crumbs && <Breadcrumbs items={crumbs} light />}
        <SectionHeading as="h1" light eyebrow={eyebrow} title={title} intro={intro} />
      </Container>
      <div aria-hidden="true" className="h-1 bg-gradient-to-r from-gold via-gold-deep to-gold" />
    </header>
  );
}

export function Breadcrumbs({ items, light = false }: { items: { label: string; href?: string }[]; light?: boolean }) {
  const hover = light ? "hover:text-gold" : "hover:text-navy";
  return (
    <nav aria-label="Breadcrumb">
      <ol className={cn("flex flex-wrap items-center gap-2 text-[13px]", light ? "text-ivory/60" : "text-stone")}>
        <li>
          <Link href="/" className={hover}>
            Home
          </Link>
        </li>
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span aria-hidden="true">/</span>
            {item.href ? (
              <Link href={item.href} className={hover}>
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className={light ? "text-ivory" : "text-charcoal"}>
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="flex flex-col items-center gap-4 border border-dashed border-line bg-paper px-6 py-16 text-center">
      <h3 className="text-2xl text-navy">{title}</h3>
      <p className="max-w-[48ch] text-stone">{body}</p>
      {action && (
        <Link href={action.href} className={buttonClass("outline")}>
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function SampleNotice({ className }: { className?: string }) {
  return (
    <p className={cn("border-l-2 border-gold-deep bg-paper px-4 py-3 text-[13px] leading-6 text-stone", className)}>
      <strong className="font-medium text-charcoal">Preview catalogue.</strong> These listings use Henry&apos;s work from
      his flyer, but titles, sizes and prices are samples until the full catalogue is added. To buy or ask about a piece
      today, message the studio on WhatsApp.
    </p>
  );
}
