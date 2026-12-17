-- Undo supabase/pending/20261217000000_security_audit.sql (17 Dec 2026).
begin;
revoke select (id, display_name, pronouns, complimentary_access, deactivated_at,
               created_at, agreement_version, agreement_accepted_at)
  on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant execute on function public.keep_course_lesson_version() to public, anon, authenticated;
commit;
