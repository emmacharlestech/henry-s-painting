import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { EmailForm, NameForm, PasswordForm } from "@/components/admin/account-forms";
import { AdminHeader, Loading, Panel } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata = { title: "My account" };

async function Account() {
  const admin = await requireAdmin("/admin/account");
  // Read the email fresh, in case it was just changed.
  const { data } = await createAdminClient().auth.admin.getUserById(admin.id);
  const email = data.user?.email ?? admin.email;
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Panel title="Sign-in email">
        <EmailForm current={email} />
      </Panel>
      <Panel title="Password">
        <PasswordForm />
      </Panel>
      <Panel title="Name">
        <NameForm name={admin.name === admin.email ? "" : admin.name} />
      </Panel>
      <Panel title="Sign out">
        <p className="mb-4 text-sm text-stone">Sign out when you finish, especially on a shared computer or phone.</p>
        <form action={signOut}>
          <button type="submit" className={buttonClass("outline", "sm")}>
            Sign out
          </button>
        </form>
      </Panel>
    </div>
  );
}

export default function AdminAccountPage() {
  return (
    <>
      <AdminHeader title="My account" description="Change the email and password you use to sign in to the dashboard. Changes work straight away." />
      <Suspense fallback={<Loading />}>
        <Account />
      </Suspense>
    </>
  );
}
