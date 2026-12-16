-- Undo for 2026-12-16-module-2-part-1-merge-pages.sql.
-- Puts back the old accordion and flip-card pages, taken from the restore
-- point the lesson history saved just before the merge. Other edits made
-- since are kept.
begin;
with old as (
  select blocks
  from course_lesson_versions
  where lesson_id = 'understanding-your-nervous-system'
    and blocks->7->>'kind' = 'flipCards'
    and blocks->6->>'heading' = 'Getting to Know Each State'
  order by saved_at desc
  limit 1
), cur as (
  select l.blocks, (t.i - 1)::int as idx
  from course_lessons l, jsonb_array_elements(l.blocks) with ordinality t(b, i)
  where l.id = 'understanding-your-nervous-system'
    and t.b->>'kind' = 'accordion'
    and t.b->>'heading' = 'Getting to Know Each State'
    and t.b ? 'note'
)
update course_lessons l
set blocks = jsonb_insert(
      jsonb_set(cur.blocks, array[cur.idx::text], old.blocks->6),
      array[cur.idx::text], old.blocks->7, true),
    updated_at = now()
from old, cur
where l.id = 'understanding-your-nervous-system';
commit;
