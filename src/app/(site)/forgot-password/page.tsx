import type { Metadata } from "next";
import { AccountsUnavailable } from "@/components/account/accounts-unavailable";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";
import { Container, PageHeader } from "@/components/ui/primitives";
import { backendEnabled } from "@/lib/env";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <>
      <PageHeader title="Reset your password" intro="Enter the email you signed up with and we'll send you a link to choose a new password." crumbs={[{ label: "Reset password" }]} />
      <Container className="max-w-xl py-12 sm:py-16">{backendEnabled ? <ForgotPasswordForm /> : <AccountsUnavailable />}</Container>
    </>
  );
}
