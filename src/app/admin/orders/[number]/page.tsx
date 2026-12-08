import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderTimeline } from "@/components/account/order-timeline";
import { StatusBadge } from "@/components/account/status";
import { OrderNoteForm, OrderStatusForm } from "@/components/admin/order-forms";
import { AdminHeader, Loading, Panel, Pill, Table, Td, dateTime } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { formatNaira } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Order" };

async function Order({ params }: { params: PageProps<"/admin/orders/[number]">["params"] }) {
  const { number } = await params;
  await requireAdmin(`/admin/orders/${number}`);
  const db = await createClient();
  const { data: o } = await db
    .from("orders")
    .select("*, order_items(title, kind, quantity, unit_price_kobo, artwork_id), order_status_history(status, note, created_at), payments(reference, status, amount_kobo, channel, paid_at, created_at)")
    .eq("order_number", number.toUpperCase())
    .maybeSingle();
  if (!o) notFound();
  const addr = o.delivery_address as { line1?: string; city?: string; state?: string } | null;
  const history = (o.order_status_history ?? []).map((h: { status: string; note: string | null; created_at: string }) => ({ status: h.status, note: h.note, at: h.created_at })).sort((a: { at: string }, b: { at: string }) => a.at.localeCompare(b.at));
  const phoneDigits = o.phone.replace(/\D/g, "").replace(/^0/, "234");

  return (
    <>
      <AdminHeader
        title={`Order ${o.order_number}`}
        description={`Placed ${dateTime(o.created_at)}`}
        back={{ href: "/admin/orders", label: "Orders" }}
        actions={
          <>
            <StatusBadge status={o.status} />
            {o.needs_attention && <Pill tone="bad">Needs attention</Pill>}
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-6">
          <Panel title="Items">
            <Table head={["Artwork", "Type", "Qty", "Price"]}>
              {(o.order_items ?? []).map((i: { title: string; kind: string; quantity: number; unit_price_kobo: number }) => (
                <tr key={i.title}>
                  <Td>{i.title}</Td>
                  <Td>{i.kind === "original" ? "Original" : "Print"}</Td>
                  <Td className="tabular-nums">{i.quantity}</Td>
                  <Td className="tabular-nums">{formatNaira(Number(i.unit_price_kobo) * i.quantity)}</Td>
                </tr>
              ))}
            </Table>
            <dl className="ml-auto grid w-full max-w-xs grid-cols-2 gap-y-1 text-sm">
              <dt className="text-stone">Subtotal</dt>
              <dd className="text-right tabular-nums">{formatNaira(Number(o.subtotal_kobo))}</dd>
              <dt className="text-stone">Delivery</dt>
              <dd className="text-right tabular-nums">{o.fulfilment === "pickup" ? "Collection" : o.delivery_fee_confirmed ? formatNaira(Number(o.delivery_kobo)) : "Not charged: arrange with customer"}</dd>
              <dt className="font-medium">Total paid</dt>
              <dd className="text-right font-medium tabular-nums">{formatNaira(Number(o.total_kobo))}</dd>
            </dl>
          </Panel>
          <Panel title="Progress">
            <OrderTimeline status={o.status} history={history} />
          </Panel>
          <Panel title="Payments">
            <Table head={["Reference", "Status", "Amount", "Channel", "Date"]} empty={o.payments?.length ? undefined : "No payment attempts."}>
              {(o.payments ?? []).map((p: { reference: string; status: string; amount_kobo: number; channel: string | null; paid_at: string | null; created_at: string }) => (
                <tr key={p.reference}>
                  <Td className="font-mono text-[12px]">{p.reference}</Td>
                  <Td>
                    <Pill tone={p.status === "success" ? "good" : p.status === "initialized" ? "warn" : "neutral"}>{p.status}</Pill>
                  </Td>
                  <Td className="tabular-nums">{formatNaira(Number(p.amount_kobo))}</Td>
                  <Td>{p.channel ?? "—"}</Td>
                  <Td className="text-stone">{dateTime(p.paid_at ?? p.created_at)}</Td>
                </tr>
              ))}
            </Table>
          </Panel>
        </div>
        <div className="flex flex-col gap-6">
          <Panel title="Customer">
            <p className="text-sm">
              <strong className="font-medium">{o.full_name}</strong>
              <br />
              <a href={`mailto:${o.email}`} className="text-gold-deep underline underline-offset-4">
                {o.email}
              </a>
              <br />
              {o.phone} ·{" "}
              <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noopener noreferrer" className="text-gold-deep underline underline-offset-4">
                WhatsApp
              </a>
            </p>
            <p className="text-sm text-stone">
              {o.fulfilment === "pickup" ? "Will collect from the studio." : addr ? `${addr.line1}, ${addr.city}, ${addr.state}` : "—"}
            </p>
            {o.customer_note && <p className="border-l-2 border-gold-deep pl-3 text-sm">“{o.customer_note}”</p>}
          </Panel>
          <Panel title="Update status">
            <OrderStatusForm orderNumber={o.order_number} status={o.status} />
          </Panel>
          <Panel title="Notes">
            <OrderNoteForm orderNumber={o.order_number} note={o.admin_note ?? ""} attention={o.needs_attention} />
          </Panel>
        </div>
      </div>
    </>
  );
}

export default function AdminOrderPage(props: PageProps<"/admin/orders/[number]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Order params={props.params} />
    </Suspense>
  );
}
