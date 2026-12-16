-- Module 4: delete three old hidden drafts after Part 7 (Louis, 14 Dec 2026).
-- How We Talk and Saying What You Need stay as hidden drafts, as chosen.
-- Only drafts are deleted; a published lesson with one of these ids is left
-- alone. A full copy is kept first in course_lessons_backup_20261214.
-- Undo: 2026-12-14-delete-old-module-4-drafts.rollback.sql
begin;
create table if not exists public.course_lessons_backup_20261214 as
  select * from public.course_lessons where false;
alter table public.course_lessons_backup_20261214 enable row level security;
insert into public.course_lessons_backup_20261214
  select * from public.course_lessons
  where id in ('listening-to-understand', 'a-conversation-worth-having', 'difficult-conversations')
    and status = 'draft';
delete from public.course_lessons
where id in ('listening-to-understand', 'a-conversation-worth-having', 'difficult-conversations')
  and status = 'draft';
commit;
