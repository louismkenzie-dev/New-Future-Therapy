-- Module 2 Part 1 (understanding-your-nervous-system), 16 Dec 2026.
-- Questions Together on "Map My Nervous System": each question's hint moves
-- out of the question text into its own Hint box (needs the code that shows
-- `hint` on Together questions, so run after that pull request is live).
-- Only touches questions that do not have a hint yet.
-- Undo: 2026-12-16-module-2-part-1-together-hints.rollback.sql
begin;
update course_lessons l
set blocks = jsonb_set(l.blocks, array[w.idx::text, 'coupleSection', 'fields'], (
      select jsonb_agg(
        case when f ? 'hint' or f->>'id' not in ('tell', 'inside', 'close-or-space', 'worse', 'ready') then f
        else f || jsonb_build_object(
          'label', case f->>'id'
        when 'tell' then 'How Might I Recognise When You Are Beginning to Move Towards Fight, Flight or Shutdown?'
        when 'inside' then 'What Happens Inside You That I Might Not Be Able to See or Recognise?'
        when 'close-or-space' then 'When You Feel Activated or Shut Down, Do You Tend to Need Closeness, Space or Something Else? Does This Differ Depending on the State You Are Experiencing?'
        when 'worse' then 'Is There Anything I Sometimes Do, Perhaps Without Realising It, That Increases Your Sense of Overwhelm or Disconnection?'
        when 'ready' then 'How Might I Recognise When You Are Beginning to Feel More Settled and Ready to Reconnect?'
          end,
          'hint', case f->>'id'
        when 'tell' then 'Are there particular changes in your tone of voice, body language, energy or communication that you would like me to recognise?'
        when 'inside' then 'Are there thoughts, feelings or physical sensations that you experience but find difficult to communicate?'
        when 'close-or-space' then 'Consider whether your needs change depending on how overwhelmed, activated or disconnected you feel.'
        when 'worse' then 'Consider particular words, behaviours, approaches or responses that may make it harder for you to feel settled. Focus on understanding rather than blame.'
        when 'ready' then 'Are there changes in your energy, communication, body language or willingness to engage that might help me recognise this? Remember that it is also helpful to ask rather than assume.'
          end)
        end order by n)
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
