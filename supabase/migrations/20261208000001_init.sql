-- Henry's Art: initial schema
-- Tables, constraints, indexes, triggers, Row Level Security and storage policies.
-- Every table has RLS enabled. Public visitors can read only published catalogue data.
-- Writes from public forms and checkout go through server code using the service role,
-- after validation and rate limiting, so no table accepts anonymous inserts directly.

set check_function_bodies = off;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('customer', 'admin', 'owner');
create type public.artwork_kind as enum ('original', 'print');
create type public.artwork_availability as enum ('available', 'reserved', 'sold');
create type public.order_status as enum ('pending_payment', 'paid', 'processing', 'ready', 'shipped', 'delivered', 'cancelled', 'refunded');
create type public.payment_status as enum ('initialized', 'success', 'failed', 'abandoned', 'reversed');
create type public.fulfilment_method as enum ('delivery', 'pickup');
create type public.commission_status as enum ('new', 'reviewing', 'quoted', 'accepted', 'in_progress', 'completed', 'declined', 'cancelled');
create type public.registration_status as enum ('new', 'confirmed', 'waitlisted', 'cancelled');
create type public.enquiry_status as enum ('new', 'in_progress', 'answered', 'archived');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Profiles and roles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 20),
  role public.user_role not null default 'customer',
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_role_idx on public.profiles (role) where role <> 'customer';

-- Role checks used by RLS. SECURITY DEFINER so they can read profiles without recursion.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('admin', 'owner'));
$$;

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'owner');
$$;

revoke execute on function public.is_admin() from anon;
revoke execute on function public.is_owner() from anon;

-- Create a profile for every new auth user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    nullif(left(new.raw_user_meta_data ->> 'full_name', 120), ''),
    nullif(left(new.raw_user_meta_data ->> 'phone', 20), '')
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only an owner may change roles, and the last owner cannot be demoted.
-- Changes made without a signed-in user (SQL editor, service role) are allowed,
-- which is how the first owner is created.
create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role then
    if (select auth.uid()) is not null and not public.is_owner() then
      raise exception 'Only an owner can change roles' using errcode = '42501';
    end if;
    if old.role = 'owner' and (select count(*) from public.profiles where role = 'owner') <= 1 then
      raise exception 'Cannot remove the last owner' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_profile_role();
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  label text check (char_length(label) <= 40),
  recipient_name text not null check (char_length(recipient_name) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 20),
  line1 text not null check (char_length(line1) between 3 and 200),
  line2 text check (char_length(line2) <= 200),
  city text not null check (char_length(city) between 2 and 80),
  state text not null check (char_length(state) between 2 and 40),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);
create unique index addresses_one_default on public.addresses (user_id) where is_default;
create trigger addresses_updated_at before update on public.addresses
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 60),
  description text check (char_length(description) <= 500),
  image_path text,
  sort_order int not null default 0,
  is_published boolean not null default true,
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

create table public.artworks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 2 and 120),
  category_id uuid references public.categories (id) on delete set null,
  kind public.artwork_kind not null default 'original',
  medium text check (char_length(medium) <= 120),
  dimensions text check (char_length(dimensions) <= 80),
  year int check (year between 1900 and 2100),
  description text check (char_length(description) <= 2000),
  story text check (char_length(story) <= 5000),
  price_kobo bigint not null check (price_kobo >= 0),
  stock int not null default 1 check (stock >= 0),
  availability public.artwork_availability not null default 'available',
  reserved_until timestamptz,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  search tsvector generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(medium, '') || ' ' || coalesce(description, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint originals_single_stock check (kind <> 'original' or stock <= 1)
);
create index artworks_listing_idx on public.artworks (is_published, availability, created_at desc);
create index artworks_category_idx on public.artworks (category_id) where is_published;
create index artworks_price_idx on public.artworks (price_kobo) where is_published;
create index artworks_featured_idx on public.artworks (created_at desc) where is_published and is_featured;
create index artworks_search_idx on public.artworks using gin (search);
create trigger artworks_updated_at before update on public.artworks
  for each row execute function public.set_updated_at();

