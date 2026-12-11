/**
 * Everything on the public pages that admins can change from Admin → Website.
 * Shared by the site (to render) and the dashboard (to list and validate), so it has no server-only code.
 * Overrides are stored in the site_content table under the keys in CONTENT_KEYS.
 */

export const CONTENT_KEYS = { photos: "site.photos", texts: "site.texts", posts: "site.posts" } as const;

/* ------------------------------- Site photos ------------------------------- */

export interface PhotoSlot {
  label: string;
  page: string;
  /** Shape the photo is cropped to on the site, so the admin preview matches. */
  aspect: string;
  src: string;
  alt: string;
}

export const PHOTO_SLOTS = {
  "home.studio": { label: "Homepage: “The studio” section", page: "/", aspect: "aspect-square", src: "/media/commission-portrait.jpg", alt: "An artist painting a watercolour portrait at a work table" },
  "home.commission": { label: "Homepage: commissions band", page: "/", aspect: "aspect-[4/5]", src: "/media/commission-room.jpg", alt: "A large colourful painting hung above a wooden desk in a warmly lit room" },
  "home.lessons": { label: "Homepage: art lessons band", page: "/", aspect: "aspect-[4/3]", src: "/media/lessons-workshop.jpg", alt: "A workshop table laid out with palettes, paints, brushes and watercolour portraits" },
  "about.gallery": { label: "About page", page: "/about", aspect: "aspect-[4/3]", src: "/media/gallery-interior.jpg", alt: "Framed paintings hung on dark walls in a softly lit gallery" },
  "services.banner": { label: "Services page banner", page: "/services", aspect: "aspect-[12/5]", src: "/media/services-mural.jpg", alt: "An artist in blue gloves painting a large mural with a fine brush" },
  "lessons.aside": { label: "Lessons page: side photo", page: "/lessons", aspect: "aspect-[4/3]", src: "/media/studio-brushes.jpg", alt: "Paint brushes in jars beside a palette and tubes of paint" },
  "lessons.first": { label: "Lessons page: first large photo", page: "/lessons", aspect: "aspect-[4/5]", src: "/media/lessons-workshop.jpg", alt: "A workshop table laid out with palettes, paints, brushes and watercolour portraits" },
  "lessons.second": { label: "Lessons page: second large photo", page: "/lessons", aspect: "aspect-[4/5]", src: "/media/lessons-painted-hands.jpg", alt: "A young artist with hands covered in gold and green paint" },
  "commission.aside": { label: "Commission page: side photo", page: "/commission", aspect: "aspect-[4/5]", src: "/media/commission-portrait.jpg", alt: "An artist painting a watercolour portrait at a work table" },
} satisfies Record<string, PhotoSlot>;

export type PhotoSlotKey = keyof typeof PHOTO_SLOTS;
export const isPhotoSlot = (k: string): k is PhotoSlotKey => k in PHOTO_SLOTS;

/** What the admin saved for a slot. No entry means the original photo is used. */
export interface PhotoOverride {
  /** Storage path of an uploaded replacement (artworks bucket, under site/). */
  path?: string;
  alt?: string;
  hidden?: boolean;
}

/** A photo ready to render, or null when the admin hid it. */
export type SitePhoto = { src: string; alt: string } | null;

/* ------------------------------ Section texts ------------------------------ */

export interface TextSlot {
  label: string;
  page: string;
  title?: string;
  /** Paragraphs, separated by a blank line when edited. */
  body: string;
}

export const TEXT_SLOTS = {
  "home.studio": {
    label: "Homepage: “The studio” section",
    page: "/",
    title: "Made by hand in Awka",
    body: "Henry's Art is a working studio and gallery at De Patricks Plaza on Ziks Avenue. Paintings, pencil portraits and sculptures are made here, from first sketch to final finish, and the studio also offers printing and art lessons.\n\nEvery commission starts the same way: with the story you want the work to tell.",
  },
  "home.commission": {
    label: "Homepage: commissions band",
    page: "/",
    title: "Have a story to tell?",
    body: "A portrait of someone you love, a sculpture for your home or office, a painting for a special day. Tell Henry what you have in mind.",
  },
  "home.lessons": {
    label: "Homepage: art lessons band",
    page: "/",
    title: "Learn to draw, paint and sculpt",
    body: "Art lessons at the studio with a working artist. Register your interest and the studio will contact you with the next class details.",
  },
  "services.intro": { label: "Services page introduction", page: "/services", body: "From a single pencil portrait to a sculpture for a public space, every piece is made by hand at the studio in Awka." },
  "lessons.intro": {
    label: "Lessons page introduction",
    page: "/lessons",
    body: "Learn to draw, paint and sculpt with a working artist. Register your interest below and the studio will contact you with class dates, times and fees.",
  },
  "commission.intro": {
    label: "Commission page introduction",
    page: "/commission",
    body: "Tell Henry the story you want told. Share your idea, reference photos, size and budget, and the studio will reply with questions or a quote. There's no cost to ask.",
  },
} satisfies Record<string, TextSlot>;

export type TextSlotKey = keyof typeof TEXT_SLOTS;
export const isTextSlot = (k: string): k is TextSlotKey => k in TEXT_SLOTS;

export interface TextOverride {
  title?: string;
  body?: string;
  /** Hide the paragraph(s); the heading stays so the section still makes sense. */
  hidden?: boolean;
}

export interface SectionText {
  title: string;
  paragraphs: string[];
}

export const paragraphs = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/* -------------------------------- Write-ups -------------------------------- */

/** Page sections that can hold write-ups (posts). */
export const POST_SECTIONS = {
  home: { label: "Homepage: “From the studio” (after the studio introduction)", page: "/" },
  about: { label: "About page (below Henry's story)", page: "/about" },
  services: { label: "Services page (below the list of services)", page: "/services" },
  lessons: { label: "Lessons page (above the registration form)", page: "/lessons" },
  commission: { label: "Commission page (side column)", page: "/commission" },
} as const;

export type PostSection = keyof typeof POST_SECTIONS;
export const isPostSection = (k: string): k is PostSection => k in POST_SECTIONS;

export interface Post {
  id: string;
  section: PostSection;
  title: string;
  body: string;
  image?: { path: string; alt: string; width: number; height: number };
  link?: { label: string; href: string };
  published: boolean;
  createdAt: string;
}

export const MAX_POSTS = 60;
