-- Esther's and Laura's change list (7 Dec 2026), part 1: wording that works
-- with the website as it is today. Every change to course_lessons keeps a
-- restore point (lesson history), and each update only runs while the
-- lesson still holds the old content, so later editor changes are never
-- overwritten. Undo: 2026-12-07-change-list-part-1.rollback.sql
begin;

-- A4. Module 1 Part 1, screen 11: add Laura's sentence to the instructions.
update course_lessons
set blocks = jsonb_set(blocks, '{10,individual,intro}',
  to_jsonb((blocks #>> '{10,individual,intro}') || ' Don''t forget to refresh your screen to see your partners answers.'))
where id = 'in-the-beginning'
  and blocks #>> '{10,kind}' = 'pairedReflection'
  and blocks #>> '{10,individual,intro}' like '%rather than the answers you think your partner wants to hear.';

-- B1. Module 1 Part 1: the video first, then Welcome, then Every Relationship Has a Story.
update course_lessons
set blocks = jsonb_build_array(blocks->1, blocks->2, blocks->0)
  || coalesce((select jsonb_agg(b order by i) from jsonb_array_elements(blocks) with ordinality e(b, i) where i > 3), '[]'::jsonb)
where id = 'in-the-beginning'
  and blocks #>> '{0,kind}' = 'flow' and blocks #>> '{0,heading}' = 'Every Relationship Has a Story'
  and blocks #>> '{1,kind}' = 'video'
  and blocks #>> '{2,kind}' = 'prose' and blocks #>> '{2,heading}' = 'Your Relationship So Far';

-- C. "Couple Conversation" section titles become "Questions Together".
update course_lessons
set blocks = replace(replace(blocks::text,
    '"title": "Couple Conversation', '"title": "Questions Together'),
    '"title": "Final Couple Conversation', '"title": "Final Questions Together')::jsonb
where status = 'published'
  -- Esther was editing Module 4 Part 4 at the time; done separately later.
  and id <> 'communication-part-4'
  and (blocks::text like '%"title": "Couple Conversation%' or blocks::text like '%"title": "Final Couple Conversation%');

-- E1. Module 3 Part 4, screen 9: buttons back to the Part 2 and Part 3 answers.
update course_lessons l
set blocks = jsonb_set(l.blocks, array[(x.ord - 1)::text, 'lookBack'], '[
  {"label": "Part 2: When Connection Has Felt Safe", "exerciseId": "m3-safe-and-connected"},
  {"label": "Part 3: When You Feel Disconnected", "exerciseId": "m3-feeling-disconnected"}
]'::jsonb)
from (select ord from course_lessons, jsonb_array_elements(blocks) with ordinality e(b, ord)
      where id = 'attachment-part-4' and b->>'exerciseId' = 'm3-does-it-feel-familiar' and not (b ? 'lookBack')) x
where l.id = 'attachment-part-4';

-- E2. Module 3 Part 7 worksheet: question 1 had its heading and label the
-- wrong way round compared with questions 2 to 5.
update course_lessons l
set blocks = jsonb_set(l.blocks, array[(x.ord - 1)::text, 'fields', '0'],
  (l.blocks -> (x.ord::int - 1) -> 'fields' -> 0) || '{"section": "1. What Were the Facts?", "label": "The facts were…"}'::jsonb)
from (select ord from course_lessons, jsonb_array_elements(blocks) with ordinality e(b, ord)
      where id = 'attachment-part-7' and b->>'exerciseId' = 'm3-facts-feelings-fears'
        and b #>> '{fields,0,label}' = '1. What Were the Facts?') x
where l.id = 'attachment-part-7';

-- F2. Module 4 Part 1, screen 7: short titles, descriptions in their own box.
update course_lessons l
set blocks = jsonb_set(jsonb_set(l.blocks,
  array[(x.ord - 1)::text, 'columns', '0'],
  (l.blocks -> (x.ord::int - 1) -> 'columns' -> 0) || '{"label": "Deposits", "description": "Interactions that can help build connection, trust and emotional security."}'::jsonb),
  array[(x.ord - 1)::text, 'columns', '1'],
  (l.blocks -> (x.ord::int - 1) -> 'columns' -> 1) || '{"label": "Withdrawals", "description": "Interactions that can contribute to hurt, emotional distance and disconnection."}'::jsonb)
from (select ord from course_lessons, jsonb_array_elements(blocks) with ordinality e(b, ord)
      where id = 'communication-part-1' and b->>'kind' = 'contrast' and b->>'heading' = 'The Emotional Bank Account'
        and b #>> '{columns,0,label}' like 'Deposits - %') x
where l.id = 'communication-part-1';

-- F1. Module 4 introduction (editable on the Course Editor page from now on).
insert into course_modules (id, course_id, number, title, lede, essence, sort_order)
values ('communication', 'growing-together', 4, 'Communication',
  E'Communication influences almost every aspect of your relationship. It is about so much more than talking and listening — it is about creating conversations in which both of you can feel heard, respected and understood.\n\nIn this module, you will explore your communication patterns, recognise what can get in the way of understanding each other and discover how small, everyday investments can help strengthen your connection.',
  E'Not “Who is the better communicator?” but “How can we understand each other better?”', 100)
on conflict (id) do nothing;

commit;
