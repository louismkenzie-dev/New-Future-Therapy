-- Undo 2026-12-16-module-2-part-3-plan-rewrite.sql.
-- Every change to a lesson saves the lesson as it was just before into
-- course_lesson_versions. This puts the lesson back to the copy saved at
-- the moment the change was applied (APPLIED_AT, filled in once it has run).

begin;

update course_lessons l
set title = v.title,
    summary = v.summary,
    estimated_minutes = v.estimated_minutes,
    blocks = v.blocks
from (
  select title, summary, estimated_minutes, blocks
  from course_lesson_versions
  where lesson_id = 'regulation-and-reconnection-plan'
    and saved_at >= timestamptz 'APPLIED_AT'
  order by saved_at asc
  limit 1
) v
where l.id = 'regulation-and-reconnection-plan';

select id, title, updated_at from course_lessons where id = 'regulation-and-reconnection-plan';

commit;
