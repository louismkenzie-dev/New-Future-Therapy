-- iOS app engagement features (Dec 2026): partner nudges, sharing choices,
-- check-ins over time.
--
-- 1. app_devices: the Expo push token for each phone a member is signed in
--    on. Members manage their own rows; the website reads them with the
--    service role only to send a partner nudge.
--
-- 2. app_settings: one row per member. Which nudges they want, and what
--    their partner may see (milestones, check-ins). No row = the defaults.
--
-- 3. connection_checkins: a quick daily "How am I? How are we?" on five
--    steps. No free text. A partner can read only the check-ins a member
--    chose to share, and only while the couple is active.
--
-- 4. app_nudges_sent: a record of nudges sent, so a module milestone is sent
--    once and pause nudges can be limited. Service role only.

create table if not exists public.app_devices (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  push_token    text not null unique,
  platform      text not null default 'ios' check (platform in ('ios', 'android')),
  created_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now()
);

create index if not exists app_devices_user on public.app_devices (user_id);

alter table public.app_devices enable row level security;

create policy "app_devices_own" on public.app_devices
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create table if not exists public.app_settings (
  user_id            uuid primary key references public.profiles (id) on delete cascade,
  -- Push nudges this member wants to receive.
  nudge_shares       boolean not null default true,
  nudge_milestones   boolean not null default true,
  nudge_responses    boolean not null default true,
  nudge_pauses       boolean not null default true,
  -- What this member lets their partner see.
  share_milestones   boolean not null default true,
  share_checkins     boolean not null default false,
  updated_at         timestamptz not null default now()
);

alter table public.app_settings enable row level security;

create policy "app_settings_own" on public.app_settings
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create table if not exists public.connection_checkins (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  -- The member's own calendar day (sent by the phone).
  checkin_date  date not null,
  -- "How am I?" 1 (struggling) to 5 (flourishing).
  wellbeing     smallint not null check (wellbeing between 1 and 5),
  -- "How are we?" 1 (distant) to 5 (connected).
  connection    smallint not null check (connection between 1 and 5),
  is_shared     boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, checkin_date)
);

create index if not exists connection_checkins_user on public.connection_checkins (user_id, checkin_date desc);

alter table public.connection_checkins enable row level security;

create policy "connection_checkins_own" on public.connection_checkins
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "connection_checkins_partner_shared" on public.connection_checkins
  for select to authenticated
  using (is_shared and user_id = public.active_partner_of((select auth.uid())));

create table if not exists public.app_nudges_sent (
  id            uuid primary key default gen_random_uuid(),
  sender_id     uuid not null references public.profiles (id) on delete cascade,
  recipient_id  uuid not null references public.profiles (id) on delete cascade,
  -- 'share' | 'milestone' | 'response' | 'pause'
  kind          text not null,
  -- What it was about, e.g. the module id for a milestone.
  ref           text not null default '',
  created_at    timestamptz not null default now()
);

create index if not exists app_nudges_sent_lookup on public.app_nudges_sent (sender_id, kind, ref, created_at desc);

alter table public.app_nudges_sent enable row level security;
-- No policies: service role only.
