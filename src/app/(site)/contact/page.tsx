import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm } from "@/components/forms/simple-forms";
import { InstagramIcon, PhoneIcon, PinIcon, TikTokIcon, WhatsAppIcon } from "@/components/ui/icons";
import { getSiteContent } from "@/lib/content";
import { Container, PageHeader } from "@/components/ui/primitives";
import { backendEnabled } from "@/lib/env";
import { site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact Henry's Art at Shop No. 20, De Patricks Plaza, Ziks Avenue, Awka. Call or WhatsApp 0902 556 2550.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const { address, contact, social } = site;
  const content = await getSiteContent();
  const mapQuery = encodeURIComponent(`${address.street}, ${address.city}, ${address.state}`);
  return (
    <>
      <PageHeader eyebrow="Get in touch" title="Contact the studio" intro="Questions about a piece, a commission, printing or lessons. Send a message or visit the studio in Awka." crumbs={[{ label: "Contact" }]} />
      <Container className="grid gap-12 py-12 sm:py-16 lg:grid-cols-[1fr_20rem] lg:gap-16">
        <Suspense fallback={<div className="h-96 animate-pulse bg-line/50" />}>
          <ContactForm online={backendEnabled} />
        </Suspense>
        <aside className="flex flex-col gap-8 text-sm">
          <div className="flex flex-col gap-3 border-t border-navy pt-5">
            <h2 className="font-serif text-lg text-navy">Visit</h2>
            <p className="flex gap-3 leading-6">
              <PinIcon size={18} className="mt-0.5 shrink-0 text-gold-deep" />
              <span>
                {address.street}
                <br />
                {address.city}, {address.state}
              </span>
            </p>
            <a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noopener noreferrer" className="text-gold-deep underline underline-offset-4">
              Open in Google Maps
            </a>
            {content.openingHours && <p className="text-stone">{content.openingHours}</p>}
          </div>
          <div className="flex flex-col gap-3 border-t border-navy pt-5">
            <h2 className="font-serif text-lg text-navy">Call or message</h2>
            <a href={`tel:${contact.phoneE164}`} className="flex items-center gap-3 hover:text-navy">
              <PhoneIcon size={18} className="text-gold-deep" /> {contact.phoneDisplay}
            </a>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-navy">
              <WhatsAppIcon size={18} className="text-gold-deep" /> WhatsApp {contact.phoneDisplay}
            </a>
            {content.contactEmail && (
              <a href={`mailto:${content.contactEmail}`} className="hover:text-navy">
                {content.contactEmail}
              </a>
            )}
          </div>
          <div className="flex flex-col gap-3 border-t border-navy pt-5">
            <h2 className="font-serif text-lg text-navy">Follow</h2>
            <a href={social.tiktok.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-navy">
              <TikTokIcon size={17} className="text-gold-deep" /> TikTok {social.tiktok.label}
            </a>
            {content.instagramUrl ? (
              <a href={content.instagramUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-navy">
                <InstagramIcon size={18} className="text-gold-deep" /> Instagram {social.instagram.label}
              </a>
            ) : (
              <p className="text-stone">Instagram: {social.instagram.label}</p>
            )}
          </div>
        </aside>
      </Container>
    </>
  );
}
