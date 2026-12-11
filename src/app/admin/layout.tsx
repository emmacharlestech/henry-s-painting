import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/admin";
import { backendEnabled } from "@/lib/env";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: { default: "Admin", template: `%s · Admin · ${site.name}` }, robots: { index: false, follow: false } };

async function Sidebar() {
  const admin = await requireAdmin();
  return (
    <>
      <AdminNav isOwner={admin.role === "owner"} />
      <p className="mt-auto hidden px-7 pb-6 text-[12px] text-ivory/50 lg:block">
        Signed in as {admin.name}
        <br />
        {admin.role === "owner" ? "Owner" : "Admin"} ·{" "}
        <Link href="/admin/account" className="underline underline-offset-2 hover:text-ivory">
          Change email or password
        </Link>
      </p>
    </>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-full flex-1 flex-col lg:flex-row">
      <aside className="on-navy flex shrink-0 flex-col bg-navy lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:overflow-y-auto">
        <div className="flex items-center justify-between px-7 py-5">
          <Link href="/admin" className="font-serif text-xl tracking-[0.06em] text-ivory uppercase">
            {site.name}
          </Link>
          <Link href="/" className="text-[12px] text-ivory/60 hover:text-ivory">
            View site
          </Link>
        </div>
        {backendEnabled && (
          <Suspense fallback={null}>
            <Sidebar />
          </Suspense>
        )}
      </aside>
      <main id="main" className="flex min-w-0 flex-1 flex-col gap-8 px-4 py-8 sm:px-8 lg:px-12">
        {backendEnabled ? children : <p className="text-stone">The admin dashboard needs Supabase to be configured.</p>}
      </main>
    </div>
  );
}
