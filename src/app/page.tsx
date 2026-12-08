import { site, whatsappLink } from "@/lib/site";

/**
 * Phase 1 holding page. It shows only confirmed business details and is replaced
 * by the full homepage in Phase 3 (see docs/DESIGN-SPEC.md §5).
 */
export default function Home() {
  const { address, contact, social } = site;

  return (
    <main className="on-navy flex flex-1 flex-col bg-navy text-ivory">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-12 px-4 py-20 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-6">
          <p className="text-eyebrow uppercase text-gold">Studio &amp; Gallery · Awka</p>
          <h1 className="text-5xl leading-tight sm:text-display">{site.name}</h1>
          <p className="font-serif text-2xl italic text-ivory/85">{site.tagline}.</p>
          <p className="max-w-[60ch] text-lg leading-8 text-ivory/75">
            Painting, pencil drawing, sculpture, printing and art lessons. Our new website is
            being built. To ask about a piece or a commission today, message Henry on WhatsApp.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href={whatsappLink("Hello Henry's Art, I'd like to ask about your work.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center rounded-frame bg-gold px-6 text-sm font-medium text-navy transition-colors duration-200 hover:bg-ivory"
            >
              Message on WhatsApp
            </a>
            <a
              href={`tel:${contact.phoneE164}`}
              className="inline-flex h-11 items-center rounded-frame border border-gold/60 px-6 text-sm font-medium text-ivory transition-colors duration-200 hover:border-ivory"
            >
              Call {contact.phoneDisplay}
            </a>
          </div>
        </div>

        <dl className="grid gap-8 border-t border-gold/30 pt-8 text-sm sm:grid-cols-3">
          <div className="flex flex-col gap-2">
            <dt className="text-eyebrow uppercase text-gold">Services</dt>
            <dd className="leading-6 text-ivory/80">{site.services.join(" · ")}</dd>
          </div>
          <div className="flex flex-col gap-2">
            <dt className="text-eyebrow uppercase text-gold">Visit</dt>
            <dd className="leading-6 text-ivory/80">
              {address.street}
              <br />
              {address.city}, {address.state}
            </dd>
          </div>
          <div className="flex flex-col gap-2">
            <dt className="text-eyebrow uppercase text-gold">Follow</dt>
            <dd className="flex flex-col leading-6 text-ivory/80">
              <span>Instagram: {social.instagram.label}</span>
              <a
                href={social.tiktok.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-gold/50 underline-offset-4 hover:text-ivory"
              >
                TikTok: {social.tiktok.label}
              </a>
            </dd>
          </div>
        </dl>
      </div>
    </main>
  );
}
