import type { Metadata } from "next";
import Link from "next/link";
import { AccountPage } from "@/components/account/account-page";
import { ProfileForm } from "@/components/account/profile-form";
import { buttonClass } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

async function Overview() {
  const user = await requireUser("/account");
  const supabase = await createClient();
  const [profile, orders, commissions, saved] = await Promise.all([
    supabase.from("profiles").select("full_name, phone, marketing_opt_in, role").eq("id", user.id).single(),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("commissions").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("saved_artworks").select("artwork_id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);
  const p = profile.data ?? { full_name: null, phone: null, marketing_opt_in: false, role: "customer" };

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-3xl text-navy">Welcome{p.full_name ? `, ${p.full_name.split(" ")[0]}` : ""}</h2>
        {(p.role === "admin" || p.role === "owner") && (
          <Link href="/admin" className={buttonClass("primary", "sm")}>
            Open admin dashboard
          </Link>
        )}
      </div>
      <ul className="grid gap-px border border-line bg-line sm:grid-cols-3">
        {[
          ["Orders", orders.count ?? 0, "/account/orders"],
          ["Commission requests", commissions.count ?? 0, "/account/commissions"],
          ["Saved artworks", saved.count ?? 0, "/account/saved"],
        ].map(([label, n, href]) => (
          <li key={label as string} className="bg-paper">
            <Link href={href as string} className="flex flex-col gap-1 p-6 hover:bg-ivory">
              <span className="font-serif text-3xl text-navy tabular-nums">{n}</span>
              <span className="text-sm text-stone">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl text-navy">Your details</h2>
        <ProfileForm profile={p} email={user.email} />
      </section>
    </div>
  );
}

export default function AccountOverviewPage() {
  return (
    <AccountPage>
      <Overview />
    </AccountPage>
  );
}
