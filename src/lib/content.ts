import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { backendEnabled } from "./env";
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
