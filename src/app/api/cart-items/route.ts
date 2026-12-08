import { NextResponse, type NextRequest } from "next/server";
import { getArtworksBySlugs } from "@/lib/catalog";

/**
 * Current catalogue details for the slugs in a visitor's cart.
 * The browser cart stores only slugs and quantities, so prices and availability
 * always come from here (and are checked again on the server at checkout).
 */
export async function GET(request: NextRequest) {
  const slugs = (request.nextUrl.searchParams.get("slugs") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[a-z0-9-]{1,120}$/.test(s))
    .slice(0, 50);
  const artworks = slugs.length ? await getArtworksBySlugs(slugs) : [];
  return NextResponse.json(
    {
      items: artworks.map((a) => ({
        slug: a.slug,
        title: a.title,
        medium: a.medium,
        kind: a.kind,
        priceKobo: a.priceKobo,
        stock: a.stock,
        status: a.status,
        image: a.images[0],
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
