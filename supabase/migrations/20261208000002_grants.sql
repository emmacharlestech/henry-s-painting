-- Henry's Art: table privileges for the Data API roles.
-- Newer Supabase projects no longer grant table access to anon/authenticated/service_role
-- automatically. These grants open the door; Row Level Security (migration 1) still
-- decides which rows each role can see or change.

grant usage on schema public to anon, authenticated, service_role;

-- Server code (secret key): full access. It bypasses RLS and is only used on the server.
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Visitors: read-only, and only the public catalogue tables. RLS limits rows to published ones.
grant select on
  public.categories, public.artworks, public.artwork_images, public.services,
  public.site_settings, public.site_content, public.delivery_zones, public.lessons
to anon;

-- Signed-in users: table access; RLS policies decide what each user may actually do.
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on public.rate_limit_hits from authenticated;
do $$ begin
  if to_regclass('public._migrations') is not null then
    execute 'revoke all on public._migrations from authenticated';
  end if;
end $$;

-- Role checks are called inside RLS policies, including ones visitors hit; they only
-- ever return true for signed-in admins/owners.
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_owner() to anon, authenticated;

-- Rate limiting is for server code only.
revoke execute on function public.check_rate_limit(text, int, int) from anon, authenticated;
grant execute on function public.check_rate_limit(text, int, int) to service_role;

-- Apply the same rules to tables added by future migrations.
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
