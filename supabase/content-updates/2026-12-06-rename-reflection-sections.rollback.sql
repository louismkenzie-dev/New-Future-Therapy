-- Puts back the titles changed by 2026-12-06-rename-reflection-sections.sql.
begin;
update course_lessons set blocks = jsonb_set(blocks, '{6,individual,title}', to_jsonb('Individual Reflection'::text)), updated_at = now()
  where id = 'attachment-part-5' and blocks #>> '{6,individual,title}' = 'Questions For You';
update course_lessons set blocks = jsonb_set(blocks, '{8,together,title}', to_jsonb('Now Reflect Together'::text)), updated_at = now()
  where id = 'attachment-part-6' and blocks #>> '{8,together,title}' = 'Questions Together';
update course_lessons set blocks = jsonb_set(blocks, '{19,individual,title}', to_jsonb('Individual Reflection'::text)), updated_at = now()
  where id = 'boundaries-part-1' and blocks #>> '{19,individual,title}' = 'Questions For You';
update course_lessons set blocks = jsonb_set(blocks, '{15,fields,0,section}', to_jsonb('Individual Reflection'::text)), updated_at = now()
  where id = 'boundaries-part-2' and blocks #>> '{15,fields,0,section}' = 'Questions For You';
update course_lessons set blocks = jsonb_set(blocks, '{7,individual,title}', to_jsonb('Individual Reflection'::text)), updated_at = now()
  where id = 'building-our-relationship' and blocks #>> '{7,individual,title}' = 'Questions For You';
update course_lessons set blocks = jsonb_set(blocks, '{7,together,title}', to_jsonb('Couple Conversation: Coming Back Together'::text)), updated_at = now()
  where id = 'building-our-relationship' and blocks #>> '{7,together,title}' = 'Questions Together';
update course_lessons set blocks = jsonb_set(blocks, '{8,together,title}', to_jsonb('Reflect Together'::text)), updated_at = now()
  where id = 'communication-part-2' and blocks #>> '{8,together,title}' = 'Questions Together';
update course_lessons set blocks = jsonb_set(blocks, '{15,individual,title}', to_jsonb('Individual Reflection'::text)), updated_at = now()
  where id = 'communication-part-5' and blocks #>> '{15,individual,title}' = 'Questions For You';
update course_lessons set blocks = jsonb_set(blocks, '{15,together,title}', to_jsonb('Reflect Together'::text)), updated_at = now()
  where id = 'communication-part-5' and blocks #>> '{15,together,title}' = 'Questions Together';
update course_lessons set blocks = jsonb_set(blocks, '{11,individual,title}', to_jsonb('Individual Reflection'::text)), updated_at = now()
  where id = 'communication-part-6' and blocks #>> '{11,individual,title}' = 'Questions For You';
update course_lessons set blocks = jsonb_set(blocks, '{10,individual,title}', to_jsonb('Individual Reflection'::text)), updated_at = now()
  where id = 'in-the-beginning' and blocks #>> '{10,individual,title}' = 'Questions For You';
update course_lessons set blocks = jsonb_set(blocks, '{10,together,title}', to_jsonb('Couple Conversation: Coming Back Together'::text)), updated_at = now()
  where id = 'in-the-beginning' and blocks #>> '{10,together,title}' = 'Questions Together';
update course_lessons set blocks = jsonb_set(blocks, '{17,individual,title}', to_jsonb('Individual Reflection'::text)), updated_at = now()
  where id = 'intimacy-part-1' and blocks #>> '{17,individual,title}' = 'Questions For You';
update course_lessons set blocks = jsonb_set(blocks, '{11,individual,title}', to_jsonb('Individual Reflection'::text)), updated_at = now()
  where id = 'intimacy-part-4' and blocks #>> '{11,individual,title}' = 'Questions For You';
update course_lessons set blocks = jsonb_set(blocks, '{16,individual,title}', to_jsonb('Final Individual Reflection'::text)), updated_at = now()
  where id = 'intimacy-part-6' and blocks #>> '{16,individual,title}' = 'Final Questions For You';
update course_lessons set blocks = jsonb_set(blocks, '{7,individual,title}', to_jsonb('Individual Reflection'::text)), updated_at = now()
  where id = 'looking-at-us-today' and blocks #>> '{7,individual,title}' = 'Questions For You';
update course_lessons set blocks = jsonb_set(blocks, '{7,together,title}', to_jsonb('Couple Conversation: Coming Back Together'::text)), updated_at = now()
  where id = 'looking-at-us-today' and blocks #>> '{7,together,title}' = 'Questions Together';
update course_lessons set blocks = jsonb_set(blocks, '{6,together,title}', to_jsonb('Reflect Together'::text)), updated_at = now()
  where id = 'relationship-check-in' and blocks #>> '{6,together,title}' = 'Questions Together';
commit;
