"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useActionState, useRef, useState, useTransition } from "react";
import { deletePost, movePost, replaceSitePhoto, savePost, saveSectionText, updateSitePhoto } from "@/app/actions/admin/content";
import { buttonClass } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/fields";
import { UploadIcon } from "@/components/ui/icons";
import { ARTWORK_BUCKET, publicStorageUrl } from "@/lib/env";
import { cn } from "@/lib/format";
import { POST_SECTIONS, type PostSection } from "@/lib/site-sections";
import { createClient } from "@/lib/supabase/browser";
import { ConfirmAction, StateMessage, SubmitButton, type AdminState } from "./forms";

const label = "flex flex-col gap-1.5 text-sm font-medium";
const hint = "font-normal text-stone";
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX = 10 * 1024 * 1024;

/** Uploads a photo from the browser to the public artworks bucket (storage policy: admins only). */
async function uploadPhoto(file: File, folder: "site" | "posts") {
  if (!TYPES.includes(file.type) || file.size > MAX) throw new Error(`“${file.name}” isn't a JPG, PNG, WebP or AVIF under 10 MB.`);
  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await createClient().storage.from(ARTWORK_BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  let width = 0;
  let height = 0;
  try {
    const bmp = await createImageBitmap(file);
    width = bmp.width;
    height = bmp.height;
    bmp.close();
  } catch {}
  return { path, width, height };
}

function UploadButton({ onFile, busy, children }: { onFile: (f: File) => void; busy: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onFile(f);
        }}
      />
      <button type="button" disabled={busy} onClick={() => ref.current?.click()} className={buttonClass("outline", "sm")}>
        <UploadIcon size={16} /> {busy ? "Uploading…" : children}
      </button>
    </>
  );
}

/* --------------------------------- Site photos --------------------------------- */

export interface PhotoSlotView {
  slot: string;
  label: string;
  page: string;
  aspect: string;
  src: string;
  alt: string;
  custom: boolean;
  hidden: boolean;
}

