-- Sentence case for the eight flip card titles in intimacy-part-6 section 9
-- (Louis, 20 Dec 2026: "remember sentence case always"). Card fronts are not
-- converted at display time, so the saved text changes. Only capitals change.
-- Applied in production 20 Dec 2026 15:51 UTC. Undo: swap old and new below.
with m(old, new) as (values
 ('Messages I Received Growing Up','Messages I received growing up'),
 ('Previous Relationship Experiences','Previous relationship experiences'),
 ('Media, Social Media or Pornography','Media, social media or pornography'),
 ('Comparing Myself or My Relationship With Others','Comparing myself or my relationship with others'),
 ('My Own Beliefs About What a Relationship Should Look Like','My own beliefs about what a relationship should look like'),
 ('Expectations Within My Current Relationship','Expectations within my current relationship'),
 ('Somewhere Else','Somewhere else'),
 ('I Am Not Sure Yet','I am not sure yet')
), items as (
  select jsonb_agg(case when m.new is not null then it || jsonb_build_object('front', m.new) else it end order by k) as items
  from course_lessons l, jsonb_array_elements(l.blocks->8->'items') with ordinality x(it,k)
  left join m on m.old = it->>'front'
  where l.id='intimacy-part-6' and l.blocks->8->>'kind'='flipCards' and l.blocks->8->>'heading'='Where Do My Expectations Come From?'
)
update course_lessons l set blocks = jsonb_set(l.blocks, '{8,items}', items.items)
from items where l.id='intimacy-part-6' and items.items is not null and l.blocks->8->'items' <> items.items;
