-- Undo 2026-12-17-feature-drop-first-posts.sql: removes the four starter
-- posts (and anyone's read marks on them). Posts added later are kept.
delete from public.feature_drops
where id in (
  'fd000000-0000-4000-8000-000000000001',
  'fd000000-0000-4000-8000-000000000002',
  'fd000000-0000-4000-8000-000000000003',
  'fd000000-0000-4000-8000-000000000004'
);
