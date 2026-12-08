import type { Metadata } from "next";
import { AccountsUnavailable } from "@/components/account/accounts-unavailable";
import { NewPasswordForm } from "@/components/auth/auth-forms";
import { Container, PageHeader } from "@/components/ui/primitives";
import { backendEnabled } from "@/lib/env";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <>
      <PageHeader title="Choose a new password" crumbs={[{ label: "New password" }]} />
      <Container className="max-w-xl py-12 sm:py-16">{backendEnabled ? <NewPasswordForm /> : <AccountsUnavailable />}</Container>
    </>
  );
}
