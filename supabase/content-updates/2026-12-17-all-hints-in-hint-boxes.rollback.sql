-- Undo for 2026-12-17-all-hints-in-hint-boxes.sql: takes "hintBox" off every
-- paired reflection question and worksheet question, so hints show as plain
-- text again. Note this also undoes any Hint box ticks made in the editor
-- since; lesson history keeps a restore point for every lesson it changes.

create or replace function pg_temp.unbox_hints(qs jsonb) returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(q - 'hintBox' order by n), '[]'::jsonb)
  from jsonb_array_elements(qs) with ordinality as t(q, n)
$$;

create or replace function pg_temp.unbox_block(b jsonb) returns jsonb language sql immutable as $$
  select case
    when b->>'kind' = 'pairedReflection' then
      jsonb_set(jsonb_set(b,
        '{individual,questions}', pg_temp.unbox_hints(coalesce(b#>'{individual,questions}', '[]'))),
        '{together,questions}', pg_temp.unbox_hints(coalesce(b#>'{together,questions}', '[]')))
    when b->>'kind' = 'worksheet' then
      jsonb_set(b, '{fields}', pg_temp.unbox_hints(coalesce(b->'fields', '[]')))
    else b
  end
$$;

update course_lessons
set blocks = (select jsonb_agg(pg_temp.unbox_block(b) order by n) from jsonb_array_elements(blocks) with ordinality as t(b, n))
where blocks is not null
  and jsonb_typeof(blocks) = 'array'
  and blocks <> (select jsonb_agg(pg_temp.unbox_block(b) order by n) from jsonb_array_elements(blocks) with ordinality as t(b, n));
