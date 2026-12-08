# Henry's Art — Product & UI/UX Design Specification

Status: **Phase 1–2 draft for approval** · Prepared 8 December 2026

This document is the reference for every later phase. Nothing in Phases 3–8 starts until it is approved.

---

## 1. Understanding of the project

Henry's Art is an art studio and gallery at Shop No. 20, De Patricks Plaza, Ziks Avenue, Awka, Anambra State. Its tagline is *Every Great Design Begins With A Story.*

The website has three jobs, in this order:

1. **Sell work.** Originals and prints bought online with Paystack, and custom commissions requested online and quoted by Henry.
2. **Fill art classes.** People register for lessons online.
3. **Build trust.** Show the quality of Henry's work and make it easy to reach him on WhatsApp, Instagram or TikTok, or to visit the shop.

There are two kinds of people using it:

- **Customers** browse, buy, commission, register for lessons and track orders. They can check out as guests or create an account.
- **Administrators** are Henry (owner) and the project manager. They each have their own login and run the catalogue, orders, commissions, lessons, enquiries and site content without touching code.

### Business facts we have (from Henry's flyer)

| Item | Value |
|---|---|
| Services | Painting, Pencil Drawing, Sculpture, Learning of Art, Printing |
| WhatsApp / phone | 0902 556 2550 |
| Instagram | "Henry's art" (exact handle/URL needed) |
| TikTok | @henrygallery1 |
| Address | Shop No. 20, De Patricks Plaza, Ziks Avenue, Awka, Anambra State |

### Content we still need from Henry (nothing below will be invented)

- High-resolution photos of each artwork, plus title, medium, size, year and price, and whether it is an original or a print.
- Henry's biography, a portrait photo and studio photos.
- Lesson programmes: who they are for, schedule, duration and fees.
- Printing: what is offered (canvas, paper, framing?), sizes and prices.
- Delivery: areas covered, fees, packaging, collection from the shop.
- Returns/refund and commission deposit policy, for Terms and Conditions.
- Business email, opening hours, Instagram URL and, if available, CAC registration.
- Real testimonials, with the customer's permission. The section stays hidden until at least one exists.

---

## 2. Proposed architecture

```
Browser ──► Vercel (Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4)
              │  Server Components for catalogue pages (fast, SEO friendly)
              │  Server Actions for forms (commission, lessons, contact, checkout)
              │  Route Handlers for Paystack webhook, sitemap, robots
              ▼
          Supabase
              ├─ Auth: email + password, magic link; one profiles row per user
              ├─ Postgres: all business data, Row Level Security on every table
              └─ Storage: artwork images (public), commission references (private)
              ▲
          Paystack: initialize (server) → hosted checkout → verify (server) + signed webhook
          Email (proposed: Resend): order, commission and lesson notifications
```

### Key decisions

| Decision | Why |
|---|---|
| **Server-rendered catalogue** (Server Components, cached, revalidated when an admin saves) | Artwork pages load fast and are fully indexable by Google. |
| **Guest checkout plus optional account** | Forcing sign-up loses art buyers. Guests can track orders with order number + email. An account adds history, saved artworks and commissions. |
| **Prices always read from the database on the server** | The browser cart holds only artwork IDs and quantities. Totals are recalculated at checkout, so a tampered cart cannot change the price. |
| **Paystack: never trust the browser** | The server creates the transaction with a unique reference. An order becomes *paid* only after the server calls Paystack's verify endpoint **or** receives a webhook whose `x-paystack-signature` (HMAC-SHA512 with the secret key) checks out. Both paths run the same idempotent function, so a payment is recorded once. No card data ever touches our servers. |
| **One-of-a-kind originals are reserved, not oversold** | An original has stock 1. Starting checkout reserves it for 30 minutes. A verified payment marks it *sold*; an expired or failed payment releases it. Prints can have stock > 1. |
| **Roles in the database, enforced twice** | `profiles.role` is `customer`, `admin` or `owner`. The `/admin` area checks the role on the server, and Postgres RLS policies call a `is_admin()` function, so a bug in the UI still cannot expose data. |
| **Secrets only on the server** | Paystack secret key and Supabase service-role key live in Vercel environment variables and are used only in server code. The browser gets only the public Supabase URL/anon key and Paystack public key. |
| **Editable site content** | Homepage hero text, About text, service descriptions and lesson details are stored in the database and edited from the admin dashboard. |

### Folder structure