create table public.artwork_images (
  id uuid primary key default gen_random_uuid(),
  artwork_id uuid not null references public.artworks (id) on delete cascade,
  storage_path text not null,
  alt_text text not null check (char_length(alt_text) between 3 and 200),
  width int check (width > 0),
  height int check (height > 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index artwork_images_artwork_idx on public.artwork_images (artwork_id, sort_order);

create table public.saved_artworks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  artwork_id uuid not null references public.artworks (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, artwork_id)
);
create index saved_artworks_artwork_idx on public.saved_artworks (artwork_id);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 60),
  summary text not null check (char_length(summary) <= 300),
  details text[] not null default '{}',
  cta_label text not null,
  cta_href text not null check (cta_href like '/%'),
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger services_updated_at before update on public.services
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Site settings, content and delivery
-- ---------------------------------------------------------------------------
create table public.site_settings (
  id boolean primary key default true check (id),
  pickup_enabled boolean not null default false,
  pickup_note text,
  contact_email text,
  opening_hours text,
  instagram_url text check (instagram_url is null or instagram_url like 'https://%'),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

create table public.site_content (
  key text primary key check (key ~ '^[a-z0-9_.]+$'),
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create trigger site_content_updated_at before update on public.site_content
  for each row execute function public.set_updated_at();

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  states text[] not null check (cardinality(states) > 0),
  fee_kobo bigint not null check (fee_kobo >= 0),
  estimated_days text check (char_length(estimated_days) <= 40),
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger delivery_zones_updated_at before update on public.delivery_zones
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Orders and payments (checkout logic arrives in Phase 5)
-- ---------------------------------------------------------------------------
create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('HA-' || lpad(nextval('public.order_number_seq')::text, 6, '0')),
  user_id uuid references public.profiles (id) on delete set null,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text not null check (char_length(phone) between 7 and 20),
  full_name text not null check (char_length(full_name) between 2 and 120),
  fulfilment public.fulfilment_method not null default 'delivery',
  delivery_address jsonb,
  delivery_zone_id uuid references public.delivery_zones (id) on delete set null,
  subtotal_kobo bigint not null check (subtotal_kobo >= 0),
  delivery_kobo bigint not null default 0 check (delivery_kobo >= 0),
  total_kobo bigint not null,
  status public.order_status not null default 'pending_payment',
  customer_note text check (char_length(customer_note) <= 1000),
  admin_note text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_total_matches check (total_kobo = subtotal_kobo + delivery_kobo),
  constraint orders_address_for_delivery check (fulfilment = 'pickup' or delivery_address is not null)
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_email_idx on public.orders (lower(email));
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  artwork_id uuid references public.artworks (id) on delete set null,
  title text not null,
  kind public.artwork_kind not null,
  unit_price_kobo bigint not null check (unit_price_kobo >= 0),
  quantity int not null check (quantity > 0),
  created_at timestamptz not null default now()
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_artwork_idx on public.order_items (artwork_id);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  note text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null default 'paystack',
  reference text not null unique,
  amount_kobo bigint not null check (amount_kobo > 0),
  currency text not null default 'NGN',
  status public.payment_status not null default 'initialized',
  channel text,
  paid_at timestamptz,
  gateway_response jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

-- One row per provider event; the unique key makes webhook processing idempotent.
create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'paystack',
  event_key text not null unique,
  event_type text not null,
  reference text,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);
create index payment_events_reference_idx on public.payment_events (reference);

-- ---------------------------------------------------------------------------
-- Commissions, lessons, enquiries, newsletter
-- ---------------------------------------------------------------------------
create sequence public.commission_number_seq start 1001;

create table public.commissions (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('CM-' || lpad(nextval('public.commission_number_seq')::text, 6, '0')),
  user_id uuid references public.profiles (id) on delete set null,
  artwork_type text not null check (artwork_type in ('painting', 'pencil-drawing', 'sculpture', 'other')),
  idea text not null check (char_length(idea) between 20 and 4000),
  dimensions text check (char_length(dimensions) <= 120),
  deadline date,
  budget_range text not null check (char_length(budget_range) <= 60),
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 20),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  location text check (char_length(location) <= 120),
  status public.commission_status not null default 'new',
  quote_kobo bigint check (quote_kobo >= 0),
  quote_note text,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index commissions_status_idx on public.commissions (status, created_at desc);
create index commissions_user_idx on public.commissions (user_id, created_at desc);
create trigger commissions_updated_at before update on public.commissions
  for each row execute function public.set_updated_at();

create table public.commission_images (
  id uuid primary key default gen_random_uuid(),
  commission_id uuid not null references public.commissions (id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default now()
);
create index commission_images_commission_idx on public.commission_images (commission_id);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 80),
  audience text,
  description text,
  schedule text,
  fee_kobo bigint check (fee_kobo >= 0),
  capacity int check (capacity > 0),
  is_open boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger lessons_updated_at before update on public.lessons
  for each row execute function public.set_updated_at();

create table public.lesson_registrations (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references public.lessons (id) on delete set null,
  user_id uuid references public.profiles (id) on delete set null,
  student_name text not null check (char_length(student_name) between 2 and 120),
  age_group text not null check (age_group in ('child', 'teen', 'adult')),
  guardian_name text check (char_length(guardian_name) <= 120),
  phone text not null check (char_length(phone) between 7 and 20),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  interest text not null check (char_length(interest) <= 40),
  preferred_schedule text check (char_length(preferred_schedule) <= 40),
  notes text check (char_length(notes) <= 2000),
  status public.registration_status not null default 'new',
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint minors_need_guardian check (age_group = 'adult' or char_length(coalesce(guardian_name, '')) >= 2)
);
create index lesson_registrations_status_idx on public.lesson_registrations (status, created_at desc);
create index lesson_registrations_user_idx on public.lesson_registrations (user_id);
create trigger lesson_registrations_updated_at before update on public.lesson_registrations
  for each row execute function public.set_updated_at();

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 20),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  topic text check (char_length(topic) <= 60),
  message text not null check (char_length(message) between 10 and 4000),
  status public.enquiry_status not null default 'new',
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index enquiries_status_idx on public.enquiries (status, created_at desc);
create trigger enquiries_updated_at before update on public.enquiries
  for each row execute function public.set_updated_at();

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  source text,
  consent_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);
