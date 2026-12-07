-- Undo part 1 of the 7 Dec 2026 change list (applied 14:00 UTC).
-- Each lesson goes back to the restore point saved just before the first
-- change at 14:00, but only if nobody has edited that lesson since; a lesson
-- edited since is left alone (use the editor's lesson history instead).
-- Run in the Supabase SQL editor for project fuhayhiuowrmzopqcjdj.
begin;

update course_lessons l
set blocks = v.blocks, title = v.title, summary = v.summary
from (
  select distinct on (lesson_id) lesson_id, blocks, title, summary
  from course_lesson_versions
  where saved_at between '2026-12-07 14:00:00+00' and '2026-12-07 14:00:46+00'
    and lesson_id in ('in-the-beginning', 'boundaries-part-1', 'boundaries-part-2',
      'understanding-your-nervous-system', 'intimacy-part-1', 'intimacy-part-2',
      'intimacy-part-3', 'intimacy-part-6', 'attachment-part-4', 'attachment-part-7',
      'communication-part-1')
  order by lesson_id, saved_at asc
) v
where l.id = v.lesson_id
  and l.updated_at <= '2026-12-07 14:00:46+00';

-- F1: the Module 4 introduction goes back to the built-in wording.
delete from course_modules where id = 'communication';

commit;
