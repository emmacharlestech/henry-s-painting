export type ArtworkKind = "original" | "print";
export type ArtworkStatus = "available" | "reserved" | "sold";

export interface ArtworkImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface Artwork {
  slug: string;
  title: string;
  categorySlug: string;
  kind: ArtworkKind;
  medium: string;
  dimensions: string;
  year: number | null;
  /** Price in kobo (₦1 = 100 kobo). Integers avoid rounding errors. */
  priceKobo: number;
  stock: number;
  status: ArtworkStatus;
  featured: boolean;
  description: string;
  images: ArtworkImage[];
  /** True for placeholder listings shown before Henry's real catalogue is loaded. */
  sample: boolean;
  createdAt: string;
}

export interface Category {
  slug: string;
  name: string;
  description: string;
}

export interface Service {
  slug: string;
  name: string;
  summary: string;
  details: string[];
  cta: { label: string; href: string };
}

export type SortOption = "newest" | "price-asc" | "price-desc";

export interface ArtworkFilters {
  q?: string;
  category?: string;
  minNaira?: number;
  maxNaira?: number;
  availableOnly?: boolean;
  sort?: SortOption;
}