```
src/
  app/
    (site)/            public pages: home, about, shop, collections, artwork, services,
                       lessons, commission, contact, privacy, terms, track-order
    (shop)/            cart, checkout, checkout/success, checkout/failed
    (auth)/            login, register, forgot-password, reset-password
    account/           customer dashboard (protected)
    admin/             administrator dashboard (protected, admin roles only)
    api/webhooks/paystack/route.ts
    sitemap.ts  robots.ts  layout.tsx  globals.css
  components/
    ui/                Button, Input, Select, Textarea, Badge, Dialog, Toast, Skeleton, EmptyState…
    layout/            SiteHeader, MobileNav, SiteFooter, AccountShell, AdminShell
    artwork/           ArtworkCard, ArtworkGallery, ArtworkFilters, PriceTag, AvailabilityBadge
    forms/             CommissionForm, LessonForm, ContactForm, NewsletterForm, CheckoutForm
  lib/
    supabase/          server.ts, client.ts, admin.ts (service role, server-only)
    paystack/          initialize.ts, verify.ts, webhook.ts
    site.ts            business details (single source of truth)
    format.ts          naira formatting, dates
    validation/        zod schemas shared by forms and server actions
  types/database.ts    generated from Supabase
supabase/
  migrations/          SQL: tables, indexes, constraints, RLS policies, storage policies
  seed.sql             categories and services only (no fake artworks or reviews)
docs/DESIGN-SPEC.md
```

### Database plan

All tables use `uuid` keys, `created_at`/`updated_at` timestamps and RLS.

| Table | Purpose and key fields |
|---|---|
| `profiles` | 1:1 with `auth.users`. Name, phone, role (`customer`/`admin`/`owner`). |
| `addresses` | Customer delivery addresses. |
| `categories` | Painting, Pencil Drawing, Sculpture, Prints… `slug` unique, sort order. |
| `artworks` | Title, `slug` unique, description, story, medium, dimensions, year, `price_kobo` (integer), `kind` (original/print), stock, status (`draft`/`published`/`reserved`/`sold`), featured flag, category. Indexes on status, category, price. Full-text search column. |
| `artwork_images` | Storage path, alt text, sort order. |
| `saved_artworks` | Customer wishlist (user, artwork) unique. |
| `services` | Editable service descriptions shown on Services page. |
| `orders` | Order number (human readable, e.g. HA-260001), customer or guest email, delivery details, subtotal/delivery/total in kobo, status (`pending_payment` → `paid` → `processing` → `ready` → `shipped` → `delivered`, or `cancelled`/`refunded`). |
| `order_items` | Artwork, title and unit price **copied at purchase**, quantity. |
| `order_status_history` | Every status change with time and note. Powers order tracking. |
| `payments` | Paystack `reference` (unique), amount, status, channel, `paid_at`, raw verify response. |
| `payment_events` | Each webhook event recorded once (unique event key) for idempotency and audit. |
| `commissions` | Artwork type, idea, dimensions, budget range, deadline, contact details, status (`new` → `reviewing` → `quoted` → `accepted` → `in_progress` → `completed`, or `declined`), quote amount, admin notes. |
| `commission_images` | Reference uploads in a **private** bucket; viewable only by the customer and admins via signed URLs. |
| `lessons` | Programme name, audience, schedule, fee, capacity, open/closed. |
| `lesson_registrations` | Lesson, student and guardian details, status. |
| `enquiries` | Contact form messages and status. |
| `newsletter_subscribers` | Email unique, consent time, unsubscribed flag. |
| `notifications` | In-app notifications for customers (order paid, shipped, quote ready…). |
| `site_content` | Key/value blocks for editable page copy. |

RLS summary: anyone can read **published** artworks, categories, services, open lessons and site content. Customers can read and write only their own profile, addresses, orders, commissions, saved artworks and notifications. Inserts from public forms go through server actions with validation and rate limiting. Admins can read and write everything; only the owner can change roles.

---

## 3. Design system

The brand already exists on Henry's flyer: deep navy, champagne gold, a classic serif. The site keeps that identity but translates it into a calm gallery layout: lots of ivory space, so the artwork carries the colour.

### Colour

