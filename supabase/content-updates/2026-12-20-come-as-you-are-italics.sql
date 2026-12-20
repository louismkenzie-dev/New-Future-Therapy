-- Puts the book title Come As You Are in italics (*Come As You Are*) in the
-- five Module 5 sections that name it (Esther, 20 Dec 2026). Run only AFTER
-- the pull request that makes single stars show as italics everywhere is
-- live on the website: older code would show the stars as typed.
--
-- Sections are counted from 1, as in the course editor:
--   intimacy-part-1 section 9  (flow intro, "Emily Nagoski's Garden Metaphor")
--   intimacy-part-2 section 2  (prose, "What Is Sexual Desire?")
--   intimacy-part-2 section 5  (contrast intro, "Your Sexual Accelerator and Brakes")
--   intimacy-part-3 section 2  (prose, "Why Context Matters")
--   intimacy-part-6 section 3  (quote credit)
-- Only those words change; every lesson it changes keeps a restore point in
-- lesson history. Running it twice changes nothing the second time.
-- Undo: 2026-12-20-come-as-you-are-italics.rollback.sql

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
                 and b::text like '%Come As You Are%'
                 and b::text not like '%*Come As You Are*%'
                then replace(b::text, 'Come As You Are', '*Come As You Are*')::jsonb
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