create unique index newsletter_email_unique on public.newsletter_subscribers (lower(email));

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) <= 120),
  body text check (char_length(body) <= 1000),
  link text check (link is null or link like '/%'),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

-- Customers may only mark their own notifications read, not rewrite them.
create or replace function public.guard_notification_update()
returns trigger language plpgsql as $$
begin
  if not public.is_admin() and (
    new.title is distinct from old.title or new.body is distinct from old.body or
    new.link is distinct from old.link or new.user_id is distinct from old.user_id
  ) then
    raise exception 'Only read status can be changed' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger notifications_guard before update on public.notifications
  for each row execute function public.guard_notification_update();

-- ---------------------------------------------------------------------------
-- Audit log and rate limiting
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_entity_idx on public.audit_log (entity, entity_id, created_at desc);

create table public.rate_limit_hits (
  key text not null,
  hit_at timestamptz not null default now()
);
create index rate_limit_hits_idx on public.rate_limit_hits (key, hit_at desc);

-- Returns true and records a hit when under the limit; false when the limit is reached.
-- Called only from server code with the service role.
create or replace function public.check_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  recent int;
begin
  delete from public.rate_limit_hits where hit_at < now() - interval '1 day';
  select count(*) into recent from public.rate_limit_hits
    where key = p_key and hit_at > now() - make_interval(secs => p_window_seconds);
  if recent >= p_max then
    return false;
  end if;
  insert into public.rate_limit_hits (key) values (p_key);
  return true;
end $$;
revoke execute on function public.check_rate_limit(text, int, int) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.categories enable row level security;
alter table public.artworks enable row level security;
alter table public.artwork_images enable row level security;
alter table public.saved_artworks enable row level security;
alter table public.services enable row level security;
alter table public.site_settings enable row level security;
alter table public.site_content enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.commissions enable row level security;
alter table public.commission_images enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_registrations enable row level security;
alter table public.enquiries enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;
alter table public.rate_limit_hits enable row level security;

