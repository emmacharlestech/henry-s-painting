"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { addArtworkImage, deleteImage, moveImage, updateImageAlt } from "@/app/actions/admin/artworks";
import { Input } from "@/components/ui/fields";
import { UploadIcon } from "@/components/ui/icons";
import { ARTWORK_BUCKET, publicStorageUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/browser";
import { ConfirmAction, StateMessage, SubmitButton, type AdminState } from "./forms";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX = 10 * 1024 * 1024;

export interface AdminImage {
  id: string;
  storage_path: string;
  alt_text: string;
}

async function dimensions(file: File) {
  try {
    const bmp = await createImageBitmap(file);
    const d = { width: bmp.width, height: bmp.height };
    bmp.close();
    return d;
  } catch {
    return { width: 0, height: 0 };
  }
}

/** Uploads straight from the browser to the public artworks bucket (storage policy: admins only). */
export function ImageManager({ artworkId, title, images }: { artworkId: string; title: string; images: AdminImage[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = Array.from(files);
    const bad = list.find((f) => !TYPES.includes(f.type) || f.size > MAX);
    if (bad) return setError(`“${bad.name}” isn't a JPG, PNG, WebP or AVIF under 10 MB.`);
    const supabase = createClient();
    for (const [i, file] of list.entries()) {
      setBusy(`Uploading ${i + 1} of ${list.length}…`);
      const ext = file.type.split("/")[1].replace("jpeg", "jpg");
      const path = `${artworkId}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from(ARTWORK_BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (upErr) {
        setError(`Upload failed: ${upErr.message}`);
        break;
      }
      const { width, height } = await dimensions(file);
      const res = await addArtworkImage({ artworkId, path, alt: `${title}${list.length > 1 ? ` (view ${images.length + i + 1})` : ""}`, width, height });
      if (!res?.ok) {
        setError(res?.message ?? "Couldn't save the photo.");
        break;
      }
    }
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      {images.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {images.map((img, i) => (
            <li key={img.id} className="flex flex-col gap-3 rounded-card border border-line bg-ivory p-3">
              <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-paper">
                <Image src={publicStorageUrl(img.storage_path)} alt={img.alt_text} fill sizes="(min-width: 1280px) 20vw, 45vw" className="object-contain" />
                {i === 0 && <span className="absolute top-2 left-2 rounded-sm bg-navy px-2 py-0.5 text-[11px] text-ivory">Main photo</span>}
              </div>
              <AltForm id={img.id} alt={img.alt_text} />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1">
                  <MoveButton id={img.id} dir="up" disabled={i === 0} />
                  <MoveButton id={img.id} dir="down" disabled={i === images.length - 1} />
                </div>
                <ConfirmAction action={deleteImage} fields={{ id: img.id }} label="Remove" question="Remove this photo from the artwork?" confirmLabel="Remove photo" />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-stone">No photos yet. Add at least one before publishing. The first photo is the main one.</p>
      )}

      <label className="flex cursor-pointer flex-col items-center gap-2 border border-dashed border-stone/40 bg-ivory px-6 py-8 text-center text-sm text-stone hover:border-navy">
        <UploadIcon className="text-navy" />
        <span>
          <span className="text-navy underline underline-offset-4">{busy ?? "Add photos"}</span>
        </span>
        <span className="text-[12px]">JPG, PNG, WebP or AVIF, up to 10 MB each. Use the highest quality you have.</span>
        <input type="file" accept={TYPES.join(",")} multiple disabled={!!busy} className="sr-only" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
      </label>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}

function AltForm({ id, alt }: { id: string; alt: string }) {
  const [state, action] = useActionState(updateImageAlt, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <label htmlFor={`alt-${id}`} className="text-[12px] text-stone">
        Description for screen readers and Google
      </label>
      <div className="flex gap-2">
        <Input id={`alt-${id}`} name="alt" defaultValue={alt} maxLength={200} className="h-9 text-sm" />
        <SubmitButton size="sm" variant="outline" pendingText="…">
          Save
        </SubmitButton>
      </div>
      <StateMessage state={state} />
    </form>
  );
}

function MoveButton({ id, dir, disabled }: { id: string; dir: "up" | "down"; disabled: boolean }) {
  const router = useRouter();
  const [, action] = useActionState(async (prev: AdminState, form: FormData) => {
    const r = await moveImage(prev, form);
    router.refresh();
    return r;
  }, null);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="dir" value={dir} />
      <button type="submit" disabled={disabled} aria-label={dir === "up" ? "Move earlier" : "Move later"} className="h-8 w-8 border border-line bg-paper text-sm disabled:opacity-30">
        {dir === "up" ? "←" : "→"}
      </button>
    </form>
  );
}
