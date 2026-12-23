-- Feedback forms (23 Dec 2026): the public site form, and the tester module
-- check-in and final form. All of them live in programme_feedback beside the
-- existing professional form.
--
-- Safe to run before the code is deployed: it only adds columns, relaxes two
-- NOT NULLs and adds a trigger. Existing rows become form = 'professional'.
--
-- Undo: supabase/rollbacks/20261223120000_feedback_forms.rollback.sql

begin;

alter table public.programme_feedback
  add column if not exists form text not null default 'professional'
    check (form in ('professional', 'general', 'module', 'final')),
  -- Which module a check-in is about.
  add column if not exists module_id text,
  -- AES-256-GCM ciphertext (hex) of the answers as JSON, encrypted by the
  -- website before saving (src/lib/feedback/store.ts).
  add column if not exists answers text,
  -- When a tester agreed to us holding any sensitive details they share.
  add column if not exists consented_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

-- The site form can be sent without a name or email.
alter table public.programme_feedback alter column name drop not null;
alter table public.programme_feedback alter column email drop not null;

-- One check-in per person per module and one final form per person. Sending
-- again replaces the earlier answers.
create unique index if not exists programme_feedback_module_once
  on public.programme_feedback (user_id, module_id) where form = 'module';
create unique index if not exists programme_feedback_final_once
  on public.programme_feedback (user_id) where form = 'final';

-- When an account is deleted, user_id is set to null by the foreign key.
-- Take the name and email off that person's feedback at the same moment,
-- however the account was deleted (the app, the team or the dashboard).
create or replace function public.anonymise_feedback_on_account_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.user_id is not null and new.user_id is null then
    new.name := null;
    new.email := null;
  end if;
  return new;
end;
$$;

revoke execute on function public.anonymise_feedback_on_account_delete() from public, anon, authenticated;

drop trigger if exists programme_feedback_anonymise on public.programme_feedback;
create trigger programme_feedback_anonymise
  before update of user_id on public.programme_feedback
  for each row execute function public.anonymise_feedback_on_account_delete();

commit;
