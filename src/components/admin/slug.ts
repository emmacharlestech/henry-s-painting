/** Browser copy of the slug rule in lib/admin.ts (kept in sync; the server re-applies it). */
export function slugifyClient(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 80);
}
