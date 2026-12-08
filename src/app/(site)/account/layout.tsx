import { AccountNav } from "@/components/account/account-nav";
import { Container, PageHeader } from "@/components/ui/primitives";
import { backendEnabled } from "@/lib/env";

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <>
      <PageHeader title="Your account" crumbs={[{ label: "Account" }]} />
      <Container className="flex flex-col gap-10 py-10 sm:py-14">
        {backendEnabled && <AccountNav />}
        {children}
      </Container>
    </>
  );
}
