-- New Supabase projects no longer grant table privileges to the API roles automatically,
-- so every role's access is explicit. service_role (Server Actions only; bypasses RLS)
-- needs full access to the app tables. anon / authenticated grants live in the RLS migration.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.sessions, public.responses, public.answers to service_role;
grant usage on type public.session_status, public.device_type, public.decision to anon, authenticated, service_role;
