-- Our Journey (7 Dec 2026): members' own journal entries, written with
-- prompts about each other, themselves and the course.
--
-- The text is AES-256-GCM encrypted by the website before it is saved
-- (src/lib/journey/dal.ts), like exercise answers and chat transcripts, so
-- raw database access yields no readable journaling. Owner-only: there is
-- deliberately no partner, therapist or admin read path.
--
-- Reflections on an entry runs on the member's iPhone (Apple's on-device
-- model) and is never saved here. Only words the member chooses to add to
-- their entry are saved, as part of the entry.
--
-- Undo: supabase/rollbacks/20261207120000_our_journey.rollback.sql

create table if not exists public.journey_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  topic      text not null default 'free'
    check (topic in ('each_other', 'yourself', 'the_course', 'free')),
  -- The prompt they wrote to, if any (fixed course wording, not secret).
  prompt     text,
  -- AES-256-GCM ciphertext (hex), encrypted at the application layer.
  content    text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists journey_entries_user_idx
  on public.journey_entries (user_id, created_at desc);

alter table public.journey_entries enable row level security;

drop policy if exists "journey_entries_own" on public.journey_entries;
create policy "journey_entries_own" on public.journey_entries
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop trigger if exists journey_entries_updated_at on public.journey_entries;
create trigger journey_entries_updated_at
  before update on public.journey_entries
  for each row execute function public.set_updated_at();
