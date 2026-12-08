import { Suspense } from "react";
import { AdminHeader, Loading, Table, Td, dateTime } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { formatNaira } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Customers" };

async function Customers() {
  await requireAdmin("/admin/customers");
  const db = await createClient();
  const [{ data: profiles }, { data: orders }, { data: commissions }] = await Promise.all([
    db.from("profiles").select("id, full_name, phone, role, marketing_opt_in, created_at").order("created_at", { ascending: false }).limit(500),
    db.from("orders").select("user_id, email, full_name, total_kobo, status, created_at"),
    db.from("commissions").select("user_id"),
  ]);
  // Emails live in Supabase Auth; read them with the service role after the admin check.
  const { data: users } = await createAdminClient().auth.admin.listUsers({ perPage: 1000 });
  const emailOf = new Map((users?.users ?? []).map((u) => [u.id, u.email ?? ""]));
  const paid = (orders ?? []).filter((o) => ["paid", "processing", "ready", "shipped", "delivered"].includes(o.status));
  const spend = new Map<string, { total: number; count: number }>();
  for (const o of paid) {
    const key = o.user_id ?? `guest:${o.email.toLowerCase()}`;
    const s = spend.get(key) ?? { total: 0, count: 0 };
    s.total += Number(o.total_kobo);
    s.count += 1;
    spend.set(key, s);
  }
  const comm = new Map<string, number>();
  for (const c of commissions ?? []) if (c.user_id) comm.set(c.user_id, (comm.get(c.user_id) ?? 0) + 1);
  const guests = [...new Map(paid.filter((o) => !o.user_id).map((o) => [o.email.toLowerCase(), o])).values()];

  return (
    <>
      <h2 className="font-serif text-xl text-navy">Accounts ({profiles?.length ?? 0})</h2>
      <Table head={["Customer", "Email", "Phone", "Orders", "Spent", "Commissions", "Joined"]} empty={profiles?.length ? undefined : "No accounts yet."}>
        {(profiles ?? []).map((p) => {
          const s = spend.get(p.id);
          return (
            <tr key={p.id}>
              <Td>
                {p.full_name ?? "—"}
                {p.role !== "customer" && <span className="ml-2 text-[12px] text-gold-deep">{p.role}</span>}
                {p.marketing_opt_in && <span className="block text-[12px] text-stone">Subscribed to news</span>}
              </Td>
              <Td>{emailOf.get(p.id) ?? "—"}</Td>
              <Td>{p.phone ?? "—"}</Td>
              <Td className="tabular-nums">{s?.count ?? 0}</Td>
              <Td className="tabular-nums">{formatNaira(s?.total ?? 0)}</Td>
              <Td className="tabular-nums">{comm.get(p.id) ?? 0}</Td>
              <Td className="text-stone">{dateTime(p.created_at)}</Td>
            </tr>
          );
        })}
      </Table>
      <h2 className="mt-4 font-serif text-xl text-navy">Guest buyers ({guests.length})</h2>
      <Table head={["Customer", "Email", "Paid orders", "Spent", "Last order"]} empty={guests.length ? undefined : "No guest purchases yet."}>
        {guests.map((g) => {
          const s = spend.get(`guest:${g.email.toLowerCase()}`);
          return (
            <tr key={g.email}>
              <Td>{g.full_name}</Td>
              <Td>{g.email}</Td>
              <Td className="tabular-nums">{s?.count ?? 0}</Td>
              <Td className="tabular-nums">{formatNaira(s?.total ?? 0)}</Td>
              <Td className="text-stone">{dateTime(g.created_at)}</Td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}

export default function AdminCustomersPage() {
  return (
    <>
      <AdminHeader title="Customers" description="People with accounts, and guests who have bought without one." />
      <Suspense fallback={<Loading />}>
        <Customers />
      </Suspense>
    </>
  );
}
