/**
 * Public environment values (safe in the browser).
 * Supabase's newer "publishable" key replaces the legacy "anon" key; either works.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/**
 * True once Supabase is configured. Until then the site runs in preview mode:
 * sample catalogue, and forms that send to WhatsApp.
 */
export const backendEnabled = Boolean(supabaseUrl && supabasePublishableKey);

export const ARTWORK_BUCKET = "artworks";
export const COMMISSION_BUCKET = "commission-references";

export function publicStorageUrl(path: string) {
  return `${supabaseUrl}/storage/v1/object/public/${ARTWORK_BUCKET}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}
