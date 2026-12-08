import type { Artwork, Category, Service } from "@/lib/types";

/**
 * PHASE 3 SAMPLE DATA.
 * Images are Henry's own pieces, cropped from his flyer (low resolution).
 * Titles, media, sizes and prices below are SAMPLES, not confirmed by Henry,
 * and every listing is flagged `sample: true` so the UI labels it.
 * Phase 4 replaces this file with Supabase queries in src/lib/catalog.ts.
 */

export const categories: Category[] = [
  {
    slug: "painting",
    name: "Painting",
    description: "Original paintings on canvas and board, from portraits to studies of light and texture.",
  },
  {
    slug: "pencil-drawing",
    name: "Pencil Drawing",
    description: "Detailed graphite and charcoal drawings, including portraits drawn from your photographs.",
  },
  {
    slug: "sculpture",
    name: "Sculpture",
    description: "Busts, masks and relief work for homes, offices and public spaces.",
  },
  {
    slug: "prints",
    name: "Prints",
    description: "Quality prints of selected works, so more people can live with Henry's art.",
  },
];

export const artworks: Artwork[] = [
  {
    slug: "gold-mask-study",
    title: "Gold Mask Study",
    categorySlug: "sculpture",
    kind: "original",
    medium: "Sculpture with gold finish",
    dimensions: "To be confirmed",
    year: null,
    priceKobo: 45_000_000,
    stock: 1,
    status: "available",
    featured: true,
    description:
      "A crowned mask in a burnished gold finish, mounted on a stand. A sculpture that draws on the royal portrait masks of Benin.",
    images: [{ src: "/artworks/idia-mask.jpg", alt: "Gold sculpted mask with a crown, mounted on a stand", width: 204, height: 264 }],
    sample: true,
    createdAt: "2026-12-01",
  },
  {
    slug: "morning-water",
    title: "Morning Water",
    categorySlug: "painting",
    kind: "original",
    medium: "Monochrome realist painting",
    dimensions: "To be confirmed",
    year: null,
    priceKobo: 38_000_000,
    stock: 1,
    status: "available",
    featured: true,
    description:
      "A woman laughing as water splashes across her face, rendered in black and white with every droplet catching the light.",
    images: [{ src: "/artworks/water-portrait.jpg", alt: "Black-and-white portrait of a smiling woman splashing water on her face", width: 200, height: 264 }],
    sample: true,
    createdAt: "2026-12-03",
  },
  {
    slug: "portrait-in-red",
    title: "Portrait in Red",
    categorySlug: "pencil-drawing",
    kind: "original",
    medium: "Pencil with red accents on paper",
    dimensions: "To be confirmed",
    year: null,
    priceKobo: 18_000_000,
    stock: 1,
    status: "available",
    featured: true,
    description:
      "A finely shaded pencil portrait of a woman in a head wrap, with touches of red that lift the composition.",
    images: [{ src: "/artworks/red-portrait.jpg", alt: "Pencil portrait of a woman in a head wrap with red accents", width: 200, height: 264 }],
    sample: true,
    createdAt: "2026-12-05",
  },
  {
    slug: "emerging-figure",
    title: "Emerging Figure",
    categorySlug: "sculpture",
    kind: "original",
    medium: "Relief sculpture",
    dimensions: "To be confirmed",
    year: null,
    priceKobo: 120_000_000,
    stock: 0,
    status: "sold",
    featured: true,
    description:
      "A figure pressing out of a textured wall, caught mid-movement. A relief that turns a flat surface into a scene.",
    images: [{ src: "/artworks/wall-relief.jpg", alt: "Relief sculpture of a figure emerging from a textured wall", width: 200, height: 264 }],
    sample: true,
    createdAt: "2026-11-28",
  },
];

export const services: Service[] = [
  {
    slug: "painting",
    name: "Painting",
    summary: "Original paintings and painted portraits, made to order or chosen from the collection.",
    details: [
      "Portraits of people and families from your photographs",
      "Original works for homes, offices and gifts",
      "Size, medium and framing agreed before work begins",
    ],
    cta: { label: "Commission a painting", href: "/commission?type=painting" },
  },
  {
    slug: "pencil-drawing",
    name: "Pencil Drawing",
    summary: "Detailed pencil portraits drawn from the photos you send.",
    details: [
      "Single and group portraits",
      "A thoughtful gift for birthdays, weddings and remembrance",
      "Send clear, well-lit photos for the best likeness",
    ],
    cta: { label: "Order a pencil portrait", href: "/commission?type=pencil-drawing" },
  },
  {
    slug: "sculpture",
    name: "Sculpture",
    summary: "Busts, masks and relief work for private and public spaces.",
    details: [
      "Portrait busts and commemorative pieces",
      "Decorative masks and relief panels",
      "Pieces for homes, offices, churches and institutions",
    ],
    cta: { label: "Discuss a sculpture", href: "/commission?type=sculpture" },
  },
  {
    slug: "printing",
    name: "Printing",
    summary: "Printing services from the studio. Tell us what you need printed and we will advise.",
    details: [
      "Share your file or artwork and the size you need",
      "We confirm options, price and timing before printing",
    ],
    cta: { label: "Ask about printing", href: "/contact?topic=printing" },
  },
  {
    slug: "art-lessons",
    name: "Learning of Art",
    summary: "Art lessons at the studio for people who want to learn to draw, paint or sculpt.",
    details: [
      "Learn directly from a working artist",
      "Register your interest and the studio will contact you with the next class details",
    ],
    cta: { label: "Register for lessons", href: "/lessons" },
  },
];
