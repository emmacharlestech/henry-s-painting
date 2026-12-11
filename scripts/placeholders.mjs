// TEMPORARY placeholder artworks so the site can be previewed before Henry's photos arrive.
// Images live in scripts/placeholder-images/ (cropped to the 4:5 card shape, upscaled and sharpened
// with ffmpeg); the two "henry" pieces are photos of his own work from the studio flyer.
// They are uploaded to Supabase Storage and published. Every placeholder has a slug starting with
// "placeholder-" so it can be removed in one go.
//
//   node scripts/placeholders.mjs add      # create and publish placeholders
//   node scripts/placeholders.mjs remove   # delete all placeholders and their images
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(readFileSync(new URL("../.env.local", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim()]));
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const NOTE = "Placeholder artwork for previewing the website. It will be replaced with Henry's own work.";
const IMG = (name) => `scripts/placeholder-images/${name}.jpg`;
const CARD = { width: 800, height: 1000 };
const HI = { width: 1200, height: 1500 };

// Order matters: newest first, and the first four featured pieces hang on the homepage gallery wall.
// Featured works mix both image sets; the first four hang on the homepage gallery wall.
const PIECES = [
  { slug: "placeholder-blue-leopard", title: "Blue Leopard", cat: "painting", kind: "original", medium: "Watercolour and ink on paper", size: "24 × 36 in", price: 360000, file: IMG("blue-leopard"), dims: HI, featured: true },
  { slug: "placeholder-golden-hoop", title: "Golden Hoop", cat: "painting", kind: "original", medium: "Oil on canvas", size: "30 × 36 in", price: 420000, file: IMG("golden-hoop"), featured: true },
  { slug: "placeholder-night-harbour", title: "Night Harbour", cat: "painting", kind: "original", medium: "Acrylic and impasto on canvas", size: "24 × 40 in", price: 390000, file: IMG("night-harbour"), dims: HI, featured: true },
  { slug: "placeholder-crowned", title: "Crowned", cat: "pencil-drawing", kind: "original", medium: "Charcoal and gold leaf on paper", size: "24 × 30 in", price: 280000, file: IMG("crowned"), featured: true },
  { slug: "placeholder-golden-storm", title: "Golden Storm (canvas print)", cat: "prints", kind: "print", medium: "Archival print on stretched canvas", size: "40 × 24 in", price: 85000, stock: 8, file: IMG("golden-storm"), dims: HI, featured: true },
  { slug: "placeholder-running-free", title: "Running Free", cat: "painting", kind: "original", medium: "Oil on canvas", size: "40 × 24 in", price: 650000, file: IMG("running-free"), featured: true },
  { slug: "placeholder-ember-and-indigo", title: "Ember and Indigo", cat: "painting", kind: "original", medium: "Oil on canvas", size: "36 × 36 in", price: 460000, file: IMG("ember-and-indigo"), dims: HI, featured: true },
  { slug: "placeholder-the-gaze", title: "The Gaze", cat: "pencil-drawing", kind: "original", medium: "Graphite on paper", size: "18 × 24 in", price: 150000, file: IMG("the-gaze"), featured: true },
  { slug: "placeholder-market-day", title: "Market Day", cat: "painting", kind: "original", medium: "Acrylic on canvas", size: "40 × 28 in", price: 480000, file: IMG("market-day"), dims: HI, featured: false },
  { slug: "placeholder-contemplation", title: "Contemplation", cat: "sculpture", kind: "original", medium: "Bronze-finish sculpture", size: "26 in tall", price: 850000, file: IMG("contemplation"), featured: false },
  { slug: "placeholder-bloom", title: "Bloom", cat: "painting", kind: "original", medium: "Marbled acrylic on panel", size: "36 × 24 in", price: 310000, file: IMG("bloom"), dims: HI, featured: false },
  { slug: "placeholder-joy", title: "Joy", cat: "pencil-drawing", kind: "original", medium: "Graphite on paper", size: "16 × 20 in", price: 120000, file: IMG("joy"), featured: false },
  { slug: "placeholder-carnival-tide", title: "Carnival Tide", cat: "painting", kind: "original", medium: "Acrylic pour on canvas", size: "36 × 24 in", price: 340000, file: IMG("carnival-tide"), dims: HI, featured: false },
  { slug: "placeholder-madiba", title: "Madiba", cat: "pencil-drawing", kind: "original", medium: "Graphite on paper", size: "18 × 24 in", price: 180000, file: IMG("madiba"), featured: false },
  { slug: "placeholder-lava-flow", title: "Lava Flow", cat: "painting", kind: "original", medium: "Fluid acrylic on panel", size: "24 × 36 in", price: 300000, file: IMG("lava-flow"), dims: HI, featured: false },
  { slug: "placeholder-head-study", title: "Head Study in White", cat: "sculpture", kind: "original", medium: "Marble-finish cast stone", size: "30 in tall", price: 950000, file: IMG("head-study"), featured: false },
  { slug: "placeholder-river-marble", title: "River Marble", cat: "painting", kind: "original", medium: "Fluid acrylic on panel", size: "24 × 36 in", price: 290000, file: IMG("river-marble"), dims: HI, featured: false },
  { slug: "placeholder-rain-in-paris", title: "Rain in Paris", cat: "painting", kind: "original", medium: "Oil on canvas", size: "24 × 36 in", price: 350000, file: IMG("rain-in-paris"), featured: false },
  { slug: "placeholder-garden-after-rain", title: "Garden After Rain", cat: "painting", kind: "original", medium: "Impasto acrylic on board", size: "20 × 30 in", price: 240000, file: IMG("garden-after-rain"), dims: HI, featured: false },
  { slug: "placeholder-indigo-and-gold", title: "Indigo and Gold", cat: "painting", kind: "original", medium: "Oil on canvas", size: "30 × 36 in", price: 420000, file: IMG("indigo-and-gold"), featured: false },
  { slug: "placeholder-red-under-white", title: "Red Under White", cat: "painting", kind: "original", medium: "Palette-knife acrylic on canvas", size: "30 × 24 in", price: 220000, file: IMG("red-under-white"), dims: HI, featured: false },
  { slug: "placeholder-midnight-and-gold", title: "Midnight and Gold", cat: "painting", kind: "original", medium: "Acrylic and gold leaf on canvas", size: "36 × 48 in", price: 520000, file: IMG("midnight-and-gold"), featured: false },
  { slug: "placeholder-sunset-fragment", title: "Sunset Fragment", cat: "painting", kind: "original", medium: "Acrylic on canvas", size: "24 × 18 in", price: 160000, file: IMG("sunset-fragment"), dims: HI, featured: false },
  { slug: "placeholder-lakeside-evening", title: "Lakeside Evening", cat: "painting", kind: "original", medium: "Oil on canvas", size: "36 × 24 in", price: 380000, file: IMG("lakeside-evening"), featured: false },
  { slug: "placeholder-fire-season", title: "Fire Season", cat: "painting", kind: "original", medium: "Oil on canvas", size: "36 × 24 in", price: 370000, file: IMG("fire-season"), dims: HI, featured: false },
  { slug: "placeholder-golden-leaves", title: "Golden Leaves (set of three prints)", cat: "prints", kind: "print", medium: "Archival giclée prints", size: "3 × 16 × 24 in", price: 95000, stock: 5, file: IMG("golden-leaves"), featured: false },
  { slug: "placeholder-light-study", title: "Light Study I (Giclée print)", cat: "prints", kind: "print", medium: "Archival giclée print", size: "16 × 24 in", price: 40000, file: IMG("light-study"), dims: HI, featured: false, stock: 10 },
  { slug: "placeholder-gold-mask", title: "Gold Mask", cat: "sculpture", kind: "original", medium: "Sculpture with gold finish", size: "On request", price: 450000, file: "public/artworks/idia-mask.jpg", dims: { width: 200, height: 264 }, featured: false, henry: true },
  { slug: "placeholder-rain-in-paris-print", title: "Rain in Paris (Giclée print)", cat: "prints", kind: "print", medium: "Archival giclée print", size: "16 × 24 in", price: 45000, stock: 10, file: IMG("rain-in-paris"), featured: false },
  { slug: "placeholder-emerging-figure", title: "Emerging Figure", cat: "sculpture", kind: "original", medium: "Relief sculpture", size: "On request", price: 1200000, file: "public/artworks/wall-relief.jpg", dims: { width: 200, height: 264 }, featured: false, henry: true },
];

