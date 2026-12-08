"use client";

import { useActionState, useId, useState } from "react";
import { saveArtwork } from "@/app/actions/admin/artworks";
import { Field, Input, Select, Textarea } from "@/components/ui/fields";
import { slugifyClient } from "./slug";
import { StateMessage, SubmitButton } from "./forms";

export interface ArtworkFormValues {
  id?: string;
  title: string;
  slug: string;
  category_id: string | null;
  kind: "original" | "print";
  medium: string;
  dimensions: string;
  year: string;
  price: string;
  stock: string;
  availability: "available" | "reserved" | "sold";
  description: string;
  story: string;
  is_featured: boolean;
  is_published: boolean;
}

export function ArtworkForm({ values, categories, hasImages }: { values: ArtworkFormValues; categories: { id: string; name: string }[]; hasImages: boolean }) {
  const p = useId();
  const [state, action] = useActionState(saveArtwork, null);
  const [title, setTitle] = useState(values.title);
  const [slug, setSlug] = useState(values.slug);
  const [slugEdited, setSlugEdited] = useState(Boolean(values.id));
  const [kind, setKind] = useState(values.kind);
  const e = state?.errors ?? {};
  const id = (k: string) => `${p}-${k}`;

  return (
    <form action={action} noValidate className="flex flex-col gap-8">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <div className="grid gap-6 md:grid-cols-2">
        <Field id={id("title")} label="Title" required error={e.title} className="md:col-span-2">
          <Input
            id={id("title")}
            name="title"
            value={title}
            onChange={(ev) => {
              setTitle(ev.target.value);
              if (!slugEdited) setSlug(slugifyClient(ev.target.value));
            }}
            aria-invalid={!!e.title}
          />
        </Field>
        <Field id={id("slug")} label="Web address name" required hint={`henrysart…/artwork/${slug || "…"}`} error={e.slug}>
          <Input
            id={id("slug")}
            name="slug"
            value={slug}
            onChange={(ev) => {
              setSlugEdited(true);
              setSlug(slugifyClient(ev.target.value));
            }}
            aria-invalid={!!e.slug}
          />
        </Field>
        <Field id={id("category")} label="Collection">
          <Select id={id("category")} name="category_id" defaultValue={values.category_id ?? ""}>
            <option value="">No collection</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field id={id("kind")} label="Type" required>
          <Select id={id("kind")} name="kind" value={kind} onChange={(ev) => setKind(ev.target.value as "original" | "print")}>
            <option value="original">Original (one of a kind)</option>
            <option value="print">Print (several copies)</option>
          </Select>
        </Field>
        <Field id={id("price")} label="Price (₦)" required error={e.price}>
          <Input id={id("price")} name="price" inputMode="decimal" defaultValue={values.price} placeholder="150000" aria-invalid={!!e.price} />
        </Field>
        {kind === "print" && (
          <Field id={id("stock")} label="Copies in stock" required error={e.stock}>
            <Input id={id("stock")} name="stock" inputMode="numeric" defaultValue={values.stock} aria-invalid={!!e.stock} />
          </Field>
        )}
        <Field id={id("availability")} label="Availability" required hint="Reserved and sold are normally set automatically by checkout.">
          <Select id={id("availability")} name="availability" defaultValue={values.availability}>
            <option value="available">Available</option>
            <option value="reserved">Reserved</option>
            <option value="sold">Sold</option>
          </Select>
        </Field>
        <Field id={id("medium")} label="Medium" hint="e.g. Oil on canvas">
          <Input id={id("medium")} name="medium" defaultValue={values.medium} maxLength={120} />
        </Field>
        <Field id={id("dimensions")} label="Size" hint="e.g. 24 × 36 in">
          <Input id={id("dimensions")} name="dimensions" defaultValue={values.dimensions} maxLength={80} />
        </Field>
        <Field id={id("year")} label="Year" error={e.year}>
          <Input id={id("year")} name="year" inputMode="numeric" defaultValue={values.year} aria-invalid={!!e.year} />
        </Field>
        <Field id={id("description")} label="Description" hint="Shown on the artwork page and to search engines." error={e.description} className="md:col-span-2">
          <Textarea id={id("description")} name="description" rows={4} defaultValue={values.description} maxLength={2000} />
        </Field>
        <Field id={id("story")} label="The story behind it" hint="Optional: what inspired the piece." className="md:col-span-2">
          <Textarea id={id("story")} name="story" rows={4} defaultValue={values.story} maxLength={5000} />
        </Field>
      </div>

      <fieldset className="flex flex-col gap-3 border-t border-line pt-6">
        <legend className="sr-only">Visibility</legend>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="is_featured" defaultChecked={values.is_featured} className="mt-0.5 h-4 w-4 accent-navy" />
          <span>
            <strong className="font-medium">Featured</strong> on the homepage
          </span>
        </label>
        {values.id && (
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="is_published" defaultChecked={values.is_published} className="mt-0.5 h-4 w-4 accent-navy" />
            <span>
              <strong className="font-medium">Published</strong>: visible in the shop{!hasImages && " (add a photo first)"}
            </span>
          </label>
        )}
      </fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton>{values.id ? "Save changes" : "Create and add photos"}</SubmitButton>
        <StateMessage state={state} />
      </div>
    </form>
  );
}
