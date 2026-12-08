import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AccountPage } from "@/components/account/account-page";
import { OrderTimeline } from "@/components/account/order-timeline";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Order details", robots: { index: false } };

async function OrderDetail({ params }: { params: PageProps<"/account/orders/[number]">["params"] }) {
  const { number } = await params;
  const user = await requireUser(`/account/orders/${number}`);
  const supabase = await createClient();
  // RLS returns the order only if it belongs to this customer.
  const { data: o } = await supabase
    .from("orders")
    .select("order_number, status, fulfilment, delivery_address, subtotal_kobo, delivery_kobo, total_kobo, delivery_fee_confirmed, created_at, order_items(title, quantity, unit_price_kobo), order_status_history(status, note, created_at)")
    .eq("order_number", number.toUpperCase())
    .eq("user_id", user.id)
    .maybeSingle();
  if (!o) notFound();
  const address = o.delivery_address as { line1?: string; city?: string; state?: string } | null;
  const history = (o.order_status_history ?? []).map((h) => ({ status: h.status, note: h.note, at: h.created_at })).sort((a, b) => a.at.localeCompare(b.at));

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
      <section className="flex flex-col gap-6">
        <Link href="/account/orders" className="text-sm text-stone underline underline-offset-4 hover:text-navy">
          ← All orders
        </Link>
        <h2 className="text-3xl text-navy tabular-nums">{o.order_number}</h2>
        <OrderTimeline status={o.status} history={history} />
      </section>
      <aside className="flex h-fit flex-col gap-4 border border-line bg-paper p-6 text-sm">
        <h3 className="font-serif text-xl text-navy">Summary</h3>
        <ul className="flex flex-col gap-2">
          {(o.order_items ?? []).map((i) => (
            <li key={i.title} className="flex justify-between gap-4">
              <span>
                {i.title}
                {i.quantity > 1 && <span className="text-stone"> × {i.quantity}</span>}
              </span>
              <span className="tabular-nums">{formatNaira(Number(i.unit_price_kobo) * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-2 border-t border-line pt-3">
          <div className="flex justify-between">
            <dt className="text-stone">Delivery</dt>
            <dd className="tabular-nums">{o.fulfilment === "pickup" ? "Collect from studio" : o.delivery_fee_confirmed ? formatNaira(Number(o.delivery_kobo)) : "Confirmed by the studio"}</dd>
          </div>
          <div className="flex justify-between font-medium">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatNaira(Number(o.total_kobo))}</dd>
          </div>
        </dl>
        {address && (
          <p className="border-t border-line pt-3 text-stone">
            {address.line1}
            <br />
            {address.city}, {address.state}
          </p>
        )}
      </aside>
    </div>
  );
}

export default function AccountOrderPage(props: PageProps<"/account/orders/[number]">) {
  return (
    <AccountPage>
      <OrderDetail params={props.params} />
    </AccountPage>
  );
}
