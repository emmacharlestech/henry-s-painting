"use client";

import { useActionState, useState, useTransition } from "react";
import { deleteService, saveService } from "@/app/actions/admin/catalog";
import { addTeamMember, deleteZone, removeTeamMember, saveSettings, saveTestimonials, saveTextContent, saveZone } from "@/app/actions/admin/settings";
import { NIGERIAN_STATES } from "@/components/cart/checkout-form";
import { buttonClass } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/fields";
import { ConfirmAction, StateMessage, SubmitButton, type AdminState } from "./forms";

const label = "flex flex-col gap-1.5 text-sm font-medium";
const hint = "font-normal text-stone";

export function SettingsForm({ s }: { s: { contact_email: string; opening_hours: string; instagram_url: string; pickup_enabled: boolean; pickup_note: string } }) {
  const [state, action] = useActionState(saveSettings, null);
  return (
    <form action={action} className="grid gap-5 md:grid-cols-2">
      <label className={label}>
        Studio email <span className={hint}>Shown on the Contact page and used for order alerts</span>
        <Input name="contact_email" type="email" defaultValue={s.contact_email} />
      </label>
      <label className={label}>
        Opening hours <span className={hint}>e.g. Mon–Sat, 9am–6pm</span>
        <Input name="opening_hours" defaultValue={s.opening_hours} />
      </label>
      <label className={`${label} md:col-span-2`}>
        Instagram link <span className={hint}>The full address of the studio&apos;s Instagram page</span>
        <Input name="instagram_url" defaultValue={s.instagram_url} placeholder="https://www.instagram.com/…" />
      </label>
      <label className="flex items-center gap-2 text-sm md:col-span-2">
        <input type="checkbox" name="pickup_enabled" defaultChecked={s.pickup_enabled} className="h-4 w-4 accent-navy" /> Customers can collect orders from the studio for free
      </label>
      <label className={`${label} md:col-span-2`}>
        Collection instructions <span className={hint}>Shown at checkout when collection is on</span>
        <Input name="pickup_note" defaultValue={s.pickup_note} placeholder="Shop No. 20, De Patricks Plaza, Awka. Bring your order number." />
      </label>
      <div className="flex items-center gap-4 md:col-span-2">
        <SubmitButton size="sm">Save settings</SubmitButton>
        <StateMessage state={state} />
      </div>
    </form>
  );
}

