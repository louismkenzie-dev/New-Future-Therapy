-- Undo 2026-12-16-module-2-part-2-before-exercise.sql.
-- Every change to a lesson saves the lesson as it was just before into
-- course_lesson_versions. This puts the lesson back to the copy saved at
-- the moment the change was applied (applied 16 Dec 2026, 10:44:37 UTC).

begin;

update course_lessons l
set title = v.title,
    summary = v.summary,
    estimated_minutes = v.estimated_minutes,
    blocks = v.blocks
from (
  select title, summary, estimated_minutes, blocks
  from course_lesson_versions
  where lesson_id = 'hierarchy-neuroception-co-regulation'
    and saved_at >= timestamptz '2026-12-16 10:44:37+00'
  order by saved_at asc
  limit 1
) v
where l.id = 'hierarchy-neuroception-co-regulation';

select id, title, updated_at from course_lessons where id = 'hierarchy-neuroception-co-regulation';

commit;