| Token | Hex | Use |
|---|---|---|
| `navy` | #111D2D | Primary brand colour, header on dark sections, primary buttons, footer |
| `gold` | #C6A15B | Accents **on navy only**: rules, icons, small labels, focus ring, active nav |
| `gold-deep` | #8A6A2F | Gold for text on ivory (passes WCAG AA, 4.8:1) |
| `ivory` | #F8F6F0 | Page background |
| `paper` | #FFFFFF | Cards, forms, image mats |
| `charcoal` | #292929 | Body text |
| `stone` | #6B665C | Secondary text |
| `line` | #E5DFD2 | Hairline borders and dividers |
| `success` / `warning` / `danger` | #2E6B4A / #9A6A12 / #A23B2E | Status only, never decoration |

**Contrast rule (important):** champagne gold on ivory is only about 2.2:1, so it fails accessibility for text. Gold text appears on navy (about 7:1); on ivory we use `gold-deep`. The site has one deliberate light theme; there is no dark mode, because artwork colours must look the same for everyone.

### Typography

- **Playfair Display** for headings and the wordmark. **Inter** for everything else. Both loaded with `next/font` (self-hosted, no layout shift).
- Scale (desktop / mobile):

| Style | Font | Size / line height |
|---|---|---|
| Display (hero) | Playfair 500 | 64/72 · 40/48 |
| H1 | Playfair 500 | 48/56 · 34/42 |
| H2 | Playfair 500 | 36/44 · 28/36 |
| H3 | Playfair 500 | 24/32 · 22/30 |
| Body large | Inter 400 | 18/30 |
| Body | Inter 400 | 16/26 |
| Small | Inter 400 | 14/22 |
| Eyebrow / label | Inter 500, uppercase, 0.16em tracking | 12/16 |
| Price | Inter 500, tabular figures | 16–20 |

Running text is capped at about 65 characters per line.

### Spacing, grid and shape

- 4 px base unit. Common steps: 8, 12, 16, 24, 32, 48, 64, 96, 128.
- Container max 1280 px; side gutters 16 px (mobile), 24 px (tablet), 40 px (desktop).
- Section spacing: 64 px mobile, 96–128 px desktop.
- 12-column grid on desktop, 6 on tablet, 4 on mobile.
- Corners: 2 px (almost square, like a frame). Shadows: none on cards; a single soft shadow for menus and dialogs. Separation comes from hairlines and space.
- Artwork images sit on a white mat with a 1 px hairline, echoing a framed print. Aspect ratios are kept, never cropped to squares on detail pages.

### Motion

- 200–300 ms, ease-out. Images fade in as they load; sections rise 8 px and fade in once; artwork images zoom 3% on hover.
- Page transitions are instant (no full-page animation). All motion is switched off for `prefers-reduced-motion`.

### Core components

Button (primary navy, secondary outline, text link; sizes md/sm, height 44/36), IconButton, Input, Textarea, Select, Checkbox, Radio, FileUpload (drag-and-drop, preview, size/type check), PriceTag, AvailabilityBadge (Available / Reserved / Sold), StatusBadge (orders, commissions), ArtworkCard, CategoryTile, SectionHeading (eyebrow + title + intro), Breadcrumbs, Pagination, Tabs, Dialog (confirmations), Drawer (mobile nav, filters, cart preview), Toast, Skeleton, EmptyState, ErrorState, DataTable (admin), StatCard (admin).

Every interactive component has visible focus (2 px gold-deep ring on ivory, gold on navy), a disabled state and a loading state.

---

## 4. Page structure

