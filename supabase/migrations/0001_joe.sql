-- Joe's four tables. Every row belongs to one Clerk user, and the database
-- itself refuses to show or change anyone else's.

create table public.people (
  user_id text primary key default (auth.jwt() ->> 'sub'),
  name text not null check (char_length(name) between 1 and 60),
  medication_kind text not null
    check (medication_kind in ('pill', 'suppository', 'enema', 'injection', 'infusion')),
  nickname text check (char_length(nickname) <= 40),
  habit text not null check (char_length(habit) <= 80),
  line_to_self text check (char_length(line_to_self) <= 200),
  small_step text check (small_step in ('walk', 'meal', 'bedtime')),
  reflection text check (char_length(reflection) <= 800),
  created_at timestamptz not null default now()
);

create table public.days (
  user_id text not null default (auth.jwt() ->> 'sub')
    references public.people (user_id) on delete cascade,
  day date not null, -- the person's local date, never UTC
  medication text check (medication in ('taken', 'missed', 'unsure')),
  gut text check (gut in ('good', 'okay', 'rough')),
  reason text
    check (reason in ('forgot', 'no_privacy', 'pointless', 'ran_out', 'unwell', 'other')),
  flags text[] not null default '{}',
  meals text[] not null default '{}',
  step_done boolean,
  recalled boolean not null default false, -- filled in later, from memory
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default (auth.jwt() ->> 'sub')
    references public.people (user_id) on delete cascade,
  cue_id text not null, -- an id from clinical/missed-days.yaml
  status text not null check (status in ('active', 'broken', 'rejected')),
  created_at timestamptz not null default now(),
  unique (user_id, cue_id) -- so a rejected cue can never come back as new
);

-- What the AI did, never what anyone said to it.
create table public.ai_calls (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default (auth.jwt() ->> 'sub'),
  job text not null,
  model text not null,
  result text not null,
  latency_ms integer not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  created_at timestamptz not null default now()
);
create index ai_calls_user_time on public.ai_calls (user_id, created_at desc);

alter table public.people enable row level security;
alter table public.days enable row level security;
alter table public.plans enable row level security;
alter table public.ai_calls enable row level security;

create policy "own people" on public.people for all to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id)
  with check ((select auth.jwt() ->> 'sub') = user_id);

create policy "own days" on public.days for all to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id)
  with check ((select auth.jwt() ->> 'sub') = user_id);

create policy "own plans" on public.plans for all to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id)
  with check ((select auth.jwt() ->> 'sub') = user_id);

-- Read and add only. No one can delete calls to get around the daily limit.
create policy "read own ai calls" on public.ai_calls for select to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id);
create policy "add own ai calls" on public.ai_calls for insert to authenticated
  with check ((select auth.jwt() ->> 'sub') = user_id);

revoke all on public.people, public.days, public.plans, public.ai_calls from anon, authenticated;
grant select, insert, update, delete on public.people, public.days, public.plans to authenticated;
grant select, insert on public.ai_calls to authenticated;
