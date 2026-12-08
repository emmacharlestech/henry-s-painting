import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackOrderForm } from "@/components/forms/track-order-form";
import { Container, PageHeader } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Check the progress of your Henry's Art order with your order number and email.",
  alternates: { canonical: "/track-order" },
};

export default function TrackOrderPage() {
  return (
    <>
      <PageHeader title="Track your order" intro="Enter your order number and the email you used at checkout. No account needed." crumbs={[{ label: "Track order" }]} />
      <Container className="max-w-4xl py-12 sm:py-16">
        <Suspense fallback={<div className="h-40 animate-pulse bg-line/50" />}>
          <TrackOrderForm />
        </Suspense>
      </Container>
    </>
  );
}
