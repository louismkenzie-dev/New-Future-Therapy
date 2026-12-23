-- Shared answers stay hidden until BOTH partners have shared (23 Dec 2026).
-- Run in the Supabase SQL editor for project fuhayhiuowrmzopqcjdj.
-- Undo: supabase/rollbacks/20261223170000_share_both_partners.rollback.sql
--
-- The website and app server already apply this rule in code, so this can run
-- before or after the deploy. It makes the database refuse too, for anyone
-- calling it directly. It changes who can READ rows; no answer is altered.

begin;

-- Has the signed-in member shared their own answers to this exercise?
-- security definer, so the policy below can look at exercise_responses
-- without setting itself off again. It only ever answers about the caller.
create or replace function public.have_i_shared(
  p_course_id text,
  p_lesson_id text,
  p_exercise_id text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from exercise_responses r
    where r.user_id = (select auth.uid())
      and r.course_id = p_course_id
      and r.lesson_id = p_lesson_id
      and r.exercise_id = p_exercise_id
      and r.is_shared
  );
$$;

revoke execute on function public.have_i_shared(text, text, text) from public, anon;
grant execute on function public.have_i_shared(text, text, text) to authenticated;

-- A partner's row: only while the couple is active, they share it, and the
-- reader is sharing their own answers to the same exercise. Reacting to a
-- partner's answer depends on being able to read it, so that follows.
alter policy "exercise_responses_partner_shared" on public.exercise_responses
  using (
    is_shared
    and user_id = public.active_partner_of((select auth.uid()))
    and public.have_i_shared(course_id, lesson_id, exercise_id)
  );

commit;
