-- Gender and sexual orientation, optional, on the member's account (Dec 2026).
--
-- Sexual orientation is special category data under UK GDPR (Article 9), so
-- it is kept only with the member's explicit consent: consented_at and
-- consent_version record when they agreed and to which wording
-- (IDENTITY_CONSENT_VERSION in src/lib/identity.ts). Removing the answers
-- deletes the row.
--
-- Only the member can read or change their row. It is deliberately NOT in
-- profiles, which an active partner can read. No admin page shows it.
-- Values are checked in the app server (src/lib/identity.ts), so the lists
-- can change without a migration.
--
-- To roll back: drop table public.member_identity;
-- The website and app treat a missing table as "nothing shared" and hide
-- the section.

create table if not exists public.member_identity (
  user_id                  uuid primary key references public.profiles (id) on delete cascade,
  gender                   text check (char_length(gender) <= 50),
  gender_description       text check (char_length(gender_description) <= 50),
  orientation              text check (char_length(orientation) <= 50),
  orientation_description  text check (char_length(orientation_description) <= 50),
  consented_at             timestamptz,
  consent_version          text,
  updated_at               timestamptz not null default now()
);

alter table public.member_identity enable row level security;

create policy "member_identity_own" on public.member_identity
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.member_identity from anon;
grant select, insert, update, delete on public.member_identity to authenticated;
