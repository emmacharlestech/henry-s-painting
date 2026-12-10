// TEMPORARY placeholder artworks so the site can be previewed before Henry's photos arrive.
// Images are generated here (original abstract/landscape/line compositions, no third-party art),
// rendered to PNG with headless Chrome, uploaded to Supabase Storage and published.
// Every placeholder has a slug starting with "placeholder-" so it can be removed in one go.
//
//   node scripts/placeholders.mjs add      # create and publish placeholders
//   node scripts/placeholders.mjs remove   # delete all placeholders and their images
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { launch } from "./lib/browser.mjs";

const env = Object.fromEntries(readFileSync(new URL("../.env.local", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim()]));
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const NOTE = "Placeholder artwork for previewing the website. It will be replaced with Henry's own work.";

const PIECES = [
  { slug: "placeholder-harmattan-light", title: "Harmattan Light", cat: "painting", kind: "original", medium: "Acrylic on canvas", size: "36 × 48 in", price: 380000, style: "strokes", palette: ["#3a2a1f", "#c6a15b", "#e8c98a", "#a5432c", "#f3e6cc", "#6b3e26"], seed: 7, featured: true },
  { slug: "placeholder-river-at-dusk", title: "River at Dusk", cat: "painting", kind: "original", medium: "Oil on canvas", size: "30 × 40 in", price: 450000, style: "landscape", palette: ["#111d2d", "#2f4b6e", "#c6a15b", "#e9b26b", "#f4d9a8", "#1c2a3e"], seed: 21, featured: true },
  { slug: "placeholder-market-colours", title: "Market Colours", cat: "painting", kind: "original", medium: "Acrylic on board", size: "24 × 30 in", price: 260000, style: "blocks", palette: ["#b5452f", "#d9a441", "#2e5e4e", "#1f3b57", "#e9dcc3", "#7a3b2e"], seed: 33, featured: true },
  { slug: "placeholder-indigo-study", title: "Indigo Study", cat: "painting", kind: "original", medium: "Oil on canvas", size: "20 × 24 in", price: 210000, style: "strokes", palette: ["#0f1a2b", "#2c4a7a", "#5b7fb1", "#c6a15b", "#e6edf5", "#1d2f4d"], seed: 48, featured: false },
  { slug: "placeholder-contours-i", title: "Contours I", cat: "pencil-drawing", kind: "original", medium: "Graphite on paper", size: "18 × 24 in", price: 120000, style: "contours", palette: ["#f4f1ea", "#2b2b2b"], seed: 5, featured: true },
  { slug: "placeholder-contours-ii", title: "Contours II", cat: "pencil-drawing", kind: "original", medium: "Graphite and charcoal on paper", size: "18 × 24 in", price: 120000, style: "contours", palette: ["#efe9dd", "#1f1f1f"], seed: 91, featured: false },
  { slug: "placeholder-river-at-dusk-print", title: "River at Dusk (Giclée print)", cat: "prints", kind: "print", medium: "Archival giclée print", size: "16 × 20 in", price: 45000, stock: 10, style: "landscape", palette: ["#111d2d", "#2f4b6e", "#c6a15b", "#e9b26b", "#f4d9a8", "#1c2a3e"], seed: 21, featured: false },
  { slug: "placeholder-gold-mask", title: "Gold Mask", cat: "sculpture", kind: "original", medium: "Sculpture with gold finish", size: "On request", price: 450000, file: "public/artworks/idia-mask.jpg", featured: true, henry: true },
  { slug: "placeholder-emerging-figure", title: "Emerging Figure", cat: "sculpture", kind: "original", medium: "Relief sculpture", size: "On request", price: 1200000, file: "public/artworks/wall-relief.jpg", featured: false, henry: true },
];

