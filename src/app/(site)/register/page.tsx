import type { Metadata } from "next";
import { AccountsUnavailable } from "@/components/account/accounts-unavailable";
import { RegisterForm } from "@/components/auth/auth-forms";
import { Container, PageHeader } from "@/components/ui/primitives";
import { backendEnabled } from "@/lib/env";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function RegisterPage() {
  return (
    <>
      <PageHeader
        title="Create an account"
        intro="An account is optional. It keeps your orders, commission requests and saved artworks in one place."
        crumbs={[{ label: "Create an account" }]}
      />
      <Container className="max-w-xl py-12 sm:py-16">{backendEnabled ? <RegisterForm /> : <AccountsUnavailable />}</Container>
    </>
  );
}
