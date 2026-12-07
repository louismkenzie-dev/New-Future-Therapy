-- Undo part 2 of the 7 Dec 2026 change list. Set APPLIED_AT below to the
-- time part 2 was run (UTC). Each lesson goes back to the restore point saved
-- just before that run, but only if nobody has edited it since.
begin;
update course_lessons l
set blocks = v.blocks
from (
  select distinct on (lesson_id) lesson_id, blocks
  from course_lesson_versions
  where saved_at >= timestamptz 'APPLIED_AT' and saved_at < timestamptz 'APPLIED_AT' + interval '1 minute'
    and lesson_id in ('in-the-beginning', 'regulation-and-reconnection-plan', 'communication-part-1', 'communication-part-4')
  order by lesson_id, saved_at asc
) v
where l.id = v.lesson_id
  and l.updated_at < timestamptz 'APPLIED_AT' + interval '1 minute';
commit;
