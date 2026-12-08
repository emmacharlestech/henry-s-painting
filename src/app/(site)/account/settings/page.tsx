import type { Metadata } from "next";
import { signOut } from "@/app/actions/auth";
import { AccountPage } from "@/components/account/account-page";
import { NewPasswordForm } from "@/components/auth/auth-forms";
import { buttonClass } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Account settings", robots: { index: false } };

async function Settings() {
  const user = await requireUser("/account/settings");
  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl text-navy">Change password</h2>
        <p className="text-sm text-stone">Signed in as {user.email}</p>
        <NewPasswordForm title="Update password" />
      </section>
      <section className="flex flex-col items-start gap-4 border-t border-line pt-8">
        <h2 className="text-2xl text-navy">Sign out</h2>
        <form action={signOut}>
          <button type="submit" className={buttonClass("outline")}>
            Sign out
          </button>
        </form>
      </section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AccountPage>
      <Settings />
    </AccountPage>
  );
}
