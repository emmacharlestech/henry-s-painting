import type { Metadata } from "next";
import Link from "next/link";
import { AccountPage } from "@/components/account/account-page";
import { StatusBadge, formatDate } from "@/components/account/status";
import { EmptyState } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your orders", robots: { index: false } };

async function Orders() {
  const user = await requireUser("/account/orders");
  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select("order_number, status, total_kobo, created_at, order_items(title, quantity)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (!orders?.length) {
    return <EmptyState title="No orders yet" body="When you buy a piece while signed in, it will appear here with its delivery progress." action={{ label: "Explore the collection", href: "/shop" }} />;
  }
  return (
    <ul className="flex flex-col border-t border-line">
      {orders.map((o) => (
        <li key={o.order_number} className="grid gap-2 border-b border-line py-5 sm:grid-cols-[10rem_1fr_auto_auto] sm:items-center sm:gap-6">
          <Link href={`/account/orders/${o.order_number}`} className="font-medium text-navy underline-offset-4 tabular-nums hover:underline">
            {o.order_number}
          </Link>
          <span className="text-sm text-stone">
            {formatDate(o.created_at)} · {(o.order_items ?? []).map((i) => i.title).join(", ")}
          </span>
          <StatusBadge status={o.status} />
          <span className="font-medium tabular-nums sm:text-right">{formatNaira(Number(o.total_kobo))}</span>
        </li>
      ))}
    </ul>
  );
}

export default function OrdersPage() {
  return (
    <AccountPage>
      <Orders />
    </AccountPage>
  );
}
