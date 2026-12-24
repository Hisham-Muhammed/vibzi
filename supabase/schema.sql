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
