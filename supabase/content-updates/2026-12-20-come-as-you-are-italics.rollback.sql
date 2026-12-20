-- Undo for 2026-12-20-come-as-you-are-italics.sql: takes the stars off
-- *Come As You Are* in the same five Module 5 sections, so the book title
-- shows in plain text again. Lesson history also keeps a restore point.

with targets(id, idx) as (values
  ('intimacy-part-1', 8),
  ('intimacy-part-2', 1),
  ('intimacy-part-2', 4),
  ('intimacy-part-3', 1),
  ('intimacy-part-6', 2)
), changed as (
  select l.id,
         jsonb_agg(
           case when t.idx is not null
                then replace(b::text, '*Come As You Are*', 'Come As You Are')::jsonb
                else b end
           order by n) as blocks
  from course_lessons l
  cross join lateral jsonb_array_elements(l.blocks) with ordinality as e(b, n)
  left join targets t on t.id = l.id and t.idx = e.n - 1
  where l.id in (select id from targets)
  group by l.id
)
update course_lessons l
set blocks = c.blocks
from changed c
where l.id = c.id and l.blocks <> c.blocks;
