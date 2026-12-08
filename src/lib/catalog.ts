import { artworks, categories, services } from "@/data/catalog";
import type { Artwork, ArtworkFilters, Category, Service } from "./types";

/**
 * Catalogue access layer. Every page reads data through these functions.
 * Phase 4 swaps the bodies for Supabase queries; the signatures stay the same.
 */

export async function getCategories(): Promise<Category[]> {
  return categories;
}

export async function getCategory(slug: string): Promise<Category | undefined> {
  return categories.find((c) => c.slug === slug);
}

export async function getServices(): Promise<Service[]> {
  return services;
}

export async function getArtwork(slug: string): Promise<Artwork | undefined> {
  return artworks.find((a) => a.slug === slug);
}

export async function getAllArtworks(): Promise<Artwork[]> {
  return artworks;
}

export async function getFeaturedArtworks(limit = 8): Promise<Artwork[]> {
  return artworks.filter((a) => a.featured).slice(0, limit);
}

export async function getRelatedArtworks(artwork: Artwork, limit = 4): Promise<Artwork[]> {
  const others = artworks.filter((a) => a.slug !== artwork.slug);
  const same = others.filter((a) => a.categorySlug === artwork.categorySlug);
  const rest = others.filter((a) => a.categorySlug !== artwork.categorySlug);
  return [...same, ...rest].slice(0, limit);
}

export async function searchArtworks(filters: ArtworkFilters): Promise<Artwork[]> {
  const q = filters.q?.trim().toLowerCase();
  let list = artworks.filter((a) => {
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
  list = [...list].sort((a, b) => {
    if (sort === "price-asc") return a.priceKobo - b.priceKobo;
    if (sort === "price-desc") return b.priceKobo - a.priceKobo;
    return b.createdAt.localeCompare(a.createdAt);
  });
  return list;
}

export function countByCategory(slug: string): number {
  return artworks.filter((a) => a.categorySlug === slug).length;
}
