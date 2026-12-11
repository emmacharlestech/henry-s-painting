import type { Metadata } from "next";
import { CheckoutForm } from "@/components/cart/checkout-form";
import { Container, PageHeader } from "@/components/ui/primitives";
import { backendEnabled } from "@/lib/env";
import { getCheckoutOptions } from "@/lib/orders";
import { paymentsEnabled } from "@/lib/paystack";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const options = await getCheckoutOptions();
  const payments = backendEnabled && (await paymentsEnabled());
  return (
    <>
      <PageHeader
        title="Checkout"
        intro={payments ? "No account needed. Enter your details, then pay securely with Paystack." : "No account needed. Enter your details and we'll confirm your order."}
        crumbs={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]}
      />
      <Container className="py-12 sm:py-16">
        <CheckoutForm paymentsEnabled={payments} {...options} />
      </Container>
    </>
  );
}
