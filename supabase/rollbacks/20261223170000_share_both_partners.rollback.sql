-- Undo supabase/pending/20261223170000_share_both_partners.sql (23 Dec 2026).
-- The website keeps hiding one-sided shares until its code is reverted too.
begin;
alter policy "exercise_responses_partner_shared" on public.exercise_responses
  using (is_shared and user_id = public.active_partner_of((select auth.uid())));
drop function if exists public.have_i_shared(text, text, text);
commit;
