-- Put back the three Module 4 drafts deleted on 14 Dec 2026, exactly as they
-- were, from the backup table. Lessons that already exist are skipped.
begin;
insert into public.course_lessons
  select * from public.course_lessons_backup_20261214
  on conflict (id) do nothing;
commit;
-- Once you are happy, the backup table can go:
-- drop table public.course_lessons_backup_20261214;
