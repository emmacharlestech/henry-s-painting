# Henry's Art

Website and online shop for **Henry's Art**, an art studio and gallery in Awka, Anambra State.
*Every Great Design Begins With A Story.*

Built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Supabase and Paystack, deployed on Vercel.

## Status

| Phase | State |
|---|---|
| 1. Foundation | Done: project, brand tokens, fonts, holding page |
| 2. UI/UX design | Approved: [docs/DESIGN-SPEC.md](docs/DESIGN-SPEC.md) |
| 3. Frontend | Done: public pages with sample catalogue; forms, cart and checkout send to WhatsApp until Phases 4–5 |
| 4. Backend | Done: Supabase connected; schema, RLS, auth, accounts and form storage verified ([setup guide](docs/SUPABASE-SETUP.md)) |
| 5. Commerce | Built: orders, reservations, Paystack initialise/verify/webhook, tracking, emails. Migration 3 applied and verified (`scripts/verify-commerce.mjs`). Paused: needs Paystack and Resend keys; checkout uses WhatsApp until then. The owner can connect Paystack in Admin → Payments (migration 4) |
| 6. Admin | Done: dashboard for artworks, photos, collections, orders, commissions, lessons, enquiries, customers, delivery zones, settings, content and team (owner only); audit log. Visitor analytics via Vercel Analytics (public pages only) |
| 7–8 | Not started |

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in values as each phase needs them
npm run dev                  # http://localhost:3000
```

## Project rules

- Business details live in `src/lib/site.ts`. Only add facts confirmed by Henry.
- No fake testimonials, reviews or artworks presented as real.
- Secret keys (Supabase service role, Paystack secret) are server-only and never use the `NEXT_PUBLIC_` prefix.
- An order is paid only after server-side Paystack verification or a signature-checked webhook.
- This uses Next.js 16. Read `node_modules/next/dist/docs/` before relying on older Next.js habits (see `AGENTS.md`).