-- Profiles
create policy "Profiles: read own or admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "Profiles: update own or admin" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

-- Addresses
create policy "Addresses: owner manages" on public.addresses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Addresses: admin reads" on public.addresses for select to authenticated
  using ((select public.is_admin()));

-- Public catalogue
create policy "Categories: public reads published" on public.categories for select to anon, authenticated
  using (is_published or (select public.is_admin()));
create policy "Categories: admin writes" on public.categories for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Artworks: public reads published" on public.artworks for select to anon, authenticated
  using (is_published or (select public.is_admin()));
create policy "Artworks: admin writes" on public.artworks for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Artwork images: public reads published" on public.artwork_images for select to anon, authenticated
  using (exists (select 1 from public.artworks a where a.id = artwork_id and (a.is_published or (select public.is_admin()))));
create policy "Artwork images: admin writes" on public.artwork_images for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Saved: owner manages" on public.saved_artworks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "Services: public reads published" on public.services for select to anon, authenticated
  using (is_published or (select public.is_admin()));
create policy "Services: admin writes" on public.services for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Settings: public reads" on public.site_settings for select to anon, authenticated using (true);
create policy "Settings: admin writes" on public.site_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Content: public reads" on public.site_content for select to anon, authenticated using (true);
create policy "Content: admin writes" on public.site_content for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Zones: public reads active" on public.delivery_zones for select to anon, authenticated
  using (is_active or (select public.is_admin()));
create policy "Zones: admin writes" on public.delivery_zones for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Lessons: public reads open" on public.lessons for select to anon, authenticated
  using (is_open or (select public.is_admin()));
create policy "Lessons: admin writes" on public.lessons for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Orders: customers read their own; all writes happen on the server or by admins.
create policy "Orders: read own or admin" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "Orders: admin updates" on public.orders for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Order items: read with order" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or (select public.is_admin()))));
create policy "Order history: read with order" on public.order_status_history for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or (select public.is_admin()))));
create policy "Order history: admin adds" on public.order_status_history for insert to authenticated
  with check ((select public.is_admin()));

create policy "Payments: read with order" on public.payments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or (select public.is_admin()))));
create policy "Payment events: admin reads" on public.payment_events for select to authenticated
  using ((select public.is_admin()));

-- Commissions, registrations, enquiries: created on the server; owners read theirs; admins manage.
create policy "Commissions: read own or admin" on public.commissions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "Commissions: admin updates" on public.commissions for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Commission images: read own or admin" on public.commission_images for select to authenticated
  using (exists (select 1 from public.commissions c where c.id = commission_id and (c.user_id = (select auth.uid()) or (select public.is_admin()))));

create policy "Registrations: read own or admin" on public.lesson_registrations for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "Registrations: admin updates" on public.lesson_registrations for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Enquiries: read own or admin" on public.enquiries for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "Enquiries: admin updates" on public.enquiries for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Newsletter: admin manages" on public.newsletter_subscribers for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Notifications: read own" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "Notifications: mark own read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Notifications: admin creates" on public.notifications for insert to authenticated
  with check ((select public.is_admin()));

create policy "Audit: admin reads" on public.audit_log for select to authenticated
  using ((select public.is_admin()));
-- rate_limit_hits: no policies; only the service role and security-definer functions touch it.

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('artworks', 'artworks', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('commission-references', 'commission-references', false, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do nothing;

-- Artwork images: anyone can view (public bucket); only admins upload or change them.
create policy "Artwork files: admin uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'artworks' and (select public.is_admin()));
create policy "Artwork files: admin updates" on storage.objects for update to authenticated
  using (bucket_id = 'artworks' and (select public.is_admin()));
create policy "Artwork files: admin deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'artworks' and (select public.is_admin()));

-- Commission references are private. Uploads happen on the server; admins can read them,
-- customers see their own through short-lived signed URLs created on the server.
create policy "Commission files: admin reads" on storage.objects for select to authenticated
  using (bucket_id = 'commission-references' and (select public.is_admin()));
create policy "Commission files: admin deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'commission-references' and (select public.is_admin()));