export function ZoneForm({ z }: { z: { id?: string; name: string; states: string[]; fee: string; estimated_days: string; is_active: boolean } }) {
  const [state, action] = useActionState(saveZone, null);
  const [open, setOpen] = useState(!z.id);
  return (
    <div className="flex flex-col gap-3 border border-line bg-paper p-5">
      <form action={action} className="grid gap-4 md:grid-cols-3">
        {z.id && <input type="hidden" name="id" value={z.id} />}
        <label className={label}>
          Zone name
          <Input name="name" defaultValue={z.name} />
        </label>
        <label className={label}>
          Delivery fee (₦)
          <Input name="fee" inputMode="decimal" defaultValue={z.fee} />
        </label>
        <label className={label}>
          Delivery time <span className={hint}>optional</span>
          <Input name="estimated_days" defaultValue={z.estimated_days} placeholder="3–5 working days" />
        </label>
        <fieldset className="md:col-span-3">
          <legend className="text-sm font-medium">
            States ({z.states.length}){" "}
            <button type="button" onClick={() => setOpen((o) => !o)} className="ml-2 text-[13px] font-normal text-gold-deep underline underline-offset-4">
              {open ? "Hide" : "Change states"}
            </button>
          </legend>
          {!open && <p className="mt-1 text-[13px] text-stone">{z.states.join(", ")}</p>}
          <div className={open ? "mt-2 grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-6" : "hidden"}>
            {NIGERIAN_STATES.map((st) => (
              <label key={st} className="flex items-center gap-2 text-[13px]">
                <input type="checkbox" name="states" value={st} defaultChecked={z.states.includes(st)} className="h-3.5 w-3.5 accent-navy" /> {st}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-4 md:col-span-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_active" defaultChecked={z.is_active} className="h-4 w-4 accent-navy" /> Active (charged at checkout)
          </label>
          <SubmitButton size="sm">{z.id ? "Save zone" : "Add zone"}</SubmitButton>
          <StateMessage state={state} />
        </div>
      </form>
      {z.id && <ConfirmAction action={deleteZone} fields={{ id: z.id }} label="Delete zone" question={`Delete the “${z.name}” zone?`} confirmLabel="Delete" />}
    </div>
  );
}

export function TextContentForm({ contentKey, value, rows, placeholder, help }: { contentKey: string; value: string; rows: number; placeholder: string; help: string }) {
  const [state, action] = useActionState(saveTextContent, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="key" value={contentKey} />
      <p className="text-[13px] text-stone">{help}</p>
      <Textarea name="value" rows={rows} defaultValue={value} placeholder={placeholder} aria-label={help} />
      <div className="flex items-center gap-4">
        <SubmitButton size="sm">Save</SubmitButton>
        <StateMessage state={state} />
      </div>
    </form>
  );
}

type T = { quote: string; name: string; context: string };
export function TestimonialsEditor({ initial }: { initial: T[] }) {
  const [items, setItems] = useState<T[]>(initial);
  const [state, setState] = useState<AdminState>(null);
  const [pending, start] = useTransition();
  const set = (i: number, k: keyof T, v: string) => setItems((all) => all.map((t, j) => (j === i ? { ...t, [k]: v } : t)));
  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13px] text-stone">Only add real testimonials, with the customer&apos;s permission. The homepage section is hidden while this list is empty.</p>
      {items.map((t, i) => (
        <div key={i} className="grid gap-3 border border-line bg-ivory p-4 md:grid-cols-2">
          <label className={`${label} md:col-span-2`}>
            What they said
            <Textarea value={t.quote} onChange={(e) => set(i, "quote", e.target.value)} rows={3} className="min-h-0" />
          </label>
          <label className={label}>
            Name
            <Input value={t.name} onChange={(e) => set(i, "name", e.target.value)} />
          </label>
          <label className={label}>
            Context <span className={hint}>e.g. Commissioned a family portrait</span>
            <Input value={t.context} onChange={(e) => set(i, "context", e.target.value)} />
          </label>
          <button type="button" onClick={() => setItems((all) => all.filter((_, j) => j !== i))} className="self-start text-sm text-danger underline underline-offset-4">
            Remove
          </button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setItems((all) => [...all, { quote: "", name: "", context: "" }])} className={buttonClass("outline", "sm")}>
          Add testimonial
        </button>
        <button type="button" disabled={pending} onClick={() => start(async () => setState(await saveTestimonials(items)))} className={buttonClass("primary", "sm")}>
          {pending ? "Saving…" : "Save testimonials"}
        </button>
        <StateMessage state={state} />
      </div>
    </div>
  );
}

export function ServiceForm({ s }: { s: { id?: string; name: string; summary: string; details: string[]; cta_label: string; cta_href: string; is_published: boolean } }) {
  const [state, action] = useActionState(saveService, null);
  return (
    <div className="flex flex-col gap-3 border border-line bg-paper p-5">
    <form action={action} className="grid gap-3 md:grid-cols-2">
      {s.id && <input type="hidden" name="id" value={s.id} />}
      <label className={label}>
        Name
        <Input name="name" defaultValue={s.name} />
      </label>
      <label className={label}>
        Summary
        <Input name="summary" defaultValue={s.summary} />
      </label>
      <label className={`${label} md:col-span-2`}>
        Points <span className={hint}>One per line</span>
        <Textarea name="details" rows={3} defaultValue={s.details.join("\n")} className="min-h-0" />
      </label>
      <label className={label}>
        Button text
        <Input name="cta_label" defaultValue={s.cta_label} />
      </label>
      <label className={label}>
        Button link <span className={hint}>A page on this site, e.g. /commission</span>
        <Input name="cta_href" defaultValue={s.cta_href} />
      </label>
      <div className="flex flex-wrap items-center gap-4 md:col-span-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_published" defaultChecked={s.is_published} className="h-4 w-4 accent-navy" /> Shown on the site
        </label>
        <SubmitButton size="sm">{s.id ? "Save" : "Add service"}</SubmitButton>
        <StateMessage state={state} />
      </div>
    </form>
    {s.id && <ConfirmAction action={deleteService} fields={{ id: s.id }} label="Delete this service" question={`Delete “${s.name}” from the site? To keep it but hide it, untick “Shown on the site” instead.`} confirmLabel="Delete service" />}
    </div>
  );
}

export function AddTeamMemberForm() {
  const [state, action] = useActionState(addTeamMember, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
        <label className={label}>
          Their email <span className={hint}>They must have registered on the site first</span>
          <Input name="email" type="email" />
        </label>
        <label className={label}>
          Role
          <Select name="role" defaultValue="admin">
            <option value="admin">Admin</option>
            <option value="owner">Owner</option>
          </Select>
        </label>
        <SubmitButton size="sm">Give access</SubmitButton>
      </div>
      <StateMessage state={state} />
    </form>
  );
}

export function RemoveTeamMember({ id, name }: { id: string; name: string }) {
  return <ConfirmAction action={removeTeamMember} fields={{ id }} label="Remove access" question={`Remove admin access for ${name}? Their customer account stays.`} confirmLabel="Remove access" />;
}
