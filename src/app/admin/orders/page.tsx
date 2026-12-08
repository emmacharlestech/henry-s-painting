import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/account/status";
import { AdminHeader, FilterLinks, Loading, Table, Td, dateTime } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { formatNaira } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Orders" };

const FILTERS = [
  { value: "", label: "All" },
  { value: "paid", label: "Paid, to prepare" },
  { value: "processing", label: "Being prepared" },
  { value: "ready", label: "Ready" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "pending_payment", label: "Awaiting payment" },
  { value: "cancelled", label: "Cancelled" },
  { value: "attention", label: "Needs attention" },
];

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  await requireAdmin("/admin/orders");
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const db = await createClient();
  let q = db.from("orders").select("order_number, full_name, email, total_kobo, status, fulfilment, delivery_address, delivery_fee_confirmed, needs_attention, created_at").order("created_at", { ascending: false }).limit(200);
  if (status === "attention") q = q.eq("needs_attention", true);
  else if (FILTERS.some((f) => f.value === status && f.value)) q = q.eq("status", status as "paid");
  const { data } = await q;
  return (
    <>
      <FilterLinks base="/admin/orders" current={status} options={FILTERS} />
      <Table head={["Order", "Customer", "Destination", "Total", "Status", "Placed"]} empty={data?.length ? undefined : "No orders here."}>
        {(data ?? []).map((o) => {
          const addr = o.delivery_address as { city?: string; state?: string } | null;
          return (
            <tr key={o.order_number}>
              <Td>
                <Link href={`/admin/orders/${o.order_number}`} className="font-medium text-navy hover:underline tabular-nums">
                  {o.order_number}
                </Link>
                {o.needs_attention && <span className="block text-[12px] text-danger">Needs attention</span>}
              </Td>
              <Td>
                {o.full_name}
                <span className="block text-[12px] text-stone">{o.email}</span>
              </Td>
              <Td>
                {o.fulfilment === "pickup" ? "Collect from studio" : `${addr?.city ?? ""}, ${addr?.state ?? ""}`}
                {!o.delivery_fee_confirmed && o.fulfilment === "delivery" && <span className="block text-[12px] text-warning">Delivery fee to arrange</span>}
              </Td>
              <Td className="tabular-nums">{formatNaira(Number(o.total_kobo))}</Td>
              <Td>
                <StatusBadge status={o.status} />
              </Td>
              <Td className="text-stone">{dateTime(o.created_at)}</Td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}

export default function AdminOrdersPage(props: PageProps<"/admin/orders">) {
  return (
    <>
      <AdminHeader title="Orders" description="Orders become “Paid” only after Paystack confirms the payment. Move them along as you prepare and deliver." />
      <Suspense fallback={<Loading />}>
        <Orders searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
