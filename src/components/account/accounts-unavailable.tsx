import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

/** Shown on account pages while the site runs without a backend. */
export function AccountsUnavailable() {
  return (
    <div className="flex flex-col items-start gap-4 border border-line bg-paper p-8">
      <h2 className="text-2xl text-navy">Customer accounts are coming soon</h2>
      <p className="max-w-[52ch] text-stone">You don&apos;t need an account to buy. Add pieces to your cart and check out as a guest.</p>
      <Link href="/shop" className={buttonClass("primary")}>
        Explore the collection
      </Link>
    </div>
  );
}
