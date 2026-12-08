import { Suspense } from "react";
import { LessonEditor, RegistrationForm } from "@/components/admin/studio-forms";
import { AdminHeader, Loading, Panel, Pill, dateTime } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin";
import { AGE_GROUPS } from "@/lib/validation";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Lessons" };

async function Lessons() {
  await requireAdmin("/admin/lessons");
  const db = await createClient();
  const [{ data: lessons }, { data: regs }] = await Promise.all([
    db.from("lessons").select("*").order("sort_order"),
    db.from("lesson_registrations").select("*").order("created_at", { ascending: false }).limit(300),
  ]);
  const options = (lessons ?? []).map((l) => ({ id: l.id, name: l.name }));
  return (
    <>
      <Panel title="Programmes" actions={<span className="text-[13px] text-stone">Open programmes are listed on the Lessons page.</span>}>
        <div className="flex flex-col gap-4">
          {(lessons ?? []).map((l) => (
            <LessonEditor key={l.id} l={{ id: l.id, name: l.name, audience: l.audience ?? "", description: l.description ?? "", schedule: l.schedule ?? "", fee: l.fee_kobo != null ? String(Number(l.fee_kobo) / 100) : "", capacity: l.capacity ? String(l.capacity) : "", is_open: l.is_open, sort_order: l.sort_order }} />
          ))}
          <LessonEditor l={{ name: "", audience: "", description: "", schedule: "", fee: "", capacity: "", is_open: true, sort_order: (lessons?.length ?? 0) + 1 }} />
        </div>
      </Panel>
      <Panel title={`Registrations (${regs?.length ?? 0})`} actions={<a href="/admin/lessons/export" className={buttonClass("outline", "sm")}>Download CSV</a>}>
        {regs?.length ? (
          <ul className="flex flex-col divide-y divide-line">
            {regs.map((r) => (
              <li key={r.id} className="grid gap-4 py-5 lg:grid-cols-[1fr_24rem]">
                <div className="flex flex-col gap-1 text-sm">
                  <p>
                    <strong className="font-medium">{r.student_name}</strong> · {AGE_GROUPS[r.age_group as keyof typeof AGE_GROUPS]} · wants {r.interest}{" "}
                    <Pill tone={r.status === "new" ? "warn" : r.status === "confirmed" ? "good" : "neutral"}>{r.status}</Pill>
                  </p>
                  <p className="text-stone">
                    {r.phone}
                    {r.email && ` · ${r.email}`}
                    {r.guardian_name && ` · Guardian: ${r.guardian_name}`}
                    {r.preferred_schedule && ` · Prefers ${r.preferred_schedule.toLowerCase()}`}
                  </p>
                  {r.notes && <p className="text-charcoal">“{r.notes}”</p>}
                  <p className="text-[12px] text-stone">{dateTime(r.created_at)}</p>
                </div>
                <RegistrationForm id={r.id} status={r.status} note={r.admin_note ?? ""} lessonId={r.lesson_id} lessons={options} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-stone">No registrations yet.</p>
        )}
      </Panel>
    </>
  );
}

export default function AdminLessonsPage() {
  return (
    <>
      <AdminHeader title="Lessons" description="Set up art programmes and manage the people who register." />
      <Suspense fallback={<Loading />}>
        <Lessons />
      </Suspense>
    </>
  );
}
