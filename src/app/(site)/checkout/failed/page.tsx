import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/icons";
import { Container, PageHeader } from "@/components/ui/primitives";
import { whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: "Payment not completed", robots: { index: false } };

export default function CheckoutFailedPage() {
  return (
    <>
      <PageHeader title="Payment not completed" crumbs={[{ label: "Checkout", href: "/checkout" }, { label: "Payment not completed" }]} />
      <Container className="max-w-3xl py-12 sm:py-16">
        <div className="flex flex-col items-start gap-5 border border-line bg-paper p-8 sm:p-10">
          <h2 className="text-3xl text-navy">Your payment didn&apos;t go through</h2>
          <p className="max-w-[56ch] leading-7 text-stone">
            The payment wasn&apos;t completed, so your order hasn&apos;t been confirmed. Your cart is still saved and you can
            try again with the same or a different card. If your account was debited, message the studio with your bank
            receipt and we&apos;ll sort it out.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/checkout" className={buttonClass("primary")}>
              Try again
            </Link>
            <a href={whatsappLink("Hello Henry's Art, my payment didn't go through. Can you help?")} target="_blank" rel="noopener noreferrer" className={buttonClass("outline")}>
              <WhatsAppIcon size={18} /> Get help on WhatsApp
            </a>
          </div>
        </div>
      </Container>
    </>
  );
}
