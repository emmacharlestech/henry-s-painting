import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/account/status";
import { AdminHeader, FilterLinks, Loading, Table, Td, dateTime } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { formatNaira } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Commissions" };
const TYPE: Record<string, string> = { painting: "Painting", "pencil-drawing": "Pencil drawing", sculpture: "Sculpture", other: "Other" };
const FILTERS = [
  { value: "", label: "All" },
  { value: "new", label: "New" },
  { value: "reviewing", label: "Reviewing" },
  { value: "quoted", label: "Quoted" },
  { value: "accepted", label: "Accepted" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "declined", label: "Declined" },
];

async function List({ searchParams }: { searchParams: PageProps<"/admin/commissions">["searchParams"] }) {
  await requireAdmin("/admin/commissions");
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const db = await createClient();
  let q = db.from("commissions").select("reference, artwork_type, full_name, phone, budget_range, status, quote_kobo, created_at, commission_images(id)").order("created_at", { ascending: false }).limit(200);
  if (FILTERS.some((f) => f.value && f.value === status)) q = q.eq("status", status as "new");
  const { data } = await q;
  return (
    <>
      <FilterLinks base="/admin/commissions" current={status} options={FILTERS} />
      <Table head={["Request", "Customer", "Budget", "Quote", "Status", "Received"]} empty={data?.length ? undefined : "No commission requests here."}>
        {(data ?? []).map((c) => (
          <tr key={c.reference}>
            <Td>
              <Link href={`/admin/commissions/${c.reference}`} className="font-medium text-navy hover:underline">
                {TYPE[c.artwork_type] ?? c.artwork_type}
              </Link>
              <span className="block text-[12px] text-stone tabular-nums">
                {c.reference}
                {c.commission_images?.length ? ` · ${c.commission_images.length} photo${c.commission_images.length > 1 ? "s" : ""}` : ""}
              </span>
            </Td>
            <Td>
              {c.full_name}
              <span className="block text-[12px] text-stone">{c.phone}</span>
            </Td>
            <Td>{c.budget_range}</Td>
            <Td className="tabular-nums">{c.quote_kobo != null ? formatNaira(Number(c.quote_kobo)) : "—"}</Td>
            <Td>
              <StatusBadge status={c.status} />
            </Td>
            <Td className="text-stone">{dateTime(c.created_at)}</Td>
          </tr>
        ))}
      </Table>
    </>
  );
}

export default function AdminCommissionsPage(props: PageProps<"/admin/commissions">) {
  return (
    <>
      <AdminHeader title="Commissions" description="Requests for custom work. Review the idea and photos, send a quote, and keep the customer updated." />
      <Suspense fallback={<Loading />}>
        <List searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