export function PhotoSlotCard({ p }: { p: PhotoSlotView }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [altState, altAction] = useActionState(updateSitePhoto, null);
  const [opState, opAction] = useActionState(updateSitePhoto, null);

  async function replace(file: File) {
    setBusy(true);
    setError(null);
    try {
      const { path } = await uploadPhoto(file, "site");
      const res = await replaceSitePhoto({ slot: p.slot, path, alt: p.alt });
      if (!res?.ok) throw new Error(res?.message ?? "Couldn't save the photo.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-card border border-line bg-paper p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-medium text-navy">{p.label}</h3>
          <a href={p.page} target="_blank" rel="noopener noreferrer" className="text-[12px] text-stone underline underline-offset-4">
            View page
          </a>
        </div>
        {p.hidden ? <span className="rounded-full bg-danger/10 px-2 py-0.5 text-[12px] text-danger">Removed</span> : p.custom ? <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[12px] text-navy">Your photo</span> : null}
      </div>
      <div className={cn("relative max-h-64 overflow-hidden rounded-md bg-ivory ring-1 ring-line", p.aspect, p.hidden && "opacity-40 grayscale")}>
        <Image src={p.src} alt={p.alt} fill sizes="(min-width: 1280px) 25vw, (min-width: 768px) 45vw, 90vw" className="object-cover" />
      </div>
      <form action={altAction} className="flex flex-col gap-2">
        <input type="hidden" name="slot" value={p.slot} />
        <input type="hidden" name="op" value="alt" />
        <label className={label}>
          Description <span className={hint}>What the photo shows, read aloud to blind visitors and used by Google</span>
          <Input name="alt" defaultValue={p.alt} maxLength={200} />
        </label>
        <div className="flex items-center gap-3">
          <SubmitButton size="sm" variant="outline">
            Save description
          </SubmitButton>
          <StateMessage state={altState} />
        </div>
      </form>
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <UploadButton onFile={replace} busy={busy}>
          Replace photo
        </UploadButton>
        <form action={opAction} className="flex flex-wrap gap-2">
          <input type="hidden" name="slot" value={p.slot} />
          {p.hidden ? (
            <button name="op" value="show" className={buttonClass("outline", "sm")}>
              Put back on site
            </button>
          ) : (
            <button name="op" value="hide" className="px-2 text-sm text-danger underline underline-offset-4">
              Remove from site
            </button>
          )}
          {(p.custom || p.hidden) && (
            <button name="op" value="reset" className="px-2 text-sm text-stone underline underline-offset-4">
              Use original photo
            </button>
          )}
        </form>
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <StateMessage state={opState} />
    </li>
  );
}

/* -------------------------------- Section texts -------------------------------- */

export function SectionTextForm({ t }: { t: { slot: string; label: string; page: string; defaultTitle?: string; defaultBody: string; title: string; body: string; hidden: boolean } }) {
  const [state, action] = useActionState(saveSectionText, null);
  return (
    <form action={action} className="flex flex-col gap-3 rounded-card border border-line bg-paper p-5">
      <input type="hidden" name="slot" value={t.slot} />
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-medium text-navy">{t.label}</h3>
        <a href={t.page} target="_blank" rel="noopener noreferrer" className="text-[12px] text-stone underline underline-offset-4">
          View page
        </a>
      </div>
      {t.defaultTitle !== undefined && (
        <label className={label}>
          Heading
          <Input name="title" defaultValue={t.title} placeholder={t.defaultTitle} maxLength={120} />
        </label>
      )}
      <label className={label}>
        Text <span className={hint}>Separate paragraphs with a blank line. Leave empty to use the original text shown in grey.</span>
        <Textarea name="body" rows={4} defaultValue={t.body} placeholder={t.defaultBody} />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="hidden" defaultChecked={t.hidden} className="h-4 w-4 accent-navy" /> Remove this text from the site
        </label>
        <SubmitButton size="sm">Save</SubmitButton>
        <StateMessage state={state} />
      </div>
    </form>
  );
}

/* ---------------------------------- Write-ups ---------------------------------- */

export interface PostView {
  id: string;
  section: PostSection;
  title: string;
  body: string;
  image?: { path: string; alt: string; width: number; height: number };
  linkLabel: string;
  linkHref: string;
  published: boolean;
}

export function PostEditor({ post, defaultSection, onDone }: { post?: PostView; defaultSection?: PostSection; onDone?: (message?: string) => void }) {
  const router = useRouter();
  const [image, setImage] = useState(post?.image ?? null);
  const [uploading, setUploading] = useState(false);
  const [state, setState] = useState<AdminState>(null);
  const [pending, start] = useTransition();
  const errors = state?.errors ?? {};

  async function addImage(file: File) {
    setUploading(true);
    setState(null);
    try {
      const { path, width, height } = await uploadPhoto(file, "posts");
      setImage({ path, width, height, alt: image?.alt ?? "" });
    } catch (e) {
      setState({ ok: false, message: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setUploading(false);
    }
  }

  function submit(form: FormData) {
    start(async () => {
      const res = await savePost({
        id: post?.id,
        section: String(form.get("section")),
        title: String(form.get("title") ?? ""),
        body: String(form.get("body") ?? ""),
        image: image ? { ...image, alt: String(form.get("image_alt") ?? "") } : null,
        linkLabel: String(form.get("link_label") ?? ""),
        linkHref: String(form.get("link_href") ?? ""),
        published: form.get("published") === "on",
      });
      setState(res);
      if (res?.ok) {
        router.refresh();
        onDone?.(res.message);
      }
    });
  }

  return (
    <form action={submit} className="grid gap-4 md:grid-cols-2" noValidate>
      <label className={`${label} md:col-span-2`}>
        Where it appears
        <Select name="section" defaultValue={post?.section ?? defaultSection ?? "home"} aria-invalid={Boolean(errors.section)}>
          {Object.entries(POST_SECTIONS).map(([k, s]) => (
            <option key={k} value={k}>
              {s.label}
            </option>
          ))}
        </Select>
      </label>
      <label className={`${label} md:col-span-2`}>
        Heading
        <Input name="title" defaultValue={post?.title} maxLength={120} aria-invalid={Boolean(errors.title)} placeholder="e.g. New pieces for the Christmas season" />
        {errors.title && <span className="text-[13px] font-normal text-danger">{errors.title}</span>}
      </label>
      <label className={`${label} md:col-span-2`}>
        Write-up <span className={hint}>Separate paragraphs with a blank line</span>
        <Textarea name="body" rows={6} defaultValue={post?.body} aria-invalid={Boolean(errors.body)} />
        {errors.body && <span className="text-[13px] font-normal text-danger">{errors.body}</span>}
      </label>

      <div className="flex flex-col gap-3 md:col-span-2">
        <span className="text-sm font-medium">
          Photo <span className={hint}>optional</span>
        </span>
        {image ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="relative aspect-[4/3] w-48 shrink-0 overflow-hidden rounded-md ring-1 ring-line">
              <Image src={publicStorageUrl(image.path)} alt="" fill sizes="192px" className="object-cover" />
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <label className={label}>
                Photo description <span className={hint}>What the photo shows</span>
                <Input name="image_alt" defaultValue={image.alt} maxLength={200} />
              </label>
              <div className="flex flex-wrap gap-2">
                <UploadButton onFile={addImage} busy={uploading}>
                  Change photo
                </UploadButton>
                <button type="button" onClick={() => setImage(null)} className="px-2 text-sm text-danger underline underline-offset-4">
                  Remove photo
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="self-start">
            <UploadButton onFile={addImage} busy={uploading}>
              Add a photo
            </UploadButton>
          </div>
        )}
        {errors.image && <span className="text-[13px] text-danger">{errors.image}</span>}
      </div>

      <label className={label}>
        Button text <span className={hint}>optional</span>
        <Input name="link_label" defaultValue={post?.linkLabel} maxLength={40} placeholder="e.g. See the collection" />
      </label>
      <label className={label}>
        Button link <span className={hint}>A page like /shop, or a full https:// link</span>
        <Input name="link_href" defaultValue={post?.linkHref} placeholder="/shop" aria-invalid={Boolean(errors.link)} />
        {errors.link && <span className="text-[13px] font-normal text-danger">{errors.link}</span>}
      </label>

      <div className="flex flex-wrap items-center gap-4 md:col-span-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="published" defaultChecked={post?.published ?? true} className="h-4 w-4 accent-navy" /> Show on the site
        </label>
        <button type="submit" disabled={pending || uploading} className={buttonClass("primary", "sm")}>
          {pending ? "Saving…" : post ? "Save changes" : "Add write-up"}
        </button>
        {onDone && (
          <button type="button" onClick={() => onDone()} className={buttonClass("outline", "sm")}>
            Cancel
          </button>
        )}
        <StateMessage state={state} />
      </div>
    </form>
  );
}

export function NewPost({ defaultSection }: { defaultSection?: PostSection }) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(0);
  const [notice, setNotice] = useState<string | undefined>();
  if (!open)
    return (
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => {
            setNotice(undefined);
            setOpen(true);
          }}
          className={buttonClass("primary", "sm")}
        >
          Add a write-up
        </button>
        <StateMessage state={notice ? { ok: true, message: notice } : null} />
      </div>
    );
  return (
    <div className="rounded-card border border-navy/30 bg-paper p-5">
      <h3 className="mb-4 font-serif text-xl text-navy">New write-up</h3>
      <PostEditor
        key={key}
        defaultSection={defaultSection}
        onDone={(message) => {
          setNotice(message);
          setOpen(false);
          setKey((k) => k + 1);
        }}
      />
    </div>
  );
}

export function PostItem({ post, first, last }: { post: PostView; first: boolean; last: boolean }) {
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState<string | undefined>();
  const [, moveAction, moving] = useActionState(movePost, null);
  if (editing)
    return (
      <li className="rounded-card border border-navy/30 bg-paper p-5">
        <PostEditor
          post={post}
          onDone={(message) => {
            setNotice(message);
            setEditing(false);
          }}
        />
      </li>
    );
  return (
    <li className="flex flex-col gap-3 rounded-card border border-line bg-paper p-4 sm:flex-row sm:items-start">
      {post.image && (
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-md ring-1 ring-line sm:w-36">
          <Image src={publicStorageUrl(post.image.path)} alt="" fill sizes="144px" className="object-cover" />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-medium text-navy">{post.title}</h3>
          {!post.published && <span className="rounded-full bg-line px-2 py-0.5 text-[12px] text-stone">Hidden</span>}
        </div>
        <p className="line-clamp-2 text-sm text-stone">{post.body || "No text, heading only."}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" onClick={() => setEditing(true)} className="text-sm text-gold-deep underline underline-offset-4">
            Edit
          </button>
          <form action={moveAction} className="flex gap-1">
            <input type="hidden" name="id" value={post.id} />
            <button name="dir" value="up" disabled={first || moving} aria-label={`Move “${post.title}” up`} className="rounded border border-line px-2 text-sm disabled:opacity-30">
              ↑
            </button>
            <button name="dir" value="down" disabled={last || moving} aria-label={`Move “${post.title}” down`} className="rounded border border-line px-2 text-sm disabled:opacity-30">
              ↓
            </button>
          </form>
          <StateMessage state={notice ? { ok: true, message: notice } : null} />
          <ConfirmAction action={deletePost} fields={{ id: post.id }} label="Remove" question={`Remove “${post.title}” from the site? Its photo is deleted too.`} confirmLabel="Remove write-up" />
        </div>
      </div>
    </li>
  );
}
