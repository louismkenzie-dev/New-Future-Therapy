-- Feature Drop: the team area's log of what has changed on the NewFuture
-- Therapy website, course and app, so Laura, Esther and Louis can see what
-- is new and come back to it later. Each post: a title, a one-line summary,
-- the day it went live, who posted it, an optional write-up, screenshots
-- and an optional walkthrough video. Reads are per person (the "New"
-- badges). The team is emailed once, when a post is first published.
--
-- Screenshots can show member details, so files live in Vercel Blob under
-- updates/<post id>/ and are only ever streamed through
-- /admin/api/updates-file, which checks team sign-in first. The blob URLs
-- never reach the browser.
--
-- Service-role access only (like team_members): RLS on, no policies, no
-- grants. Every read and write goes through the team area's server code.
--
-- Rollback: supabase/rollbacks/20261217120000_feature_drops.rollback.sql

create table if not exists public.feature_drops (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  summary text not null check (char_length(summary) between 1 and 400),
  body text check (body is null or char_length(body) <= 20000),
  area text check (area is null or char_length(area) <= 40),
  went_live_on date not null,
  author_name text not null check (char_length(author_name) between 1 and 100),
  -- Blob pathnames (updates/<id>/<file>) of the screenshots, in order.
  images text[] not null default '{}',
  -- Blob pathname of an optional walkthrough video (MP4 / MOV / WebM).
  video_path text,
  created_by uuid references auth.users (id) on delete set null,
  emailed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.feature_drops is
  'Team-area Feature Drop posts: what changed on the site, course or app, and when it went live.';

create index if not exists feature_drops_live_idx
  on public.feature_drops (went_live_on desc, created_at desc);

drop trigger if exists feature_drops_updated_at on public.feature_drops;
create trigger feature_drops_updated_at before update on public.feature_drops
  for each row execute function public.set_updated_at();

create table if not exists public.feature_drop_reads (
  feature_drop_id uuid not null references public.feature_drops (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (feature_drop_id, user_id)
);

create index if not exists feature_drop_reads_user_idx on public.feature_drop_reads (user_id);

alter table public.feature_drops enable row level security;
alter table public.feature_drop_reads enable row level security;
revoke all on public.feature_drops from anon, authenticated;
revoke all on public.feature_drop_reads from anon, authenticated;
