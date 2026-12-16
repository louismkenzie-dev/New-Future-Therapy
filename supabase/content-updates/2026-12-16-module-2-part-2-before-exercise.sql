-- Module 2, 16 December 2026 (Louis's request): Part 2, both questions and hints before the breathing exercise, and the after questions in the same order (the after section had the ladder question as a text box and the feeling question twice).
-- Needs no code change.
-- Runs only if the lesson still looks as it did when this was written, so
-- it cannot overwrite an edit made since. Every lesson change keeps a
-- restore point, which the matching .rollback.sql file uses.

begin;

update course_lessons
set blocks = jsonb_set(blocks, '{8,fields}', $json$[{"id":"before","type":"scale","section":"Before the Exercise","label":"Where Am I on My Nervous System Ladder Right Now?","hint":"Consider which description most closely reflects your current experience. You may recognise a mixture of responses or be unsure.","options":["Ventral Vagal: Settled, Safe and Connected","Sympathetic: Activated, Alert or Ready to Fight or Flee","Dorsal Vagal: Shut Down, Overwhelmed or Disconnected","A Mixture of States","I Am Not Sure"]},{"id":"before-body","type":"text","label":"How Am I Feeling Right Now? What Do I Notice in My Body, Thoughts and Feelings?","hint":"Notice your breathing, muscle tension, energy levels, emotions and any thoughts that are present."},{"id":"after","type":"scale","section":"After the Exercise","label":"Where Am I on My Nervous System Ladder Now?","hint":"Has your experience changed in any way, or does it feel much the same?","options":["Ventral Vagal: Settled, Safe and Connected","Sympathetic: Activated, Alert or Ready to Fight or Flee","Dorsal Vagal: Shut Down, Overwhelmed or Disconnected","A Mixture of States","I Am Not Sure"]},{"id":"after-feeling","type":"text","label":"How Am I Feeling Right Now? What Do I Notice in My Body, Thoughts and Feelings?","hint":"Notice whether anything has changed in your breathing, physical sensations, energy, thoughts or emotions."},{"id":"field-f01ycu","type":"text","label":"What Did I Notice About the Experience of Doing This Exercise With My Partner?","hint":"How did it feel to spend this time together? Did anything feel comfortable, reassuring, awkward, uncomfortable or unexpected?"}]$json$::jsonb)
where id = 'hierarchy-neuroception-co-regulation'
  and blocks->8->>'exerciseId' = 'm2-breathing-together'
  and updated_at = '2026-12-15 11:57:17.497011+00';

select id, title, updated_at from course_lessons where id = 'hierarchy-neuroception-co-regulation';

commit;
