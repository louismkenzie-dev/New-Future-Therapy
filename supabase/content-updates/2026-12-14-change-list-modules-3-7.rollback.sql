-- Undo the Modules 3 to 7 change list (14 to 16 Dec 2026). Set APPLIED_AT
-- below to the time 2026-12-14-change-list-modules-3-7.sql was run (UTC),
-- e.g. 2026-12-16 15:04. Each lesson goes back to the restore point saved just
-- before that run, but only if nobody has edited it since.
begin;
update course_lessons l
set blocks = v.blocks
from (
  select distinct on (lesson_id) lesson_id, blocks
  from course_lesson_versions
  where saved_at >= timestamptz 'APPLIED_AT' and saved_at < timestamptz 'APPLIED_AT' + interval '1 minute'
    and lesson_id in ('attachment-part-3', 'attachment-part-4', 'communication-part-7', 'how-we-talk', 'saying-what-you-need',
                      'intimacy-part-3', 'intimacy-part-4', 'intimacy-part-5', 'intimacy-part-6', 'intimacy-part-7',
                      'boundaries-part-1', 'boundaries-part-2', 'boundaries-part-3', 'final-part-1')
  order by lesson_id, saved_at asc
) v
where l.id = v.lesson_id
  and l.updated_at < timestamptz 'APPLIED_AT' + interval '1 minute';
commit;
