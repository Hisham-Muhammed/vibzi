-- Vibzi database schema. Run this once in Supabase:
-- Dashboard -> SQL Editor -> New query -> paste this -> Run.
--
-- Design: the Vibzi server talks to Supabase with the SERVICE ROLE key
-- (server-only secret). Row Level Security is enabled with NO public
-- policies, so the anon/public key can read/write nothing. All access
-- goes through the server, which enforces mutual visibility and only
-- ever returns approximate distance buckets.

create table if not exists public.vibzi_users (
  google_sub    text primary key,          -- Google account id (stable)
  email         text,
  name          text not null default 'Vibzi user',
  photo_url     text,                      -- Google photo URL or small data URL
  handles       jsonb not null default '[]'::jsonb,  -- [{platform, value}] instagram/snapchat only
  gender        text check (gender in ('female', 'male')),  -- optional, self-declared; null = not set
  status        text,                      -- optional short status mood (<=60 chars)
  campus        text,                      -- optional campus/college name (<=60 chars)
  voice_status  text,                      -- optional <=10s voice note data URL (~300KB cap)
  streak_days   int not null default 0,    -- consecutive IST days going visible
  last_visible_date date,
  lat           double precision,          -- last fix; never sent to other users
  lng           double precision,
  visible_until timestamptz,               -- null/past = hidden (auto-hide)
  last_fix_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists vibzi_users_visible_idx
  on public.vibzi_users (visible_until)
  where visible_until is not null;

alter table public.vibzi_users enable row level security;

-- Intentionally no policies for anon/authenticated roles:
-- only the service role (used by the Vibzi server) can access this table.

grant select, insert, update, delete on public.vibzi_users to service_role;

-- Chat: messages + blocks. Same rules as vibzi_users: RLS on, no public
-- policies, only the server (service_role) can touch these tables.
create table if not exists public.vibzi_messages (
  id            bigint generated always as identity primary key,
  sender_sub    text not null,
  recipient_sub text not null,
  body          text not null check (char_length(body) between 1 and 500),
  created_at    timestamptz not null default now(),
  read_at       timestamptz
);
create index if not exists vibzi_messages_pair_idx
  on public.vibzi_messages (sender_sub, recipient_sub, created_at);
create index if not exists vibzi_messages_recipient_idx
  on public.vibzi_messages (recipient_sub, read_at);
alter table public.vibzi_messages enable row level security;
grant select, insert, update, delete on public.vibzi_messages to service_role;

create table if not exists public.vibzi_blocks (
  blocker_sub text not null,
  blocked_sub text not null,
  created_at  timestamptz not null default now(),
  primary key (blocker_sub, blocked_sub)
);
alter table public.vibzi_blocks enable row level security;
grant select, insert, update, delete on public.vibzi_blocks to service_role;

-- Existing installs: add the optional gender column (safe to re-run).
alter table public.vibzi_users
  add column if not exists gender text check (gender in ('female', 'male'));

-- Existing installs: optional status mood + campus (safe to re-run).
alter table public.vibzi_users add column if not exists status text;
alter table public.vibzi_users add column if not exists campus text;

-- Reports: user-submitted safety reports (reason + optional note).
-- Same rules: RLS on, no public policies, only service_role (server).
-- Reporting also auto-blocks the reported user (vibzi_blocks row).
create table if not exists public.vibzi_reports (
  id            bigint generated always as identity primary key,
  reporter_sub  text not null,
  reported_sub  text not null,
  reason        text not null check (reason in ('spam', 'harassment', 'fake-profile', 'other')),
  note          text check (char_length(note) <= 200),
  created_at    timestamptz not null default now()
);
create index if not exists vibzi_reports_reporter_idx
  on public.vibzi_reports (reporter_sub, created_at);
create index if not exists vibzi_reports_reported_idx
  on public.vibzi_reports (reported_sub, created_at);
alter table public.vibzi_reports enable row level security;
grant select, insert, update, delete on public.vibzi_reports to service_role;

-- Existing installs: voice status + streak (safe to re-run).
alter table public.vibzi_users add column if not exists voice_status text;
alter table public.vibzi_users add column if not exists streak_days int not null default 0;
alter table public.vibzi_users add column if not exists last_visible_date date;

-- Private visitor analytics (admin-only /stats.html page).
-- Daily counters + hashed unique visitors. Raw IPs are never stored:
-- hash = HMAC(date + IP + user-agent) with the server secret as salt,
-- so hashes rotate daily. Same rules: RLS on, no public policies,
-- only service_role (the Vibzi server) can touch these tables.
create table if not exists public.vibzi_stats (
  date     date primary key,
  visits   int not null default 0,  -- real page opens (bots/pings excluded)
  uniques  int not null default 0,  -- unique visitors that day
  signups  int not null default 0,  -- first-ever logins
  visible  int not null default 0,  -- Go-visible taps (not heartbeat)
  messages int not null default 0   -- chat messages + waves sent
);
alter table public.vibzi_stats enable row level security;
grant select, insert, update, delete on public.vibzi_stats to service_role;

create table if not exists public.vibzi_visitors (
  date date not null,
  hash text not null,               -- daily-rotating visitor hash, not an IP
  primary key (date, hash)
);
alter table public.vibzi_visitors enable row level security;
grant select, insert, update, delete on public.vibzi_visitors to service_role;

-- Atomic daily counter increment, called by the server via RPC.
create or replace function public.vibzi_bump_stat(p_date date, p_field text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_field not in ('visits', 'uniques', 'signups', 'visible', 'messages') then
    raise exception 'bad stat field: %', p_field;
  end if;
  insert into public.vibzi_stats (date) values (p_date)
    on conflict (date) do nothing;
  execute format(
    'update public.vibzi_stats set %I = %I + 1 where date = $1',
    p_field, p_field) using p_date;
end;
$$;
revoke all on function public.vibzi_bump_stat(date, text) from public, anon, authenticated;
grant execute on function public.vibzi_bump_stat(date, text) to service_role;

-- Web Push subscriptions (waves/messages/new-nearby alerts).
create table if not exists public.vibzi_push_subs (
  id bigint generated always as identity primary key,
  google_sub text not null,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists vibzi_push_subs_user_idx
  on public.vibzi_push_subs (google_sub);
alter table public.vibzi_push_subs enable row level security;
grant select, insert, update, delete on public.vibzi_push_subs to service_role;
