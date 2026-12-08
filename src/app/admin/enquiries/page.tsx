import { Suspense } from "react";
import { EnquiryForm } from "@/components/admin/studio-forms";
import { AdminHeader, FilterLinks, Loading, Pill, dateTime } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Enquiries" };
const FILTERS = [
  { value: "", label: "All" },
  { value: "new", label: "New" },
  { value: "in_progress", label: "In progress" },
  { value: "answered", label: "Answered" },
  { value: "archived", label: "Archived" },
];

async function Inbox({ searchParams }: { searchParams: PageProps<"/admin/enquiries">["searchParams"] }) {
  await requireAdmin("/admin/enquiries");
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const db = await createClient();
  let q = db.from("enquiries").select("*").order("created_at", { ascending: false }).limit(200);
  if (FILTERS.some((f) => f.value && f.value === status)) q = q.eq("status", status as "new");
  else q = q.neq("status", "archived");
  const { data } = await q;
  return (
    <>
      <FilterLinks base="/admin/enquiries" current={status} options={FILTERS} />
      {data?.length ? (
        <ul className="flex flex-col gap-4">
          {data.map((e) => {
            const digits = e.phone.replace(/\D/g, "").replace(/^0/, "234");
            return (
              <li key={e.id} className="flex flex-col gap-3 border border-line bg-paper p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">
                    {e.full_name} {e.topic && <span className="font-normal text-stone">· {e.topic}</span>}
                  </p>
                  <div className="flex items-center gap-3">
                    <Pill tone={e.status === "new" ? "warn" : e.status === "answered" ? "good" : "neutral"}>{e.status.replace("_", " ")}</Pill>
                    <span className="text-[12px] text-stone">{dateTime(e.created_at)}</span>
                  </div>
                </div>
                <p className="leading-7 whitespace-pre-line">{e.message}</p>
                <p className="text-sm">
                  <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" className="text-gold-deep underline underline-offset-4">
                    Reply on WhatsApp ({e.phone})
                  </a>
                  {e.email && (
                    <>
                      {" · "}
                      <a href={`mailto:${e.email}?subject=${encodeURIComponent(`Re: ${e.topic || "your message"}`)}`} className="text-gold-deep underline underline-offset-4">
                        Reply by email
                      </a>
                    </>
                  )}
                </p>
                <EnquiryForm id={e.id} status={e.status} note={e.admin_note ?? ""} />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-stone">No messages here.</p>
      )}
    </>
  );
}

export default function AdminEnquiriesPage(props: PageProps<"/admin/enquiries">) {
  return (
    <>
      <AdminHeader title="Enquiries" description="Messages from the contact form. Archived messages are hidden from “All”." />
      <Suspense fallback={<Loading />}>
        <Inbox searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
