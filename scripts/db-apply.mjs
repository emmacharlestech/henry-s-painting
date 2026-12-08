// Applies supabase/migrations/*.sql (in order) and supabase/seed.sql to the database
// in SUPABASE_DB_URL from .env.local. Each migration runs once, inside a transaction,
// and is recorded in public._migrations. Secrets are never printed.
//
// Usage: node scripts/db-apply.mjs
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

function loadEnv() {
  const env = {};
  for (const line of readFileSync(join(root, ".env.local"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

const env = loadEnv();
const url = env.SUPABASE_DB_URL;
if (!url || !url.startsWith("postgres")) {
  console.error("SUPABASE_DB_URL is missing in .env.local");
  process.exit(1);
}
if (url.includes("[YOUR-PASSWORD]")) {
  console.error("SUPABASE_DB_URL still contains [YOUR-PASSWORD]; replace it with the database password.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
try {
  await client.connect();
} catch (e) {
  console.error("Could not connect to the database:", e.code ?? "", e.message.replace(url, "<db-url>"));
  process.exit(1);
}
console.log("Connected.");

await client.query("create table if not exists public._migrations (name text primary key, applied_at timestamptz not null default now())");
await client.query("alter table public._migrations enable row level security");
const done = new Set((await client.query("select name from public._migrations")).rows.map((r) => r.name));

const dir = join(root, "supabase", "migrations");
for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  if (done.has(file)) {
    console.log(`skip   ${file} (already applied)`);
    continue;
  }
  const sql = readFileSync(join(dir, file), "utf8");
  try {
    await client.query("begin");
    await client.query(sql);
    await client.query("insert into public._migrations (name) values ($1)", [file]);
    await client.query("commit");
    console.log(`apply  ${file}`);
  } catch (e) {
    await client.query("rollback");
    console.error(`FAILED ${file}: ${e.message}${e.position ? ` (at character ${e.position})` : ""}`);
    await client.end();
    process.exit(1);
  }
}

await client.query(readFileSync(join(root, "supabase", "seed.sql"), "utf8"));
console.log("seed   supabase/seed.sql");

// Verification: every public table must have RLS on.
const { rows } = await client.query(
  "select c.relname as t, c.relrowsecurity as rls from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' order by 1",
);
const off = rows.filter((r) => !r.rls).map((r) => r.t);
console.log(`tables ${rows.length} in public schema; RLS off on: ${off.length ? off.join(", ") : "none"}`);
const counts = await client.query("select (select count(*) from public.categories) as categories, (select count(*) from public.services) as services");
console.log(`seeded ${counts.rows[0].categories} categories, ${counts.rows[0].services} services`);
const buckets = await client.query("select id, public from storage.buckets where id in ('artworks','commission-references') order by id");
console.log(`buckets ${buckets.rows.map((b) => `${b.id}(${b.public ? "public" : "private"})`).join(", ")}`);
await client.end();
