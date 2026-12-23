-- Undo 20261223120000_feedback_forms.sql. Roll the website back first.
-- WARNING: this deletes feedback sent through the site form, the module
-- check-in and the final tester form. Professional feedback is kept.
begin;
drop trigger if exists programme_feedback_anonymise on public.programme_feedback;
drop function if exists public.anonymise_feedback_on_account_delete();
drop index if exists public.programme_feedback_module_once;
drop index if exists public.programme_feedback_final_once;
delete from public.programme_feedback where form <> 'professional';
-- Rows anonymised when an account was deleted have no name or email.
update public.programme_feedback set name = coalesce(name, 'Deleted account'), email = coalesce(email, '');
alter table public.programme_feedback alter column name set not null;
alter table public.programme_feedback alter column email set not null;
alter table public.programme_feedback
  drop column if exists form,
  drop column if exists module_id,
  drop column if exists answers,
  drop column if exists consented_at,
  drop column if exists updated_at;
commit;
