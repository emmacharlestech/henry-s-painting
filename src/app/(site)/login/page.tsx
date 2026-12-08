import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountsUnavailable } from "@/components/account/accounts-unavailable";
import { LoginForm } from "@/components/auth/auth-forms";
import { Container, PageHeader } from "@/components/ui/primitives";
import { backendEnabled } from "@/lib/env";
import { safeNext } from "@/lib/validation";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

async function Form({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null);
  return <LoginForm next={next} linkError={sp.error === "link"} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <>
      <PageHeader title="Sign in" intro="See your orders, commissions and saved artworks." crumbs={[{ label: "Sign in" }]} />
      <Container className="max-w-xl py-12 sm:py-16">
        {backendEnabled ? (
          <Suspense fallback={<div className="h-80 animate-pulse bg-line/50" />}>
            <Form searchParams={props.searchParams} />
          </Suspense>
        ) : (
          <AccountsUnavailable />
        )}
      </Container>
    </>
  );
}
