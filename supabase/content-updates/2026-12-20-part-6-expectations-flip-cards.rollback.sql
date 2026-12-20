-- Undo for 2026-12-20-part-6-expectations-flip-cards.sql: turns the flip
-- cards (section 9) and the closing box after them (section 10) back into
-- the original single prose section, rebuilt word for word from the cards,
-- including the "Closing Statement" line. Lesson history also keeps a
-- restore point from before the change.

with src as (
  select l.blocks, l.blocks->8 as cards, l.blocks->9 as closing
  from course_lessons l
  where l.id = 'intimacy-part-6'
    and l.blocks->8->>'kind' = 'flipCards'
    and l.blocks->8->>'heading' = 'Where Do My Expectations Come From?'
    and l.blocks->9->>'kind' = 'callout'
    and coalesce(l.blocks->9->>'title', '') = ''
), prose as (
  select blocks,
    jsonb_build_object(
      'kind', 'prose',
      'heading', cards->>'heading',
      'body', (cards->>'intro') || E'\n\n'
        || (select string_agg((it->>'front') || E'\n\n' || (it->>'back'), E'\n\n' order by k)
            from jsonb_array_elements(cards->'items') with ordinality as x(it, k))
        || E'\n\nClosing Statement\n\n' || (closing->>'body')
    ) as block
  from src
)
update course_lessons l
set blocks = (select jsonb_agg(b order by n) from jsonb_array_elements(prose.blocks) with ordinality t(b, n) where n < 9)
             || jsonb_build_array(prose.block)
             || coalesce((select jsonb_agg(b order by n) from jsonb_array_elements(prose.blocks) with ordinality t(b, n) where n > 10), '[]'::jsonb)
from prose
where l.id = 'intimacy-part-6';
