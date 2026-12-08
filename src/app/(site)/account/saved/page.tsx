import type { Metadata } from "next";
import { AccountPage } from "@/components/account/account-page";
import { ArtworkGrid } from "@/components/artwork/artwork-card";
import { EmptyState } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth";
import { getArtworksBySlugs } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Saved artworks", robots: { index: false } };

async function Saved() {
  const user = await requireUser("/account/saved");
  const supabase = await createClient();
  const { data } = await supabase.from("saved_artworks").select("artwork:artworks(slug)").eq("user_id", user.id).order("created_at", { ascending: false });
  const slugs = (data ?? []).flatMap((r) => {
    const a = r.artwork as { slug: string } | { slug: string }[] | null;
    return (Array.isArray(a) ? a : a ? [a] : []).map((x) => x.slug);
  });
  const artworks = await getArtworksBySlugs(slugs);
  if (!artworks.length) {
    return <EmptyState title="Nothing saved yet" body="Tap “Save” on any artwork to keep it here for later." action={{ label: "Explore the collection", href: "/shop" }} />;
  }
  return <ArtworkGrid artworks={artworks} />;
}

export default function SavedPage() {
  return (
    <AccountPage>
      <Saved />
    </AccountPage>
  );
}
