-- All-In Inference — Row Level Security (docs/ARCHITECTURE.md, Security)
--
-- anon:          no insert/update/delete anywhere; select only the analytic columns of responses
--                (no device_id, no answers, no sessions).
-- authenticated: hosts read/manage only their own sessions and read the responses/answers in them.
-- service_role:  bypasses RLS; used only by Server Actions (all writes).

alter table public.sessions  enable row level security;
alter table public.responses enable row level security;
alter table public.answers   enable row level security;

-- ── Table privileges (defence in depth on top of RLS) ─────────────────────
revoke all on public.sessions, public.responses, public.answers from anon, authenticated;

-- anon: analytic columns of responses only
grant select (id, session_id, mean_error, key_decision_correct, played_before, device_type, flagged, created_at)
  on public.responses to anon;

-- authenticated hosts: read everything in their own sessions; manage their sessions
grant select, insert, update, delete on public.sessions to authenticated;
grant select on public.responses, public.answers to authenticated;

-- ── Policies ───────────────────────────────────────────────────────────────
create policy "anon reads analytic response rows"
  on public.responses for select to anon
  using (true);

create policy "hosts manage their own sessions"
  on public.sessions for all to authenticated
  using ((select auth.uid()) = host_id)
  with check ((select auth.uid()) = host_id);

create policy "hosts read responses in their sessions"
  on public.responses for select to authenticated
  using (exists (
    select 1 from public.sessions s
    where s.id = responses.session_id and s.host_id = (select auth.uid())
  ));

create policy "hosts read answers in their sessions"
  on public.answers for select to authenticated
  using (exists (
    select 1
    from public.responses r
    join public.sessions s on s.id = r.session_id
    where r.id = answers.response_id and s.host_id = (select auth.uid())
  ));
