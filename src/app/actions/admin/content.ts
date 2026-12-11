"use server";

import { updateTag } from "next/cache";
import type { AdminState } from "@/components/admin/forms";
import { audit, removeArtworkFiles, requireAdmin, type AdminUser } from "@/lib/admin";
import {
  CONTENT_KEYS,
  MAX_POSTS,
  isPhotoSlot,
  isPostSection,
  isTextSlot,
  type PhotoOverride,
  type Post,
  type TextOverride,
} from "@/lib/site-sections";
import { createClient } from "@/lib/supabase/server";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
/** Uploaded site photos live in the public artworks bucket under site/ (page photos) or posts/ (write-ups). */
const UPLOAD_PATH = /^(site|posts)\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/;
const UUID = /^[0-9a-f-]{36}$/;

type Db = Awaited<ReturnType<typeof createClient>>;

async function readJson<T>(db: Db, key: string, fallback: T): Promise<T> {
  const { data } = await db.from("site_content").select("value").eq("key", key).maybeSingle();
  return (data?.value as T) ?? fallback;
}

async function writeJson(db: Db, admin: AdminUser, key: string, value: unknown) {
  const { error } = await db.from("site_content").upsert({ key, value, updated_by: admin.id });
  return error?.message ?? null;
}

async function removeFile(path?: string) {
  if (path && UPLOAD_PATH.test(path)) await removeArtworkFiles([path]);
}

/* -------------------------------- Site photos -------------------------------- */

type Photos = Record<string, PhotoOverride>;

/** Called by the browser after it uploads a replacement photo to storage. */
export async function replaceSitePhoto(input: { slot: string; path: string; alt: string }): Promise<AdminState> {
  const admin = await requireAdmin();
  if (!isPhotoSlot(input.slot) || !UPLOAD_PATH.test(input.path) || !input.path.startsWith("site/")) return { ok: false, message: "Unknown photo." };
  const db = await createClient();
  const photos = await readJson<Photos>(db, CONTENT_KEYS.photos, {});
  const old = photos[input.slot]?.path;
  photos[input.slot] = { path: input.path, alt: input.alt.trim().slice(0, 200) || undefined };
  const err = await writeJson(db, admin, CONTENT_KEYS.photos, photos);
  if (err) return { ok: false, message: err };
  if (old !== input.path) await removeFile(old);
  await audit(admin, "replace_photo", "site_content", input.slot);
  updateTag("catalog");
  return { ok: true, message: "Photo replaced. The site is updated." };
}

/** Form actions for a photo slot: save its description, hide/show it, or go back to the original. */
export async function updateSitePhoto(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const slot = str(form, "slot");
  const op = str(form, "op");
  if (!isPhotoSlot(slot)) return { ok: false, message: "Unknown photo." };
  const db = await createClient();
  const photos = await readJson<Photos>(db, CONTENT_KEYS.photos, {});
  const current = photos[slot] ?? {};
  let message: string;
  if (op === "alt") {
    const alt = str(form, "alt").slice(0, 200);
    photos[slot] = { ...current, alt: alt || undefined };
    message = "Description saved.";
  } else if (op === "hide") {
    photos[slot] = { ...current, hidden: true };
    message = "Photo removed from the site. You can put it back at any time.";
  } else if (op === "show") {
    photos[slot] = { ...current, hidden: false };
    message = "Photo is back on the site.";
  } else if (op === "reset") {
    delete photos[slot];
    message = "The original photo is back.";
  } else return { ok: false, message: "Unknown action." };
  const err = await writeJson(db, admin, CONTENT_KEYS.photos, photos);
  if (err) return { ok: false, message: err };
  if (op === "reset") await removeFile(current.path);
  await audit(admin, `photo_${op}`, "site_content", slot);
  updateTag("catalog");
  return { ok: true, message };
}

/* ------------------------------- Section texts ------------------------------- */

export async function saveSectionText(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const slot = str(form, "slot");
  if (!isTextSlot(slot)) return { ok: false, message: "Unknown section." };
  const title = str(form, "title");
  const body = str(form, "body");
  if (title.length > 120) return { ok: false, message: "Keep the heading under 120 characters." };
  if (body.length > 3000) return { ok: false, message: "Keep the text under 3,000 characters." };
  const db = await createClient();
  const texts = await readJson<Record<string, TextOverride>>(db, CONTENT_KEYS.texts, {});
  const hidden = form.get("hidden") === "on";
  if (!title && !body && !hidden) delete texts[slot];
  else texts[slot] = { title: title || undefined, body: body || undefined, hidden: hidden || undefined };
  const err = await writeJson(db, admin, CONTENT_KEYS.texts, texts);
  if (err) return { ok: false, message: err };
  await audit(admin, "update_text", "site_content", slot);
  updateTag("catalog");
  return { ok: true, message: hidden ? "Saved. The text is hidden on the site." : "Saved. The site is updated." };
}

