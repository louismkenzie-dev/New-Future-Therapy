-- Module 5 Part 6 (intimacy-part-6), section 9 "Where Do My Expectations
-- Come From?" (Louis, 20 Dec 2026): the prose section becomes flip cards.
--   * Same heading; the first two paragraphs become the intro.
--   * Eight cards from the eight title/description pairs: title on the
--     front, description on the back, wording unchanged.
--   * Speech marks off; neutral small labels ("Tap to read" / "Something
--     to consider") instead of the default "You" / "Your partner".
--   * The final paragraph goes in its own closing box (a callout with no
--     heading) straight after the cards; the words "Closing Statement" go.
-- Wording is taken from the saved row itself, so nothing is retyped.
-- Nothing else in the lesson changes. Works on today's live site (no new
-- code needed). Lesson history keeps a restore point. Running it twice
-- changes nothing the second time, because section 9 is no longer prose.
-- Undo: 2026-12-20-part-6-expectations-flip-cards.rollback.sql

with src as (
  select l.blocks, l.blocks->8 as old,
         regexp_split_to_array(l.blocks->8->>'body', E'\n\n') as p
  from course_lessons l
  where l.id = 'intimacy-part-6'
    and l.blocks->8->>'kind' = 'prose'
    and l.blocks->8->>'heading' = 'Where Do My Expectations Come From?'
    and array_length(regexp_split_to_array(l.blocks->8->>'body', E'\n\n'), 1) = 20
    and regexp_split_to_array(l.blocks->8->>'body', E'\n\n') @> array['Closing Statement']
), built as (
  select blocks,
    jsonb_build_object(
      'kind', 'flipCards',
      'heading', old->>'heading',
      'intro', p[1] || E'\n\n' || p[2],
      'speechMarks', 'off',
      'items', (select jsonb_agg(jsonb_build_object(
                  'frontLabel', 'Tap to read',
                  'front', p[2 * i + 1],
                  'backLabel', 'Something to consider',
                  'back', p[2 * i + 2]) order by i)
                from generate_series(1, 8) as i)
    ) as cards,
    jsonb_build_object('kind', 'callout', 'icon', 'leaf', 'title', '', 'body', p[20]) as closing
  from src
  where p[19] = 'Closing Statement'
)
update course_lessons l
set blocks = (select jsonb_agg(b order by n) from jsonb_array_elements(built.blocks) with ordinality t(b, n) where n < 9)
             || jsonb_build_array(built.cards, built.closing)
             || coalesce((select jsonb_agg(b order by n) from jsonb_array_elements(built.blocks) with ordinality t(b, n) where n > 9), '[]'::jsonb)
from built
where l.id = 'intimacy-part-6';
