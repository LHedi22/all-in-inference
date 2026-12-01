-- All-In Inference — schema (docs/ARCHITECTURE.md, Data model)

create type public.session_status as enum ('open', 'closed');
create type public.device_type as enum ('touch', 'mouse');
create type public.decision as enum ('call', 'fold');

-- sessions: one per class / event run
create table public.sessions (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique check (code ~ '^[A-Z0-9]{4,8}$'),
  title            text not null check (char_length(title) between 1 and 80),
  host_id          uuid not null references auth.users (id) on delete cascade,
  hand_set_version text not null default 'v1',
  mu0              numeric not null default 0 check (mu0 between -100 and 100),
  p0               numeric not null default 0.5 check (p0 > 0 and p0 < 1),
  alpha            numeric not null default 0.05 check (alpha > 0 and alpha < 0.5),
  conf_level       numeric not null default 0.95 check (conf_level > 0.5 and conf_level < 1),
  status           public.session_status not null default 'open',
  created_at       timestamptz not null default now()
);
create index sessions_host_id_idx on public.sessions (host_id);

-- responses: one per player per session (the unit of analysis)
create table public.responses (
  id                   uuid primary key default gen_random_uuid(),
  session_id           uuid not null references public.sessions (id) on delete cascade,
  device_id            text not null check (char_length(device_id) between 8 and 64),
  mean_error           numeric not null check (mean_error between -100 and 100),
  key_decision_correct boolean not null,
  played_before        boolean not null,
  device_type          public.device_type not null,
  flagged              boolean not null default false,
  created_at           timestamptz not null default now(),
  unique (session_id, device_id)
);
create index responses_session_id_idx on public.responses (session_id);

-- answers: raw per-hand inputs
create table public.answers (
  response_id uuid not null references public.responses (id) on delete cascade,
  hand_index  smallint not null check (hand_index between 0 and 4),
  estimate    smallint not null check (estimate between 0 and 100),
  decision    public.decision not null,
  time_ms     integer not null check (time_ms >= 0),
  primary key (response_id, hand_index)
);

-- Transactional insert used by the submitResponse Server Action (service role only).
-- Re-checks that the session is open under a row lock, so closing a session wins any race.
create function public.submit_response(
  p_session_id uuid,
  p_device_id text,
  p_mean_error numeric,
  p_key_decision_correct boolean,
  p_played_before boolean,
  p_device_type public.device_type,
  p_flagged boolean,
  p_answers jsonb
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_status public.session_status;
  v_id uuid;
begin
  select status into v_status from public.sessions where id = p_session_id for share;
  if v_status is null then
    raise exception 'session_not_found' using errcode = 'P0002';
  elsif v_status <> 'open' then
    raise exception 'session_closed' using errcode = 'P0001';
  end if;

  if jsonb_array_length(p_answers) <> 5 then
    raise exception 'expected 5 answers' using errcode = '22023';
  end if;

  insert into public.responses
    (session_id, device_id, mean_error, key_decision_correct, played_before, device_type, flagged)
  values
    (p_session_id, p_device_id, p_mean_error, p_key_decision_correct, p_played_before, p_device_type, p_flagged)
  returning id into v_id;

  insert into public.answers (response_id, hand_index, estimate, decision, time_ms)
  select v_id,
         (a ->> 'hand_index')::smallint,
         (a ->> 'estimate')::smallint,
         (a ->> 'decision')::public.decision,
         (a ->> 'time_ms')::integer
  from jsonb_array_elements(p_answers) as a;

  return v_id;
end;
$$;

revoke all on function public.submit_response(uuid, text, numeric, boolean, boolean, public.device_type, boolean, jsonb)
  from public, anon, authenticated;
grant execute on function public.submit_response(uuid, text, numeric, boolean, boolean, public.device_type, boolean, jsonb)
  to service_role;

-- Live dashboard: push new responses over Realtime.
alter publication supabase_realtime add table public.responses;
