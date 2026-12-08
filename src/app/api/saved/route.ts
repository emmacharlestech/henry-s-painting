import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Slugs the signed-in customer has saved, so artwork pages can show the right Save state. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ signedIn: false, slugs: [] }, { headers: { "Cache-Control": "no-store" } });
  const supabase = await createClient();
  const { data } = await supabase.from("saved_artworks").select("artwork:artworks(slug)").eq("user_id", user.id);
  const slugs = (data ?? []).flatMap((r) => {
    const a = r.artwork as { slug: string } | { slug: string }[] | null;
    return (Array.isArray(a) ? a : a ? [a] : []).map((x) => x.slug);
  });
  return NextResponse.json({ signedIn: true, slugs }, { headers: { "Cache-Control": "no-store" } });
}
