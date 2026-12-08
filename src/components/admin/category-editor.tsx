"use client";

import { useActionState } from "react";
import { deleteCategory, saveCategory } from "@/app/actions/admin/catalog";
import { Input, Textarea } from "@/components/ui/fields";
import { ConfirmAction, StateMessage, SubmitButton } from "./forms";

export interface CategoryRow {
  id?: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  is_published: boolean;
  count?: number;
}

export function CategoryEditor({ c }: { c: CategoryRow }) {
  const [state, action] = useActionState(saveCategory, null);
  const key = c.id ?? "new";
  return (
    <div className="flex flex-col gap-3 border border-line bg-paper p-5">
      <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_6rem]">
        {c.id && <input type="hidden" name="id" value={c.id} />}
        <label className="flex flex-col gap-1 text-[13px]">
          Name
          <Input name="name" defaultValue={c.name} required id={`cat-name-${key}`} />
        </label>
        <label className="flex flex-col gap-1 text-[13px]">
          Web address name
          <Input name="slug" defaultValue={c.slug} placeholder="from the name" id={`cat-slug-${key}`} />
        </label>
        <label className="flex flex-col gap-1 text-[13px]">
          Order
          <Input name="sort_order" inputMode="numeric" defaultValue={String(c.sort_order)} id={`cat-sort-${key}`} />
        </label>
        <label className="flex flex-col gap-1 text-[13px] sm:col-span-3">
          Description
          <Textarea name="description" rows={2} defaultValue={c.description} className="min-h-0" id={`cat-desc-${key}`} />
        </label>
        <div className="flex flex-wrap items-center gap-4 sm:col-span-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_published" defaultChecked={c.is_published} className="h-4 w-4 accent-navy" /> Visible on the site
          </label>
          <SubmitButton size="sm">{c.id ? "Save" : "Add collection"}</SubmitButton>
          <StateMessage state={state} />
          {c.id != null && <span className="text-[13px] text-stone">{c.count ?? 0} artworks</span>}
        </div>
      </form>
      {c.id && <ConfirmAction action={deleteCategory} fields={{ id: c.id }} label="Delete collection" question={`Delete the “${c.name}” collection?`} confirmLabel="Delete" />}
    </div>
  );
}
