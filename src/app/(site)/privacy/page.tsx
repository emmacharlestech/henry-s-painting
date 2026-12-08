import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="8 December 2026">
      <p>
        This policy explains how {site.name} (&ldquo;we&rdquo;) collects and uses your personal information when you use
        this website, in line with the Nigeria Data Protection Act 2023.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>Contact details you give us: name, phone number, email address and delivery address.</li>
        <li>Details of orders, commission requests, lesson registrations and messages you send.</li>
        <li>Reference images you share for a commission.</li>
        <li>Basic technical information such as pages visited, to keep the site working and improve it.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To process and deliver your orders and commissions.</li>
        <li>To reply to your enquiries and arrange lessons.</li>
        <li>To send updates about your order. We only send marketing messages if you ask to receive them.</li>
      </ul>
      <h2>Payments</h2>
      <p>
        Card payments will be handled by Paystack. We never see or store your full card details.
      </p>
      <h2>Sharing</h2>
      <p>
        We share your information only with services needed to run the business, such as payment, delivery and
        messaging providers, and never sell it.
      </p>
      <h2>Your rights</h2>
      <p>
        You can ask to see, correct or delete the personal information we hold about you. Contact us on{" "}
        {site.contact.phoneDisplay}.
      </p>
      <h2>Cookies and storage</h2>
      <p>Your cart is saved in your browser so it is still there when you return. It is not shared with anyone.</p>
    </LegalPage>
  );
}
