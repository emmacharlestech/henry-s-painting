import Link from "next/link";
import { NewsletterForm } from "@/components/forms/newsletter-form";
import { getSiteContent } from "@/lib/content";
import { backendEnabled } from "@/lib/env";
import { site, whatsappLink } from "@/lib/site";
import { Container } from "@/components/ui/primitives";
import { InstagramIcon, PhoneIcon, PinIcon, TikTokIcon, WhatsAppIcon } from "@/components/ui/icons";

const columns = [
  {
    title: "Shop",
    links: [
      { label: "All artworks", href: "/shop" },
      { label: "Collections", href: "/collections" },
      { label: "Painting", href: "/collections/painting" },
      { label: "Sculpture", href: "/collections/sculpture" },
    ],
  },
  {
    title: "Studio",
    links: [
      { label: "About Henry", href: "/about" },
      { label: "Services", href: "/services" },
      { label: "Commission a piece", href: "/commission" },
      { label: "Art lessons", href: "/lessons" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Contact", href: "/contact" },
      { label: "Track your order", href: "/track-order" },
      { label: "Your cart", href: "/cart" },
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms and conditions", href: "/terms" },
    ],
  },
];

export async function SiteFooter() {
  const { address, contact, social } = site;
  const { instagramUrl } = await getSiteContent();
  return (
    <footer className="on-navy mt-auto bg-navy text-ivory">
      <Container className="grid gap-12 py-16 lg:grid-cols-[1.3fr_2fr] lg:py-20">
        <div className="flex flex-col gap-6">
          <div>
            <p className="font-serif text-3xl tracking-[0.06em] uppercase">{site.name}</p>
            <p className="mt-2 font-serif text-lg text-gold italic">{site.tagline}.</p>
          </div>
          <ul className="flex flex-col gap-3 text-sm text-ivory/80">
            <li className="flex gap-3">
              <PinIcon size={18} className="mt-0.5 shrink-0 text-gold" />
              <span>
                {address.street}, {address.city}, {address.state}
              </span>
            </li>
            <li className="flex gap-3">
              <PhoneIcon size={18} className="mt-0.5 shrink-0 text-gold" />
              <a href={`tel:${contact.phoneE164}`} className="hover:text-ivory">
                {contact.phoneDisplay}
              </a>
            </li>
          </ul>
          <div className="flex gap-2">
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gold/40 text-gold hover:border-gold hover:text-ivory">
              <WhatsAppIcon size={18} />
            </a>
            <a href={social.tiktok.url} target="_blank" rel="noopener noreferrer" aria-label={`TikTok ${social.tiktok.label}`} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gold/40 text-gold hover:border-gold hover:text-ivory">
              <TikTokIcon size={17} />
            </a>
            {instagramUrl && (
              <a href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gold/40 text-gold hover:border-gold hover:text-ivory">
                <InstagramIcon size={18} />
              </a>
            )}
          </div>
          {backendEnabled && (
            <div className="flex max-w-sm flex-col gap-3">
              <p className="text-eyebrow text-gold uppercase">Newsletter</p>
              <NewsletterForm tone="dark" />
            </div>
          )}
        </div>

        <div className="grid gap-10 sm:grid-cols-3">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="text-eyebrow text-gold uppercase">{col.title}</p>
              <ul className="mt-4 flex flex-col gap-3 text-sm text-ivory/75">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:text-ivory">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </Container>
      <div className="border-t border-ivory/10">
        <Container className="flex flex-col gap-2 py-6 text-[13px] text-ivory/55 sm:flex-row sm:justify-between">
          <p>
            © <CopyrightYear /> {site.name}. All rights reserved.
          </p>
          <p>Awka, Anambra State, Nigeria</p>
        </Container>
      </div>
    </footer>
  );
}

async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}
