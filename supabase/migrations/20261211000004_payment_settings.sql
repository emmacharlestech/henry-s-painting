-- Paystack account details entered by the owner in Admin → Payments.
-- The secret key is encrypted by the app (AES-256-GCM) before it is stored, and this table has
-- RLS on with no policies and no grants: only the server's service role can read or write it.

create table public.payment_settings (
  id boolean primary key default true check (id),
  paystack_secret_enc text,
  -- Safe to show in the dashboard: "sk_live_…1a2b"
  paystack_key_hint text check (char_length(paystack_key_hint) <= 40),
  paystack_mode text check (paystack_mode in ('test', 'live')),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);

create trigger payment_settings_updated_at before update on public.payment_settings
  for each row execute function public.set_updated_at();

alter table public.payment_settings enable row level security;
revoke all on public.payment_settings from public, anon, authenticated;
grant select, insert, update, delete on public.payment_settings to service_role;
