import type { Metadata } from "next";
import { CheckoutForm } from "@/components/cart/checkout-form";
import { Container, PageHeader } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <>
      <PageHeader title="Checkout" intro="No account needed. Enter your details and we'll confirm your order." crumbs={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]} />
      <Container className="py-12 sm:py-16">
        <CheckoutForm />
      </Container>
    </>
  );
}
