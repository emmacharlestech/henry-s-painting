import type { MetadataRoute } from "next";
import { getAllArtworks, getCategories } from "@/lib/catalog";
import { site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [artworks, categories] = await Promise.all([getAllArtworks(), getCategories()]);
  const pages = ["", "/shop", "/collections", "/commission", "/services", "/lessons", "/about", "/contact", "/track-order", "/privacy", "/terms"];
  return [
    ...pages.map((p) => ({ url: `${site.url}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...categories.map((c) => ({ url: `${site.url}/collections/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...artworks.map((a) => ({ url: `${site.url}/artwork/${a.slug}`, lastModified: a.createdAt, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
