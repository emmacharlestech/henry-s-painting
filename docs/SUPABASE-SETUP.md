# Connecting Supabase

The site runs in **preview mode** until these steps are done: sample catalogue, forms sent by WhatsApp, no accounts.
After them, forms save to the database, accounts work, and the catalogue comes from Supabase (empty until admins add artworks in Phase 6).

## 1. Create the project

1. Sign in at [supabase.com](https://supabase.com) and click **New project**.
2. Name: `henrys-art`. Region: **West EU (London)** or the closest to Nigeria. Save the database password somewhere safe.

## 2. Create the database

1. In the project, open **SQL Editor → New query**.
2. Paste the whole of [`supabase/migrations/20261208000001_init.sql`](../supabase/migrations/20261208000001_init.sql) and click **Run**. It should finish with "Success. No rows returned".
3. New query: paste [`supabase/migrations/20261208000002_grants.sql`](../supabase/migrations/20261208000002_grants.sql) and **Run**. New Supabase projects no longer expose tables to the API automatically; this grants exactly the access the site needs (RLS still controls rows).
4. New query: paste [`supabase/seed.sql`](../supabase/seed.sql) and **Run**. This adds the four collections and five services only.
5. Check **Table Editor**: you should see `artworks`, `orders`, `commissions` and the other tables, each marked **RLS enabled**.

Alternatively, put the Session pooler connection string in `.env.local` as `SUPABASE_DB_URL` and run `node scripts/db-apply.mjs`, which applies every migration once and the seed.

## 3. Authentication settings

**Authentication → URL Configuration**

| Setting | Value |
|---|---|
| Site URL | The live site address (for now `http://localhost:3000`; change it at launch) |
| Redirect URLs | `http://localhost:3000/**` and, once deployed, `https://<your-domain>/**` and `https://*-<vercel-team>.vercel.app/**` |

**Authentication → Sign In / Providers → Email**: keep **Confirm email** on.

Supabase's built-in email sender is limited to a few emails per hour. Before launch, connect a real sender under **Authentication → Emails → SMTP** (Phase 5 sets this up together with order emails).

## 4. Keys on your computer

1. **Project Settings → API Keys**. Copy the **Project URL**, the **publishable** key and the **secret** key.
2. In the project folder, copy `.env.example` to `.env.local` and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
```

`.env.local` is ignored by git and never leaves your computer. **Do not paste the secret key into chat, email or GitHub.** Anyone with it can read and change all data.

## 5. Make Henry the owner

1. Henry registers on the site at `/register` and confirms his email.
2. In **SQL Editor**, run (with his email):

```sql
update public.profiles set role = 'owner'
where id = (select id from auth.users where email = 'henry@example.com');
```

The project manager registers the same way; Henry (or this SQL) then sets their role to `admin`.
Only an owner can change roles, and the last owner can't be removed.

## 6. Check it works

Automated checks (both clean up after themselves):

- `node scripts/verify-backend.mjs`: 31 checks of tables, seed data, storage, RLS isolation between customers and role protection.
- `npm run build && npm start`, then `node scripts/e2e.mjs`: drives Chrome through the contact, lesson, commission (with photo) and newsletter forms, sign in, profile update and sign out, and confirms each in the database.

By hand, run `npm run dev`, then:

- Register a test account, confirm the email, sign in and see `/account`.
- Send a contact message, a lesson registration and a commission with a photo. They appear in **Table Editor** (`enquiries`, `lesson_registrations`, `commissions`, `commission_images`) and the photo in **Storage → commission-references**.

## Security summary

- Row Level Security is on for every table. Visitors can read only published catalogue data.
- Customers can read only their own profile, orders, commissions, saved artworks and notifications.
- Public forms write through server code with the secret key, after validation, a hidden bot trap and a per-connection rate limit.
- Commission photos go to a **private** bucket using one-time upload links; only admins can view them.
- Only owners can change roles; enforced by a database trigger, not just the UI.