/* --------------------------------- Write-ups --------------------------------- */

export interface PostInput {
  id?: string;
  section: string;
  title: string;
  body: string;
  image?: { path: string; alt: string; width: number; height: number } | null;
  linkLabel?: string;
  linkHref?: string;
  published: boolean;
}

export async function savePost(input: PostInput): Promise<AdminState & { id?: string }> {
  const admin = await requireAdmin();
  const title = input.title.trim();
  const body = input.body.trim();
  const linkLabel = input.linkLabel?.trim() ?? "";
  const linkHref = input.linkHref?.trim() ?? "";
  const errors: Record<string, string> = {};
  if (!isPostSection(input.section)) errors.section = "Choose where the write-up appears.";
  if (title.length < 2 || title.length > 120) errors.title = "Enter a heading (2–120 characters).";
  if (body.length > 4000) errors.body = "Keep the text under 4,000 characters.";
  if (linkHref && !/^(\/[^\s]*|https:\/\/[^\s]+)$/.test(linkHref)) errors.link = "Links must start with / (a page on this site) or https://";
  if (linkHref && !linkLabel) errors.link = "Add the button text for the link.";
  if (input.image && (!UPLOAD_PATH.test(input.image.path) || !input.image.path.startsWith("posts/"))) errors.image = "Upload the photo again.";
  if (Object.keys(errors).length) return { ok: false, errors, message: "Please fix the highlighted fields." };

  const db = await createClient();
  const posts = await readJson<Post[]>(db, CONTENT_KEYS.posts, []);
  const existing = input.id ? posts.find((p) => p.id === input.id) : undefined;
  if (input.id && !existing) return { ok: false, message: "This write-up no longer exists. Reload the page." };
  if (!existing && posts.length >= MAX_POSTS) return { ok: false, message: `You can have up to ${MAX_POSTS} write-ups. Remove an old one first.` };

  const post: Post = {
    id: existing?.id ?? crypto.randomUUID(),
    section: input.section as Post["section"],
    title,
    body,
    image: input.image ? { ...input.image, alt: input.image.alt.trim().slice(0, 200) || title } : undefined,
    link: linkHref ? { label: linkLabel.slice(0, 40), href: linkHref } : undefined,
    published: input.published,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
  const next = existing ? posts.map((p) => (p.id === post.id ? post : p)) : [...posts, post];
  const err = await writeJson(db, admin, CONTENT_KEYS.posts, next);
  if (err) return { ok: false, message: err };
  if (existing?.image?.path && existing.image.path !== post.image?.path) await removeFile(existing.image.path);
  await audit(admin, existing ? "update" : "create", "post", post.id, { title, section: post.section });
  updateTag("catalog");
  return { ok: true, id: post.id, message: post.published ? "Saved. It's on the site now." : "Saved as hidden. Tick “Show on the site” when it's ready." };
}

export async function deletePost(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  if (!UUID.test(id)) return { ok: false, message: "Unknown write-up." };
  const db = await createClient();
  const posts = await readJson<Post[]>(db, CONTENT_KEYS.posts, []);
  const post = posts.find((p) => p.id === id);
  if (!post) return { ok: true, message: "Already removed." };
  const err = await writeJson(
    db,
    admin,
    CONTENT_KEYS.posts,
    posts.filter((p) => p.id !== id),
  );
  if (err) return { ok: false, message: err };
  await removeFile(post.image?.path);
  await audit(admin, "delete", "post", id, { title: post.title });
  updateTag("catalog");
  return { ok: true, message: "Write-up removed." };
}

/** Moves a write-up up or down among the others in the same section. */
export async function movePost(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const dir = str(form, "dir") === "up" ? -1 : 1;
  const db = await createClient();
  const posts = await readJson<Post[]>(db, CONTENT_KEYS.posts, []);
  const i = posts.findIndex((p) => p.id === id);
  if (i < 0) return { ok: false, message: "Unknown write-up." };
  // Find the neighbour in the same section, skipping write-ups from other sections.
  let j = i + dir;
  while (j >= 0 && j < posts.length && posts[j].section !== posts[i].section) j += dir;
  if (j < 0 || j >= posts.length) return null;
  [posts[i], posts[j]] = [posts[j], posts[i]];
  const err = await writeJson(db, admin, CONTENT_KEYS.posts, posts);
  if (err) return { ok: false, message: err };
  updateTag("catalog");
  return null;
}