| # | Page | Route | Notes |
|---|---|---|---|
| 1 | Homepage | `/` | See section 5 |
| 2 | About Henry | `/about` | Biography, portrait, studio, process, visit details |
| 3 | Artwork Shop | `/shop` | Search, category, price range, availability, sort (newest, price ↑↓); filters in URL so results can be shared |
| 4 | Artwork Categories | `/collections`, `/collections/[slug]` | Category landing pages with their own SEO text |
| 5 | Artwork Details | `/artwork/[slug]` | Gallery with zoom, title, price, availability, medium, size, year, story, add to cart, save, "ask about this piece" on WhatsApp, related works |
| 6 | Shopping Cart | `/cart` | Line items, quantity for prints only, live server-checked prices, availability warnings |
| 7 | Checkout | `/checkout` | Contact, delivery or pickup, address, order summary, pay with Paystack |
| 8 | Payment result | `/checkout/success`, `/checkout/failed` | Success shows only after server verification; pending state if webhook hasn't arrived yet |
| 9 | Commission | `/commission` | Multi-step form: type → idea and references → size and budget → contact → review |
| 10 | Services | `/services` | Painting, Pencil Drawing, Sculpture, Printing, Art Lessons; each with what to expect and a clear next step |
| 11 | Art Lessons | `/lessons` | Programmes, schedule, fees and registration form |
| 12 | Contact | `/contact` | Form, WhatsApp, phone, socials, address, map link, hours |
| 13 | Customer Account | `/account` | Overview, profile, settings, addresses |
| 14 | Order History | `/account/orders`, `/account/orders/[number]` | |
| 15 | Order Tracking | `/track-order` | Public: order number + email; timeline from status history |
| 16 | Privacy Policy | `/privacy` | Draft for Henry's review; NDPA 2023 (Nigeria) aware |
| 17 | Terms and Conditions | `/terms` | Built from Henry's real policies |
| – | Auth | `/login`, `/register`, `/forgot-password`, `/reset-password` | |
| – | Customer extras | `/account/commissions`, `/account/saved`, `/account/notifications` | |
| – | Admin | `/admin/...` | See section 7 |
| – | System | `not-found`, `error`, `sitemap.xml`, `robots.txt` | |

### Navigation

- **Header (desktop):** wordmark left; Shop, Collections, Commission, Services, Lessons, About centred; search, account, saved and cart icons right. Transparent over the hero, solid ivory with a hairline once scrolled.
- **Header (mobile):** wordmark, cart, menu. Menu opens a full-height drawer with the same links plus Contact and WhatsApp.
- **Footer (navy):** wordmark and tagline; Shop / Studio / Help link columns; contact block (address, WhatsApp, socials); newsletter field; legal links and copyright.

---

## 5. Homepage design

Order of sections, top to bottom:

1. **Header** as above.
2. **Hero (editorial split).** Left: eyebrow "Studio & Gallery · Awka", display headline built on the tagline (*Every great design begins with a story.*), two-sentence introduction, buttons **Explore the collection** (primary) and **Commission a piece** (outline). Right: one large featured artwork on its mat with a caption (title, medium, size). Admin chooses the hero artwork. On mobile the image comes first, then text.
3. **Featured works.** Eyebrow + "Featured works", 4–8 admin-flagged artworks in a quiet grid (asymmetric on desktop: one tall, others regular). Each card: image, title, medium, price or "Sold". Link: View all works.
4. **Browse by category.** Painting, Pencil Drawing, Sculpture, Prints as image tiles with names; each opens its collection page.
5. **Meet Henry.** Portrait left, short introduction right, link to About. Uses Henry's real bio only.
6. **Services.** Five services in a row (stacked on mobile): name, one line, link. Painting, Pencil Drawing, Sculpture, Printing, Art Lessons.
7. **Commission band (navy).** "Have a story to tell?" short text, three steps (Share your idea → Receive a quote → Watch it come to life), button **Start a commission**, secondary WhatsApp link.
8. **Art lessons.** Image of a class, who it's for, next intake if set, button **Register for lessons**.
9. **Testimonials.** Only real ones entered by admin; hidden if none.
10. **From the studio (social).** 6 admin-picked images linking to Henry's Instagram/TikTok. (Instagram's API needs business-account approval; curated images avoid a broken feed.)
11. **Newsletter.** One field, one button, short promise of what subscribers get and how often.
12. **Footer.**

The first screen (hero) must say, without scrolling: who Henry is, that the work is for sale, and how to commission.

---

## 6. Customer journeys

**Buy an artwork**
Home or Shop → filter/search → Artwork page → Add to cart → Cart (prices re-checked) → Checkout (email, phone, delivery or pickup) → Paystack → back to `/checkout/success?reference=…` → server verifies with Paystack → order marked paid, artwork marked sold, confirmation email and notification → customer can track the order.
If the customer closes the tab after paying, the webhook still completes the order.

**Commission a piece**
Commission page → choose type (painting, pencil portrait, sculpture, other) → describe idea and upload up to 5 reference images → size, deadline, budget range → contact details → review and submit → confirmation screen and email → admin reviews and sends a quote → customer sees status in their account (or by email) → accepts → status updates through to completion. Payment for commissions is arranged after the quote (phase 5 can add a Paystack payment link per quote).

**Register for lessons**
Lessons page → choose programme → form (student name, age group, guardian if under 18, phone, preferred schedule) → confirmation → admin confirms and contacts.

