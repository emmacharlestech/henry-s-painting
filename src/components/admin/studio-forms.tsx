"use client";

import { useActionState } from "react";
import { deleteLesson, saveLesson, updateEnquiry, updateRegistration } from "@/app/actions/admin/studio";
import { Input, Select, Textarea } from "@/components/ui/fields";
import { ConfirmAction, StateMessage, SubmitButton } from "./forms";

export interface LessonRow {
  id?: string;
  name: string;
  audience: string;
  description: string;
  schedule: string;
  fee: string;
  capacity: string;
  is_open: boolean;
  sort_order: number;
}

export function LessonEditor({ l }: { l: LessonRow }) {
  const [state, action] = useActionState(saveLesson, null);
  const k = l.id ?? "new";
  return (
    <div className="flex flex-col gap-3 border border-line bg-paper p-5">
      <form action={action} className="grid gap-3 md:grid-cols-2">
        {l.id && <input type="hidden" name="id" value={l.id} />}
        <input type="hidden" name="sort_order" value={l.sort_order} />
        <label className="flex flex-col gap-1 text-[13px]">
          Programme name
          <Input id={`l-name-${k}`} name="name" defaultValue={l.name} placeholder="e.g. Saturday drawing class" />
        </label>
        <label className="flex flex-col gap-1 text-[13px]">
          Who it&apos;s for
          <Input id={`l-aud-${k}`} name="audience" defaultValue={l.audience} placeholder="e.g. Ages 8–12" />
        </label>
        <label className="flex flex-col gap-1 text-[13px]">
          When
          <Input id={`l-sch-${k}`} name="schedule" defaultValue={l.schedule} placeholder="e.g. Saturdays, 10am–12pm" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-[13px]">
            Fee (₦)
            <Input id={`l-fee-${k}`} name="fee" inputMode="decimal" defaultValue={l.fee} />
          </label>
          <label className="flex flex-col gap-1 text-[13px]">
            Places
            <Input id={`l-cap-${k}`} name="capacity" inputMode="numeric" defaultValue={l.capacity} />
          </label>
        </div>
        <label className="flex flex-col gap-1 text-[13px] md:col-span-2">
          Description
          <Textarea id={`l-desc-${k}`} name="description" rows={2} defaultValue={l.description} className="min-h-0" />
        </label>
        <div className="flex flex-wrap items-center gap-4 md:col-span-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_open" defaultChecked={l.is_open} className="h-4 w-4 accent-navy" /> Open for registration (shown on the site)
          </label>
          <SubmitButton size="sm">{l.id ? "Save" : "Add programme"}</SubmitButton>
          <StateMessage state={state} />
        </div>
      </form>
      {l.id && <ConfirmAction action={deleteLesson} fields={{ id: l.id }} label="Delete programme" question={`Delete “${l.name}”? Registrations are kept.`} confirmLabel="Delete" />}
    </div>
  );
}

export function RegistrationForm({ id, status, note, lessonId, lessons }: { id: string; status: string; note: string; lessonId: string | null; lessons: { id: string; name: string }[] }) {
  const [state, action] = useActionState(updateRegistration, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap gap-2">
        <Select name="status" defaultValue={status} aria-label="Registration status" className="h-9 w-40 text-sm">
          <option value="new">New</option>
          <option value="confirmed">Confirmed</option>
          <option value="waitlisted">Waitlisted</option>
          <option value="cancelled">Cancelled</option>
        </Select>
        {lessons.length > 0 && (
          <Select name="lesson_id" defaultValue={lessonId ?? ""} aria-label="Programme" className="h-9 w-48 text-sm">
            <option value="">No programme yet</option>
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </Select>
        )}
      </div>
      <Input name="admin_note" defaultValue={note} placeholder="Internal note" aria-label="Internal note" className="h-9 text-sm" />
      <div className="flex items-center gap-3">
        <SubmitButton size="sm" variant="outline" pendingText="…">
          Save
        </SubmitButton>
        <StateMessage state={state} />
      </div>
    </form>
  );
}

export function EnquiryForm({ id, status, note }: { id: string; status: string; note: string }) {
  const [state, action] = useActionState(updateEnquiry, null);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <Select name="status" defaultValue={status} aria-label="Status" className="h-9 w-40 text-sm">
        <option value="new">New</option>
        <option value="in_progress">In progress</option>
        <option value="answered">Answered</option>
        <option value="archived">Archived</option>
      </Select>
      <Input name="admin_note" defaultValue={note} placeholder="Internal note" aria-label="Internal note" className="h-9 min-w-48 flex-1 text-sm" />
      <SubmitButton size="sm" variant="outline" pendingText="…">
        Save
      </SubmitButton>
      <StateMessage state={state} />
    </form>
  );
}
