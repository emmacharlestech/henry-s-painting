import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import * as sample from "@/data/catalog";
import { backendEnabled, publicStorageUrl } from "./env";
import { createPublicClient } from "./supabase/public";
import type { Artwork, ArtworkFilters, Category, Service } from "./types";

/**
 * Catalogue access layer. Every page reads data through these functions.
 * With Supabase configured they query published rows (RLS enforces this too);
 * otherwise they return the Phase 3 sample catalogue.
 * Results are cached and tagged "catalog" so admin edits can refresh them (Phase 6).
 */

const ARTWORK_SELECT =
  "slug, title, kind, medium, dimensions, year, description, price_kobo, stock, availability, is_featured, published_at, created_at, category:categories(slug), images:artwork_images(storage_path, alt_text, width, height, sort_order)";

type ArtworkRow = {
  slug: string;
  title: string;
  kind: "original" | "print";
  medium: string | null;
  dimensions: string | null;
  year: number | null;
  description: string | null;
  price_kobo: number;
  stock: number;
  availability: "available" | "reserved" | "sold";
  is_featured: boolean;
  published_at: string | null;
  created_at: string;
  category: { slug: string } | { slug: string }[] | null;
  images: { storage_path: string; alt_text: string; width: number | null; height: number | null; sort_order: number }[] | null;
};

function toArtwork(r: ArtworkRow): Artwork {
  const category = Array.isArray(r.category) ? r.category[0] : r.category;
  const images = [...(r.images ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((i) => ({ src: publicStorageUrl(i.storage_path), alt: i.alt_text, width: i.width ?? 1200, height: i.height ?? 1500 }));
  return {
    slug: r.slug,
    title: r.title,
    categorySlug: category?.slug ?? "",
    kind: r.kind,
    medium: r.medium ?? "",
    dimensions: r.dimensions ?? "On request",
    year: r.year,
    priceKobo: Number(r.price_kobo),
    stock: r.stock,
    status: r.availability,
    featured: r.is_featured,
    description: r.description ?? "",
    images: images.length ? images : [{ src: "/placeholder-artwork.svg", alt: `${r.title} (photo coming soon)`, width: 1200, height: 1500 }],
    sample: false,
    createdAt: r.published_at ?? r.created_at,
  };
}

function fail(what: string, error: { message: string }): never {
  throw new Error(`Could not load ${what}: ${error.message}`);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  if (!backendEnabled) return sample.categories;
  const { data, error } = await createPublicClient()
    .from("categories")
    .select("slug, name, description")
    .order("sort_order");
  if (error) fail("categories", error);
  return data.map((c) => ({ slug: c.slug, name: c.name, description: c.description ?? "" }));
}

export async function getCategory(slug: string): Promise<Category | undefined> {
  return (await getCategories()).find((c) => c.slug === slug);
}

export async function getServices(): Promise<Service[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  if (!backendEnabled) return sample.services;
  const { data, error } = await createPublicClient()
    .from("services")
    .select("slug, name, summary, details, cta_label, cta_href")
    .order("sort_order");
  if (error) fail("services", error);
  return data.map((s) => ({ slug: s.slug, name: s.name, summary: s.summary, details: s.details ?? [], cta: { label: s.cta_label, href: s.cta_href } }));
}

export async function getAllArtworks(): Promise<Artwork[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  if (!backendEnabled) return sample.artworks;
  const { data, error } = await createPublicClient()
    .from("artworks")
    .select(ARTWORK_SELECT)
    .eq("is_published", true)
    .order("published_at", { ascending: false, nullsFirst: false });
  if (error) fail("artworks", error);
  return (data as unknown as ArtworkRow[]).map(toArtwork);
}

export async function getArtwork(slug: string): Promise<Artwork | undefined> {
  return (await getAllArtworks()).find((a) => a.slug === slug);
}

export async function getArtworksBySlugs(slugs: string[]): Promise<Artwork[]> {
  const wanted = new Set(slugs);
  return (await getAllArtworks()).filter((a) => wanted.has(a.slug));
}

export async function getFeaturedArtworks(limit = 8): Promise<Artwork[]> {
  const all = await getAllArtworks();
  const featured = all.filter((a) => a.featured);
  return (featured.length ? featured : all).slice(0, limit);
}

export async function getRelatedArtworks(artwork: Artwork, limit = 4): Promise<Artwork[]> {
  const others = (await getAllArtworks()).filter((a) => a.slug !== artwork.slug);
  const same = others.filter((a) => a.categorySlug === artwork.categorySlug);
  const rest = others.filter((a) => a.categorySlug !== artwork.categorySlug);
  return [...same, ...rest].slice(0, limit);
}

/**
 * Filters the published catalogue. A studio catalogue is small (hundreds of works),
 * so filtering the cached list is faster than a query per filter combination.
 * Move to SQL (the `search` tsvector column) if the catalogue grows past a few thousand.
 */
export async function searchArtworks(filters: ArtworkFilters): Promise<Artwork[]> {
  const q = filters.q?.trim().toLowerCase();
  const list = (await getAllArtworks()).filter((a) => {
    if (filters.category && a.categorySlug !== filters.category) return false;
    if (filters.availableOnly && a.status !== "available") return false;
    if (filters.minNaira != null && a.priceKobo < filters.minNaira * 100) return false;
    if (filters.maxNaira != null && a.priceKobo > filters.maxNaira * 100) return false;
    if (q) {
      const hay = `${a.title} ${a.medium} ${a.description} ${a.categorySlug}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const sort = filters.sort ?? "newest";
  return [...list].sort((a, b) => {
    if (sort === "price-asc") return a.priceKobo - b.priceKobo;
    if (sort === "price-desc") return b.priceKobo - a.priceKobo;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export async function getCategoryCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const a of await getAllArtworks()) counts[a.categorySlug] = (counts[a.categorySlug] ?? 0) + 1;
  return counts;
}
