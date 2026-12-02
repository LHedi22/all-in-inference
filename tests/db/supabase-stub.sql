-- Minimal stand-in for what Supabase provides, so migrations run on plain Postgres (PGlite) in tests.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;
create table auth.users (id uuid primary key);
-- Supabase reads the caller's id from the JWT; tests set it with set_config('request.jwt.claim.sub', …).
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;

create publication supabase_realtime;

-- New Supabase projects (2026+) do NOT auto-grant table privileges to the API roles: the
-- migrations must grant everything explicitly. Mirror that here so a missing grant fails the tests.
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