**Track an order**
Track Order page → order number + email → timeline. Signed-in customers see the same timeline in their account.

**Ask a question**
Any artwork or service page has "Ask on WhatsApp" with a prefilled message naming the item, plus the contact form.

---

## 7. Administrator dashboard

Layout: navy sidebar (collapsible to a top bar with menu on mobile), ivory content area, page title and primary action at the top of every screen.

| Section | What admins can do |
|---|---|
| **Overview** | Sales this month and all-time, orders awaiting action, new commissions, new enquiries, lesson registrations, best-selling categories, recent activity |
| **Orders** | List with filters (status, date, payment); order detail with items, customer, payment record, status changes (each logged and optionally emailed), notes |
| **Artworks** | Create/edit with multiple image upload (drag to reorder, alt text), price, stock, kind, category, featured; Publish, Unpublish, Delete (with confirmation; sold works can be archived, not deleted) |
| **Categories** | Add, rename, reorder, set image and SEO text |
| **Services** | Edit descriptions and images |
| **Commissions** | Pipeline by status; view references; write quote and notes; change status |
| **Lessons** | Manage programmes; view and confirm registrations; export CSV |
| **Enquiries** | Inbox with read/answered status |
| **Customers** | Customer list, their orders and commissions |
| **Content** | Edit homepage hero, About page, testimonials, studio images, contact details |
| **Analytics** | Page views and top artworks via Vercel Analytics; sales charts from orders |
| **Team** (owner only) | Invite/remove admins, change roles |

Every destructive action asks for confirmation. Every change records who made it.

---

## 8. Responsive strategy

- Mobile-first CSS. Breakpoints: 640 (sm), 768 (md), 1024 (lg), 1280 (xl).
- **Shop grid:** 2 columns mobile, 3 tablet, 4 desktop. Filters in a side column on desktop, a bottom drawer with "Show N results" on mobile.
- **Artwork page:** image gallery full width on mobile with swipe; sticky purchase panel beside the gallery on desktop; sticky "Add to cart" bar on mobile.
- **Forms:** single column, large touch targets (44 px minimum), correct keyboard types (`tel`, `email`), inline validation.
- **Admin:** tables turn into stacked cards under 768 px; key actions remain reachable.
- **Images:** `next/image` with responsive `sizes`, AVIF/WebP, lazy-loaded below the fold, blur placeholders. Hero image is prioritised.
- Tested at 360, 390, 768, 1024, 1440 px widths, with keyboard only, and with a screen reader on key journeys.

---

## 9. Development plan

| Phase | Deliverable | Needs from you |
|---|---|---|
| 1. Foundation ✅ | Next.js 16 + TypeScript + Tailwind v4 project, brand tokens, fonts, folder structure, GitHub repo | — |
| 2. UI/UX ✅ (this document) | Design system, page structure, homepage, journeys, admin, responsive plan | **Your approval** |
| 3. Frontend ✅ | All public pages and components with real business details, using clearly marked sample artwork data until Supabase is connected | Artwork photos and details if available |
| 4. Backend ✅ | Supabase project, migrations, RLS, storage buckets, auth, server data layer | A Supabase project (free tier is fine to start) and its keys |
| 5. Commerce | Cart, checkout, Paystack initialize/verify/webhook, orders, tracking, emails | Paystack account (test keys first), email provider, delivery rules |
| 6. Admin ✅ | Full dashboard for Henry and the project manager | Both admins' email addresses |
| 7. Testing | Journey tests, security review, RLS tests, Paystack test-mode payments, mobile and accessibility checks, Lighthouse | — |
| 8. Deployment | Vercel project, environment variables, domain, Paystack live keys, webhook URL | Domain name; Vercel access |

### Open questions for approval

1. ~~Is guest checkout acceptable, with accounts optional?~~ **Decided 8 Dec 2026: yes.** Customers can buy without an account; accounts stay optional.
2. Delivery: **Decided 8 Dec 2026: delivery to anywhere in Nigeria.** Fees are charged **by zone** (e.g. Anambra / South-East / rest of Nigeria), with zones and amounts set by admins in the dashboard; no amounts are hard-coded. Shop pickup in Awka is an admin on/off setting until Henry confirms.
3. Will prints be sold online with stock, or only originals at first?
4. Commission payments: quote then Paystack link (recommended), or arranged offline?
5. The GitHub repo description says "residential and commercial painting services, custom murals" — should it be updated to describe the art studio?