async function remove() {
  const { data: arts } = await db.from("artworks").select("id, slug, artwork_images(storage_path)").like("slug", "placeholder-%");
  const paths = (arts ?? []).flatMap((a) => a.artwork_images.map((i) => i.storage_path));
  if (paths.length) await db.storage.from("artworks").remove(paths);
  const ordered = [];
  for (const a of arts ?? []) {
    const { count } = await db.from("order_items").select("id", { count: "exact", head: true }).eq("artwork_id", a.id);
    if (count) ordered.push(a.slug);
  }
  if (ordered.length) await db.from("artworks").update({ is_published: false }).in("slug", ordered);
  await db.from("artworks").delete().like("slug", "placeholder-%").not("slug", "in", `(${ordered.map((s) => `"${s}"`).join(",") || '""'})`);
  console.log(`Removed ${(arts?.length ?? 0) - ordered.length} placeholder artworks${ordered.length ? `; ${ordered.length} were in orders and were unpublished instead` : ""}.`);
}

async function add() {
  await remove();
  const { data: cats } = await db.from("categories").select("id, slug");
  const catId = Object.fromEntries((cats ?? []).map((c) => [c.slug, c.id]));
  const root = new URL("..", import.meta.url);
  const now = Date.now();
  for (const [i, p] of PIECES.entries()) {
    const bytes = readFileSync(new URL(p.file, root));
    const { data: art, error } = await db
      .from("artworks")
      .insert({
        slug: p.slug, title: p.title, category_id: catId[p.cat] ?? null, kind: p.kind, medium: p.medium, dimensions: p.size,
        price_kobo: p.price * 100, stock: p.kind === "print" ? p.stock : 1, is_published: true, is_featured: p.featured,
        published_at: new Date(now - i * 3600_000).toISOString(),
        description: p.henry ? `A piece by Henry, shown from his flyer. ${NOTE}` : NOTE,
      })
      .select("id")
      .single();
    if (error) throw new Error(`${p.slug}: ${error.message}`);
    const path = `${art.id}/main.jpg`;
    // Retry: uploads can fail on an unstable connection.
    let up;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        up = await db.storage.from("artworks").upload(path, bytes, { contentType: "image/jpeg", upsert: true, cacheControl: "31536000" });
      } catch (e) {
        up = { error: e };
      }
      if (!up.error) break;
      console.log(`  retrying upload (${attempt}) after: ${up.error.message}`);
      await new Promise((r) => setTimeout(r, 3000 * attempt));
    }
    if (up.error) throw new Error(`${p.slug} upload: ${up.error.message}`);
    await db.from("artwork_images").insert({ artwork_id: art.id, storage_path: path, alt_text: `${p.title}, ${p.medium.toLowerCase()} (placeholder image)`, ...(p.dims ?? CARD), sort_order: 0 });
    console.log(`added  ${p.title}`);
  }
  console.log(`\n${PIECES.length} placeholder artworks published. Remove them with: node scripts/placeholders.mjs remove`);
}

const cmd = process.argv[2];
if (cmd === "add") await add();
else if (cmd === "remove") await remove();
else console.log("Usage: node scripts/placeholders.mjs add | remove");
