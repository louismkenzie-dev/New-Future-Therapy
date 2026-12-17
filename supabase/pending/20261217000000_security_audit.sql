-- Security audit, 17 December 2026. NOT YET APPLIED: needs Louis's go-ahead.
-- Run in the Supabase SQL editor for project fuhayhiuowrmzopqcjdj.
-- Undo: supabase/rollbacks/20261217000000_security_audit.rollback.sql
--
-- Deploy the code change from the same pull request FIRST (billing now reads
-- stripe_customer_id with the server-only admin client), then run this.

begin;

-- 1. A member's partner can read their profiles row (needed for name and
--    pronouns). That row also holds stripe_customer_id, which is billing data
--    the partner has no reason to see. Replace the blanket SELECT with a
--    column list that leaves it out. The service role (server code) is
--    unaffected.
revoke select on public.profiles from authenticated;
grant select (id, display_name, pronouns, complimentary_access, deactivated_at,
              created_at, agreement_version, agreement_accepted_at)
  on public.profiles to authenticated;

-- 2. keep_course_lesson_version() is a trigger function (it saves lesson
--    history when the course editor changes a lesson). It is SECURITY DEFINER
--    and was callable over the API by anyone. Calling it directly fails, but
--    it should not be reachable at all. Triggers keep working without
--    EXECUTE for these roles.
revoke execute on function public.keep_course_lesson_version() from public, anon, authenticated;

commit;

-- Check afterwards (expect false, then false):
--   select has_column_privilege('authenticated','public.profiles','stripe_customer_id','SELECT');
--   select has_function_privilege('anon','public.keep_course_lesson_version()','EXECUTE');