/** HTML page that paints one composition on a 1200×1500 canvas. */
function pageFor(p) {
  return `<!doctype html><html><head><style>html,body{margin:0;background:#000}canvas{display:block}</style></head><body>
<canvas id="c" width="1200" height="1500"></canvas>
<script>
const W=1200,H=1500,P=${JSON.stringify(p.palette)},c=document.getElementById("c").getContext("2d");
let s=${p.seed};const r=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646};
const pick=()=>P[1+Math.floor(r()*(P.length-1))];
function grain(a){const img=c.getImageData(0,0,W,H),d=img.data;for(let i=0;i<d.length;i+=4){const n=(r()-.5)*a;d[i]+=n;d[i+1]+=n;d[i+2]+=n}c.putImageData(img,0,0)}
function stroke(x,y,len,w,ang,col,alpha){c.save();c.translate(x,y);c.rotate(ang);c.globalAlpha=alpha;c.fillStyle=col;
  for(let k=0;k<14;k++){c.beginPath();const yy=(r()-.5)*w;c.ellipse(len*r()-len/2,yy,len/2*(.6+r()*.4),w/10*(.5+r()),0,0,Math.PI*2);c.fill()}c.restore()}
const style=${JSON.stringify(p.style)};
if(style==="strokes"){
  const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,P[0]);g.addColorStop(1,P[P.length-1]);c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<420;i++){stroke(r()*W,r()*H,120+r()*420,40+r()*120,(r()-.5)*1.2,pick(),.08+r()*.22)}
  c.globalCompositeOperation="soft-light";for(let i=0;i<60;i++){stroke(r()*W,r()*H,300+r()*500,80+r()*160,(r()-.5)*.8,P[3],.25)}
  c.globalCompositeOperation="source-over";grain(26);
}
if(style==="landscape"){
  const sky=c.createLinearGradient(0,0,0,H*.62);sky.addColorStop(0,P[0]);sky.addColorStop(.55,P[1]);sky.addColorStop(1,P[3]);c.fillStyle=sky;c.fillRect(0,0,W,H);
  const sun=c.createRadialGradient(W*.62,H*.5,10,W*.62,H*.5,260);sun.addColorStop(0,P[4]);sun.addColorStop(.35,P[3]+"cc");sun.addColorStop(1,"transparent");c.fillStyle=sun;c.fillRect(0,0,W,H);
  for(let layer=0;layer<5;layer++){const base=H*(.5+layer*.035),amp=40+layer*12;c.beginPath();c.moveTo(0,H);
    for(let x=0;x<=W;x+=8){c.lineTo(x,base-Math.sin(x/160+layer*1.7)*amp*.5-Math.sin(x/53+layer)*amp*.2-r()*4)}
    c.lineTo(W,H);c.closePath();c.globalAlpha=.55+layer*.1;c.fillStyle=layer>2?P[5]:P[0];c.fill()}
  c.globalAlpha=1;const water=c.createLinearGradient(0,H*.68,0,H);water.addColorStop(0,P[1]);water.addColorStop(1,P[0]);c.fillStyle=water;c.fillRect(0,H*.68,W,H*.32);
  for(let i=0;i<260;i++){c.globalAlpha=.15+r()*.35;c.fillStyle=r()>.5?P[3]:P[4];c.fillRect(W*.62-160+r()*320+(r()-.5)*200,H*.7+r()*H*.28,30+r()*120,2+r()*3)}
  c.globalAlpha=1;for(let i=0;i<120;i++){stroke(r()*W,r()*H*.6,200+r()*300,30+r()*60,(r()-.5)*.2,P[2],.04)}grain(22);
}
if(style==="blocks"){
  c.fillStyle=P[4];c.fillRect(0,0,W,H);const cols=5,rows=6,cw=W/cols,rh=H/rows;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const col=P[Math.floor(r()*P.length)];const pad=10+r()*14;
    c.save();c.translate(x*cw+cw/2+(r()-.5)*12,y*rh+rh/2+(r()-.5)*12);c.rotate((r()-.5)*.06);c.fillStyle=col;c.globalAlpha=.88;
    const t=r();if(t<.4){c.fillRect(-cw/2+pad,-rh/2+pad,cw-2*pad,rh-2*pad)}else if(t<.7){c.beginPath();c.arc(0,0,Math.min(cw,rh)/2-pad,0,Math.PI*2);c.fill()}
    else{c.beginPath();c.moveTo(-cw/2+pad,rh/2-pad);c.lineTo(0,-rh/2+pad);c.lineTo(cw/2-pad,rh/2-pad);c.closePath();c.fill()}c.restore()}
  for(let i=0;i<200;i++){stroke(r()*W,r()*H,80+r()*200,20+r()*50,(r()-.5)*2,P[4],.07)}grain(30);
}
if(style==="contours"){
  c.fillStyle=P[0];c.fillRect(0,0,W,H);c.strokeStyle=P[1];c.lineCap="round";
  const cx=W*(.4+r()*.2),cy=H*(.42+r()*.16);
  for(let ring=0;ring<70;ring++){c.beginPath();const base=30+ring*11;c.globalAlpha=.25+r()*.45;c.lineWidth=.6+r()*1.6;
    for(let a=0;a<=Math.PI*2+.05;a+=.03){const wob=Math.sin(a*3+ring*.21)*base*.18+Math.sin(a*7+ring*.07)*base*.06;const rx=(base+wob)*1.05,ry=(base+wob)*1.35;
      const x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry;a===0?c.moveTo(x,y):c.lineTo(x,y)}c.stroke()}
  for(let i=0;i<1600;i++){c.globalAlpha=.05+r()*.12;c.lineWidth=.5+r();const x=r()*W,y=r()*H,l=10+r()*40,a=-.9+(r()-.5)*.2;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()}
  c.globalAlpha=1;grain(14);
}
document.title="done";
</script></body></html>`;
}

