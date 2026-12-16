-- Undo for 2026-12-16-module-2-part-1-together-hints.sql.
-- Puts each question back exactly as it was before (hint inside the
-- question text, no separate Hint box).
begin;
update course_lessons l
set blocks = jsonb_set(l.blocks, array[w.idx::text, 'coupleSection', 'fields'], (
      select jsonb_agg(
        case when f->>'id' in ('tell', 'inside', 'close-or-space', 'worse', 'ready')
          then (f - 'hint') || jsonb_build_object('label', case f->>'id'
            when 'tell' then E'How Might I Recognise When You Are Beginning to Move Towards Fight, Flight or Shutdown?\n\nAre there particular changes in your tone of voice, body language, energy or communication that you would like me to recognise?'
            when 'inside' then E'What Happens Inside You That I Might Not Be Able to See or Recognise?\n\nAre there thoughts, feelings or physical sensations that you experience but find difficult to communicate?'
            when 'close-or-space' then E'When You Feel Activated or Shut Down, Do You Tend to Need Closeness, Space or Something Else? Does This Differ Depending on the State You Are Experiencing?\n\n\nConsider whether your needs change depending on how overwhelmed, activated or disconnected you feel.'
            when 'worse' then E'Is There Anything I Sometimes Do, Perhaps Without Realising It, That Increases Your Sense of Overwhelm or Disconnection?\n\nConsider particular words, behaviours, approaches or responses that may make it harder for you to feel settled. Focus on understanding rather than blame'
            when 'ready' then E'How Might I Recognise When You Are Beginning to Feel More Settled and Ready to Reconnect?\n\nAre there changes in your energy, communication, body language or willingness to engage that might help me recognise this? Remember that it is also helpful to ask rather than assume.'
          end)
          else f end order by n)
      from jsonb_array_elements(l.blocks->w.idx->'coupleSection'->'fields') with ordinality x(f, n))),
    updated_at = now()
from (
  select (t.i - 1)::int as idx
  from course_lessons c, jsonb_array_elements(c.blocks) with ordinality t(b, i)
  where c.id = 'understanding-your-nervous-system'
    and t.b->>'exerciseId' = 'm2-map-my-nervous-system'
) w
where l.id = 'understanding-your-nervous-system';
commit;
