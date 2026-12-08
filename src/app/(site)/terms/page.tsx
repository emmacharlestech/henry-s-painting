import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Terms and conditions", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <LegalPage title="Terms and conditions" updated="8 December 2026">
      <p>
        These terms apply when you buy artwork, request a commission or register for lessons with {site.name},{" "}
        {site.address.street}, {site.address.city}, {site.address.state}.
      </p>
      <h2>Artworks</h2>
      <ul>
        <li>Originals are one of a kind. Colours on screen may differ slightly from the physical work.</li>
        <li>An order is confirmed only once payment has been received and verified.</li>
        <li>Prices are in Nigerian naira (₦).</li>
      </ul>
      <h2>Delivery</h2>
      <p>
        We deliver anywhere in Nigeria. The delivery cost depends on your location and is confirmed before you pay.
        Delivery times will be confirmed with your order.
      </p>
      <h2>Commissions</h2>
      <p>
        A commission begins once you accept the studio&apos;s quote. The quote sets out the size, medium, price and
        timing. Terms for deposits, revisions and cancellations will be confirmed by the studio.
      </p>
      <h2>Returns and refunds</h2>
      <p>The studio&apos;s returns and refund policy will be published here before online payments open.</p>
      <h2>Copyright</h2>
      <p>
        Henry keeps the copyright in all artwork unless agreed otherwise in writing. Buying a piece does not give the
        right to reproduce it.
      </p>
      <h2>Contact</h2>
      <p>Questions about these terms: {site.contact.phoneDisplay}.</p>
    </LegalPage>
  );
}