/** Paints the composition in headless Chrome and captures it as a web-sized JPEG (~200–400 KB). */
async function render(browser, p, dir) {
  const html = join(dir, `${p.slug}.html`);
  writeFileSync(html, pageFor(p));
  await browser.send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 1500, deviceScaleFactor: 1, mobile: false });
  await browser.goto(html.replace(/\\/g, "/"));
  await browser.waitFor(`document.title === "done"`, "drawing", 60000);
  const { data } = await browser.send("Page.captureScreenshot", { format: "jpeg", quality: 82, clip: { x: 0, y: 0, width: 1200, height: 1500, scale: 1 } });
  return Buffer.from(data, "base64");
}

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
  const dir = mkdtempSync(join(tmpdir(), "ha-placeholders-"));
  const { data: cats } = await db.from("categories").select("id, slug");
  const catId = Object.fromEntries((cats ?? []).map((c) => [c.slug, c.id]));
  const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
  const now = Date.now();
  const browser = await launch("file:///", 9400 + Math.floor(Math.random() * 500));
  for (const [i, p] of PIECES.entries()) {
    const bytes = p.file ? readFileSync(join(root, p.file)) : await render(browser, p, dir);
    const type = "image/jpeg";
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
        up = await db.storage.from("artworks").upload(path, bytes, { contentType: type, upsert: true, cacheControl: "31536000" });
      } catch (e) {
        up = { error: e };
      }
      if (!up.error) break;
      console.log(`  retrying upload (${attempt}) after: ${up.error.message}`);
      await new Promise((r) => setTimeout(r, 3000 * attempt));
    }
    if (up.error) throw new Error(`${p.slug} upload: ${up.error.message}`);
    const size = p.file ? { width: 200, height: 264 } : { width: 1200, height: 1500 };
    await db.from("artwork_images").insert({ artwork_id: art.id, storage_path: path, alt_text: `${p.title}, ${p.medium.toLowerCase()} (placeholder image)`, ...size, sort_order: 0 });
    console.log(`added  ${p.title}`);
  }
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
  console.log(`\n${PIECES.length} placeholder artworks published. Remove them with: node scripts/placeholders.mjs remove`);
}

const cmd = process.argv[2];
if (cmd === "add") await add();
else if (cmd === "remove") await remove();
else console.log("Usage: node scripts/placeholders.mjs add | remove");
