import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { backendEnabled, publicStorageUrl } from "./env";
import {
  CONTENT_KEYS,
  PHOTO_SLOTS,
  TEXT_SLOTS,
  paragraphs,
  type PhotoOverride,
  type PhotoSlotKey,
  type Post,
  type PostSection,
  type SectionText,
  type SitePhoto,
  type TextOverride,
  type TextSlot,
  type TextSlotKey,
} from "./site-sections";
import { createPublicClient } from "./supabase/public";

/** Defaults used until admins write their own (and in preview mode). Facts only from the flyer. */
export const DEFAULT_HOME_INTRO =
  "Original paintings, pencil portraits and sculpture by Henry, made in his studio on Ziks Avenue. Choose a finished piece from the collection, or commission one that tells your own story.";

export const DEFAULT_ABOUT = [
  "Henry's Art is the studio and gallery of the artist Henry, at Shop No. 20, De Patricks Plaza on Ziks Avenue in Awka, Anambra State.",
  "The studio works across painting, pencil drawing and sculpture, from realist portraits to sculpted masks and relief work. It also offers printing and teaches art to children, teens and adults.",
  "Most pieces begin as a conversation. Whether you are buying from the collection or commissioning something new, Henry starts with the story behind it.",
];

export interface Testimonial {
  quote: string;
  name: string;
  context?: string;
}

export interface SiteContent {
  homeIntro: string;
  about: string[];
  testimonials: Testimonial[];
  contactEmail: string | null;
  openingHours: string | null;
  instagramUrl: string | null;
}

export interface Lesson {
  slug: string;
  name: string;
  audience: string | null;
  description: string | null;
  schedule: string | null;
  feeKobo: number | null;
}

export async function getSiteContent(): Promise<SiteContent> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const base: SiteContent = { homeIntro: DEFAULT_HOME_INTRO, about: DEFAULT_ABOUT, testimonials: [], contactEmail: null, openingHours: null, instagramUrl: null };
  if (!backendEnabled) return base;
  const db = createPublicClient();
  const [{ data: rows }, { data: s }] = await Promise.all([
    db.from("site_content").select("key, value").in("key", ["home.intro", "about.body", "testimonials"]),
    db.from("site_settings").select("contact_email, opening_hours, instagram_url").maybeSingle(),
  ]);
  const get = (k: string) => rows?.find((r) => r.key === k)?.value;
  const intro = get("home.intro");
  const about = get("about.body");
  const t = get("testimonials");
  return {
    homeIntro: typeof intro === "string" && intro.trim() ? intro.trim() : DEFAULT_HOME_INTRO,
    about: typeof about === "string" && about.trim() ? about.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) : DEFAULT_ABOUT,
    testimonials: Array.isArray(t) ? (t as Testimonial[]).filter((x) => x?.quote && x?.name) : [],
    contactEmail: s?.contact_email ?? null,
    openingHours: s?.opening_hours ?? null,
    instagramUrl: s?.instagram_url ?? null,
  };
}

export async function getOpenLessons(): Promise<Lesson[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  if (!backendEnabled) return [];
  const { data } = await createPublicClient().from("lessons").select("slug, name, audience, description, schedule, fee_kobo").eq("is_open", true).order("sort_order");
  return (data ?? []).map((l) => ({ slug: l.slug, name: l.name, audience: l.audience, description: l.description, schedule: l.schedule, feeKobo: l.fee_kobo != null ? Number(l.fee_kobo) : null }));
}

/* ---------------- Editable photos, section texts and write-ups ---------------- */

export interface PageContent {
  photo: (slot: PhotoSlotKey) => SitePhoto;
  text: (slot: TextSlotKey) => SectionText;
  posts: (section: PostSection) => PublicPost[];
}

export interface PublicPost {
  id: string;
  title: string;
  paragraphs: string[];
  image?: { src: string; alt: string; width: number; height: number };
  link?: { label: string; href: string };
}

interface PageContentData {
  photos: Partial<Record<PhotoSlotKey, PhotoOverride>>;
  texts: Partial<Record<TextSlotKey, TextOverride>>;
  posts: Post[];
}

async function loadPageContent(): Promise<PageContentData> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  if (!backendEnabled) return { photos: {}, texts: {}, posts: [] };
  const { data } = await createPublicClient().from("site_content").select("key, value").in("key", Object.values(CONTENT_KEYS));
  const get = (k: string) => data?.find((r) => r.key === k)?.value;
  const obj = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  const posts = get(CONTENT_KEYS.posts);
  return {
    photos: obj(get(CONTENT_KEYS.photos)) as PageContentData["photos"],
    texts: obj(get(CONTENT_KEYS.texts)) as PageContentData["texts"],
    posts: Array.isArray(posts) ? (posts as Post[]).filter((p) => p?.published && p.title) : [],
  };
}

/** Site photos, section texts and write-ups with the admin's changes applied over the defaults. */
export async function getPageContent(): Promise<PageContent> {
  const data = await loadPageContent();
  return {
    photo(slot) {
      const base = PHOTO_SLOTS[slot];
      const o = data.photos[slot];
      if (o?.hidden) return null;
      return { src: o?.path ? publicStorageUrl(o.path) : base.src, alt: o?.alt?.trim() || base.alt };
    },
    text(slot) {
      const base: TextSlot = TEXT_SLOTS[slot];
      const o = data.texts[slot];
      return {
        title: o?.title?.trim() || base.title || "",
        paragraphs: o?.hidden ? [] : paragraphs(o?.body?.trim() || base.body),
      };
    },
    posts(section) {
      return data.posts
        .filter((p) => p.section === section)
        .map((p) => ({
          id: p.id,
          title: p.title,
          paragraphs: paragraphs(p.body ?? ""),
          image: p.image?.path ? { src: publicStorageUrl(p.image.path), alt: p.image.alt, width: p.image.width || 1200, height: p.image.height || 900 } : undefined,
          link: p.link?.href ? p.link : undefined,
        }));
    },
  };
}
