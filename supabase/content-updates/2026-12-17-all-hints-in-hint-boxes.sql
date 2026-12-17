-- OPTIONAL. Puts every existing hint in a paired reflection (Questions For
-- You and Questions Together) and in a worksheet's own questions into its
-- own green "Hint" box, the way journals and worksheet Questions Together
-- already show them. Run only AFTER the pull request that adds the "Show the
-- hint in its own Hint box" tick box is live on the website: older code
-- ignores the setting, so running it early changes nothing anyone can see.
--
-- It only adds "hintBox": true next to hints that exist. No wording changes,
-- nothing is removed, and every lesson it changes keeps a restore point in
-- lesson history. Running it twice changes nothing the second time.
-- Undo: 2026-12-17-all-hints-in-hint-boxes.rollback.sql

create or replace function pg_temp.box_hints(qs jsonb) returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(case when coalesce(q->>'hint', '') <> '' then q || '{"hintBox": true}'::jsonb else q end order by n), '[]'::jsonb)
  from jsonb_array_elements(qs) with ordinality as t(q, n)
$$;

create or replace function pg_temp.box_block(b jsonb) returns jsonb language sql immutable as $$
  select case
    when b->>'kind' = 'pairedReflection' then
      jsonb_set(jsonb_set(b,
        '{individual,questions}', pg_temp.box_hints(coalesce(b#>'{individual,questions}', '[]'))),
        '{together,questions}', pg_temp.box_hints(coalesce(b#>'{together,questions}', '[]')))
    when b->>'kind' = 'worksheet' then
      jsonb_set(b, '{fields}', pg_temp.box_hints(coalesce(b->'fields', '[]')))
    else b
  end
$$;

update course_lessons
set blocks = (select jsonb_agg(pg_temp.box_block(b) order by n) from jsonb_array_elements(blocks) with ordinality as t(b, n))
where blocks is not null
  and jsonb_typeof(blocks) = 'array'
  and blocks <> (select jsonb_agg(pg_temp.box_block(b) order by n) from jsonb_array_elements(blocks) with ordinality as t(b, n));
