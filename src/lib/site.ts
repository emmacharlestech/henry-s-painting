/**
 * Single source of truth for Henry's Art business details.
 * Only facts supplied by the business belong here (source: Henry's flyer).
 * Leave a value null until Henry confirms it; the UI hides anything that is null.
 */
export const site = {
  name: "Henry's Art",
  tagline: "Every Great Design Begins With A Story",
  description:
    "Original paintings, pencil portraits, sculpture, printing and art lessons from Henry's Art studio and gallery in Awka, Anambra State.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  services: ["Painting", "Pencil Drawing", "Sculpture", "Learning of Art", "Printing"],
  contact: {
    phoneDisplay: "0902 556 2550",
    phoneE164: "+2349025562550",
    whatsappNumber: "2349025562550",
    email: null as string | null,
    hours: null as string | null,
  },
  address: {
    street: "Shop No. 20, De Patricks Plaza, Ziks Avenue",
    city: "Awka",
    state: "Anambra State",
    country: "Nigeria",
  },
  social: {
    instagram: { label: "Henry's art", url: null as string | null },
    tiktok: { label: "@henrygallery1", url: "https://www.tiktok.com/@henrygallery1" },
  },
} as const;

export function whatsappLink(message?: string) {
  const base = `https://wa.me/${site.contact.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
