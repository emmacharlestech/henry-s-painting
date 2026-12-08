import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ClearPurchasedCart } from "@/components/cart/clear-cart";
import { buttonClass } from "@/components/ui/button";
import { CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { Container, PageHeader } from "@/components/ui/primitives";
import { settlePayment } from "@/lib/orders";
import { whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: "Order confirmation", robots: { index: false } };

/** Paystack returns here with ?reference=. The result shown comes only from server-side verification. */
async function Result({ searchParams }: { searchParams: PageProps<"/checkout/success">["searchParams"] }) {
  const sp = await searchParams;
  const reference = typeof sp.reference === "string" ? sp.reference : typeof sp.trxref === "string" ? sp.trxref : "";
  let outcome;
  try {
    outcome = await settlePayment(reference);
  } catch (e) {
    console.error("verify on return failed", e instanceof Error ? e.message : e);
    outcome = { status: "pending" as const };
  }

  if (outcome.status === "failed") redirect(`/checkout/failed?reference=${encodeURIComponent(reference)}`);

  if (outcome.status === "paid") {
    return (
      <div className="flex flex-col items-start gap-6 border border-line bg-paper p-8 sm:p-10">
        <ClearPurchasedCart />
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-success/10 text-success">
          <CheckIcon />
        </span>
        <h2 className="text-3xl text-navy">Thank you. Your order is confirmed.</h2>
        <p className="text-sm text-stone">
          Order number: <strong className="font-medium text-charcoal tabular-nums">{outcome.orderNumber}</strong>
        </p>
        <p className="max-w-[56ch] leading-7 text-stone">
          Your payment has been received and verified. A confirmation is on its way to {outcome.email}. The studio will
          prepare your order and keep you updated.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href={`/track-order?order=${outcome.orderNumber}`} className={buttonClass("primary")}>
            Track your order
          </Link>
          <Link href="/shop" className={buttonClass("outline")}>
            Continue browsing
          </Link>
        </div>
      </div>
    );
  }

  if (outcome.status === "pending") {
    return (
      <div className="flex flex-col items-start gap-5 border border-line bg-paper p-8 sm:p-10">
        <h2 className="text-3xl text-navy">We&apos;re confirming your payment</h2>
        <p className="max-w-[56ch] leading-7 text-stone">
          Your bank hasn&apos;t confirmed the payment yet. This usually takes a moment. Refresh this page shortly; you
          won&apos;t be charged twice. {outcome.orderNumber && <>Your order number is <strong className="text-charcoal">{outcome.orderNumber}</strong>.</>}
        </p>
        <a href={whatsappLink(`Hello Henry's Art, I'm checking on payment for ${outcome.orderNumber ?? "my order"} (${reference}).`)} target="_blank" rel="noopener noreferrer" className={buttonClass("outline")}>
          <WhatsAppIcon size={18} /> Ask the studio
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-5 border border-line bg-paper p-8 sm:p-10">
      <h2 className="text-3xl text-navy">We couldn&apos;t find that payment</h2>
      <p className="max-w-[56ch] leading-7 text-stone">If you were charged, message the studio with your payment receipt and we&apos;ll sort it out.</p>
      <a href={whatsappLink("Hello Henry's Art, I need help with a payment.")} target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>
        <WhatsAppIcon size={18} /> Message the studio
      </a>
    </div>
  );
}

export default function CheckoutSuccessPage(props: PageProps<"/checkout/success">) {
  return (
    <>
      <PageHeader title="Order confirmation" crumbs={[{ label: "Checkout", href: "/checkout" }, { label: "Confirmation" }]} />
      <Container className="max-w-3xl py-12 sm:py-16">
        <Suspense fallback={<p className="text-stone">Confirming your payment with Paystack…</p>}>
          <Result searchParams={props.searchParams} />
        </Suspense>
      </Container>
    </>
  );
}
