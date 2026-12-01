-- Per-person team (admin) accounts, replacing the shared team password.
--
-- A team member is an ordinary Supabase auth user plus a row here. Rows are
-- written only by the server (service role) from the team area's Team page,
-- so a public sign-up can never make itself staff. A row starts 'invited'
-- and only becomes 'active' when the person opens the single-use link we
-- emailed them and chooses a password, which proves they own the inbox.
-- At that moment every other session on the account is revoked, so anyone
-- who had registered that address beforehand is signed out for good.
-- Service-role access only: RLS on, no policies, no grants.

create table if not exists public.team_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text not null,
  status text not null default 'invited' check (status in ('invited', 'active', 'removed')),
  invited_by_name text,
  activated_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.team_invites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.team_members (user_id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists team_invites_user_id_idx on public.team_invites (user_id);

alter table public.team_members enable row level security;
alter table public.team_invites enable row level security;
revoke all on public.team_members from anon, authenticated;
revoke all on public.team_invites from anon, authenticated;

-- Signs a user out everywhere (refresh tokens cascade with their session).
create or replace function public.revoke_user_sessions(target uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.sessions where user_id = target;
$$;

revoke all on function public.revoke_user_sessions(uuid) from public, anon, authenticated;
grant execute on function public.revoke_user_sessions(uuid) to service_role;
