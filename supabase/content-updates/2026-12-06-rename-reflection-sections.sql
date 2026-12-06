-- Laura's renames (6 Dec 2026): saved lesson section titles.
-- Only touches a title when it still holds the old wording, so edits made
-- in the course editor since are never overwritten. Run inside a transaction.
begin;
update course_lessons set blocks = jsonb_set(blocks, '{6,individual,title}', to_jsonb('Questions For You'::text)), updated_at = now()
  where id = 'attachment-part-5' and blocks #>> '{6,individual,title}' = 'Individual Reflection';
update course_lessons set blocks = jsonb_set(blocks, '{8,together,title}', to_jsonb('Questions Together'::text)), updated_at = now()
  where id = 'attachment-part-6' and blocks #>> '{8,together,title}' = 'Now Reflect Together';
update course_lessons set blocks = jsonb_set(blocks, '{19,individual,title}', to_jsonb('Questions For You'::text)), updated_at = now()
  where id = 'boundaries-part-1' and blocks #>> '{19,individual,title}' = 'Individual Reflection';
update course_lessons set blocks = jsonb_set(blocks, '{15,fields,0,section}', to_jsonb('Questions For You'::text)), updated_at = now()
  where id = 'boundaries-part-2' and blocks #>> '{15,fields,0,section}' = 'Individual Reflection';
update course_lessons set blocks = jsonb_set(blocks, '{7,individual,title}', to_jsonb('Questions For You'::text)), updated_at = now()
  where id = 'building-our-relationship' and blocks #>> '{7,individual,title}' = 'Individual Reflection';
update course_lessons set blocks = jsonb_set(blocks, '{7,together,title}', to_jsonb('Questions Together'::text)), updated_at = now()
  where id = 'building-our-relationship' and blocks #>> '{7,together,title}' = 'Couple Conversation: Coming Back Together';
update course_lessons set blocks = jsonb_set(blocks, '{8,together,title}', to_jsonb('Questions Together'::text)), updated_at = now()
  where id = 'communication-part-2' and blocks #>> '{8,together,title}' = 'Reflect Together';
update course_lessons set blocks = jsonb_set(blocks, '{15,individual,title}', to_jsonb('Questions For You'::text)), updated_at = now()
  where id = 'communication-part-5' and blocks #>> '{15,individual,title}' = 'Individual Reflection';
update course_lessons set blocks = jsonb_set(blocks, '{15,together,title}', to_jsonb('Questions Together'::text)), updated_at = now()
  where id = 'communication-part-5' and blocks #>> '{15,together,title}' = 'Reflect Together';
update course_lessons set blocks = jsonb_set(blocks, '{11,individual,title}', to_jsonb('Questions For You'::text)), updated_at = now()
  where id = 'communication-part-6' and blocks #>> '{11,individual,title}' = 'Individual Reflection';
update course_lessons set blocks = jsonb_set(blocks, '{10,individual,title}', to_jsonb('Questions For You'::text)), updated_at = now()
  where id = 'in-the-beginning' and blocks #>> '{10,individual,title}' = 'Individual Reflection';
update course_lessons set blocks = jsonb_set(blocks, '{10,together,title}', to_jsonb('Questions Together'::text)), updated_at = now()
  where id = 'in-the-beginning' and blocks #>> '{10,together,title}' = 'Couple Conversation: Coming Back Together';
update course_lessons set blocks = jsonb_set(blocks, '{17,individual,title}', to_jsonb('Questions For You'::text)), updated_at = now()
  where id = 'intimacy-part-1' and blocks #>> '{17,individual,title}' = 'Individual Reflection';
update course_lessons set blocks = jsonb_set(blocks, '{11,individual,title}', to_jsonb('Questions For You'::text)), updated_at = now()
  where id = 'intimacy-part-4' and blocks #>> '{11,individual,title}' = 'Individual Reflection';
update course_lessons set blocks = jsonb_set(blocks, '{16,individual,title}', to_jsonb('Final Questions For You'::text)), updated_at = now()
  where id = 'intimacy-part-6' and blocks #>> '{16,individual,title}' = 'Final Individual Reflection';
update course_lessons set blocks = jsonb_set(blocks, '{7,individual,title}', to_jsonb('Questions For You'::text)), updated_at = now()
  where id = 'looking-at-us-today' and blocks #>> '{7,individual,title}' = 'Individual Reflection';
update course_lessons set blocks = jsonb_set(blocks, '{7,together,title}', to_jsonb('Questions Together'::text)), updated_at = now()
  where id = 'looking-at-us-today' and blocks #>> '{7,together,title}' = 'Couple Conversation: Coming Back Together';
update course_lessons set blocks = jsonb_set(blocks, '{6,together,title}', to_jsonb('Questions Together'::text)), updated_at = now()
  where id = 'relationship-check-in' and blocks #>> '{6,together,title}' = 'Reflect Together';
commit;
