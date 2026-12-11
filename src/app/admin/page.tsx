import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/account/status";
import { AdminHeader, Loading, Panel, Stat, Table, Td, dateTime } from "@/components/admin/ui";
import { SAMPLE_PREFIX, requireAdmin } from "@/lib/admin";
import { formatNaira } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Overview" };

const PAID = ["paid", "processing", "ready", "shipped", "delivered"];

async function Overview() {
  const admin = await requireAdmin();
  const db = await createClient();
  const count = (table: string, col: string, val: string | boolean) =>
    db.from(table).select("id", { count: "exact", head: true }).eq(col, val).then((r) => r.count ?? 0);

  const [paid, recent, toFulfil, attention, newCommissions, newEnquiries, newRegistrations, items, published, drafts, samples] = await Promise.all([
    db.from("orders").select("total_kobo, paid_at").in("status", PAID).not("paid_at", "is", null),
    db.from("orders").select("order_number, full_name, total_kobo, status, created_at, needs_attention").order("created_at", { ascending: false }).limit(6),
    db.from("orders").select("id", { count: "exact", head: true }).in("status", ["paid", "processing", "ready"]).then((r) => r.count ?? 0),
    count("orders", "needs_attention", true),
    count("commissions", "status", "new"),
    count("enquiries", "status", "new"),
    count("lesson_registrations", "status", "new"),
    db.from("order_items").select("title, quantity, unit_price_kobo, orders!inner(status)").in("orders.status", PAID),
    count("artworks", "is_published", true),
    count("artworks", "is_published", false),
    db.from("artworks").select("id", { count: "exact", head: true }).like("slug", `${SAMPLE_PREFIX}%`).then((r) => r.count ?? 0),
  ]);

  // Sales by month (Lagos time), last 6 months
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 1));
    return { key: d.toISOString().slice(0, 7), label: new Intl.DateTimeFormat("en-NG", { month: "short", year: "numeric", timeZone: "UTC" }).format(d), total: 0, orders: 0 };
  });
  let allTime = 0;
  for (const o of paid.data ?? []) {
    allTime += Number(o.total_kobo);
    const key = new Date(new Date(o.paid_at!).getTime() + 3600_000).toISOString().slice(0, 7); // UTC+1
    const m = months.find((x) => x.key === key);
    if (m) {
      m.total += Number(o.total_kobo);
      m.orders += 1;
    }
  }
  const thisMonth = months[months.length - 1];

  const top = new Map<string, { qty: number; revenue: number }>();
  for (const i of items.data ?? []) {
    const t = top.get(i.title) ?? { qty: 0, revenue: 0 };
    t.qty += i.quantity;
    t.revenue += Number(i.unit_price_kobo) * i.quantity;
    top.set(i.title, t);
  }
  const best = [...top.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 5);

  return (
    <>
      <AdminHeader title={`Welcome, ${admin.name.split(" ")[0]}`} description="What needs your attention today, and how the shop is doing." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sales this month" value={formatNaira(thisMonth.total)} hint={`${thisMonth.orders} paid ${thisMonth.orders === 1 ? "order" : "orders"}`} />
        <Stat label="Orders to fulfil" value={toFulfil} href="/admin/orders?status=paid" />
        <Stat label="New commission requests" value={newCommissions} href="/admin/commissions?status=new" />
        <Stat label="New messages" value={newEnquiries} href="/admin/enquiries?status=new" />
        {attention > 0 && <Stat label="Orders needing attention" value={attention} href="/admin/orders?status=attention" tone="attention" />}
        <Stat label="New lesson registrations" value={newRegistrations} href="/admin/lessons" />
        <Stat label="Published artworks" value={published} hint={`${drafts} in draft`} href="/admin/artworks" />
        <Stat label="All-time sales" value={formatNaira(allTime)} />
        {samples > 0 && <Stat label="Sample artworks to replace" value={samples} hint="Remove once Henry’s work is added" href="/admin/artworks?status=sample" tone="attention" />}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Recent orders" actions={<Link href="/admin/orders" className="text-sm text-gold-deep underline underline-offset-4">All orders</Link>}>
          <Table head={["Order", "Customer", "Total", "Status", "Placed"]} empty={recent.data?.length ? undefined : "No orders yet."}>
            {(recent.data ?? []).map((o) => (
              <tr key={o.order_number}>
                <Td>
                  <Link href={`/admin/orders/${o.order_number}`} className="font-medium text-navy hover:underline tabular-nums">
                    {o.order_number}
                  </Link>
                  {o.needs_attention && <span className="ml-2 text-[12px] text-danger">Needs attention</span>}
                </Td>
                <Td>{o.full_name}</Td>
                <Td className="tabular-nums">{formatNaira(Number(o.total_kobo))}</Td>
                <Td>
                  <StatusBadge status={o.status} />
                </Td>
                <Td className="text-stone">{dateTime(o.created_at)}</Td>
              </tr>
            ))}
          </Table>
        </Panel>

        <div className="flex flex-col gap-6">
          <Panel title="Sales by month">
            <Table head={["Month", "Orders", "Sales"]}>
              {months.map((m) => (
                <tr key={m.key}>
                  <Td>{m.label}</Td>
                  <Td className="tabular-nums">{m.orders}</Td>
                  <Td className="tabular-nums">{formatNaira(m.total)}</Td>
                </tr>
              ))}
            </Table>
          </Panel>
          <Panel title="Best sellers">
            {best.length ? (
              <ol className="flex flex-col divide-y divide-line text-sm">
                {best.map(([title, t]) => (
                  <li key={title} className="flex justify-between gap-4 py-2">
                    <span>{title}</span>
                    <span className="text-stone tabular-nums">
                      {t.qty} sold · {formatNaira(t.revenue)}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-stone">Sales will appear here once orders are paid.</p>
            )}
          </Panel>
          <Panel title="Visitors">
            <p className="text-sm leading-6 text-stone">
              Page views, the most-viewed artworks and where visitors come from are in{" "}
              <a href="https://vercel.com/mejortech/henry-s-paintings/analytics" target="_blank" rel="noopener noreferrer" className="text-gold-deep underline underline-offset-4">
                Vercel Analytics
              </a>{" "}
              (project <span className="font-medium text-charcoal">henry-s-paintings</span>). Admin pages are not counted.
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Overview />
    </Suspense>
  );
}
