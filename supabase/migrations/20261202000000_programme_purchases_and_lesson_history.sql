-- Couples Relationship Programme launch (Dec 2026).
--
-- 1. programme_purchases: one-off purchases of the whole programme or of a
--    single module, recorded by the Stripe webhook when a Checkout Session
--    in "payment" mode completes. Service-role access only (RLS on, no
--    policies): entitlement is read through server code, like subscriptions.
--
-- 2. course_lesson_versions: a copy of a lesson as it was before each change
--    made in the course editor, so an accidental reorder, delete or edit can
--    be put back from the editor. Filled by a trigger, so every path that
--    changes a lesson is covered.

create table if not exists public.programme_purchases (
  id                         uuid primary key default gen_random_uuid(),
  user_id                    uuid not null references public.profiles (id) on delete cascade,
  course_id                  text not null,
  scope                      text not null check (scope in ('programme', 'module')),
  -- Set when scope = 'module'.
  module_id                  text,
  stripe_checkout_session_id text not null unique,
  stripe_payment_intent_id   text,
  stripe_customer_id         text,
  amount_pence               integer not null,
  -- Fees on the sale: 3% + 40p in total, Stripe's own fee included. The
  -- practice receives amount_pence - total_fee_pence; Nullshift keeps
  -- total_fee_pence - stripe_fee_pence. When Stripe's fee is higher, the
  -- practice covers the difference (taken back from its transfer) and
  -- fee_shortfall_pence records it.
  total_fee_pence            integer,
  stripe_fee_pence           integer,
  fee_shortfall_pence        integer not null default 0,
  currency                   text not null default 'gbp',
  referral_code              text,
  refunded_at                timestamptz,
  created_at                 timestamptz not null default now(),
  constraint programme_purchases_module_scope
    check ((scope = 'module') = (module_id is not null))
);

create index if not exists programme_purchases_user on public.programme_purchases (user_id, course_id);

alter table public.programme_purchases enable row level security;

create table if not exists public.course_lesson_versions (
  id                uuid primary key default gen_random_uuid(),
  lesson_id         text not null,
  course_id         text not null,
  module_id         text not null,
  title             text not null,
  summary           text not null default '',
  estimated_minutes integer not null,
  blocks            jsonb not null,
  status            text not null,
  sort_order        integer not null,
  -- 'update' or 'delete': what happened to the lesson after this copy.
  change            text not null,
  saved_at          timestamptz not null default now()
);

create index if not exists course_lesson_versions_lesson on public.course_lesson_versions (lesson_id, saved_at desc);

alter table public.course_lesson_versions enable row level security;

create or replace function public.keep_course_lesson_version()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Only content changes are worth keeping (not a status flip on its own).
  if tg_op = 'UPDATE'
     and old.blocks is not distinct from new.blocks
     and old.title is not distinct from new.title
     and old.summary is not distinct from new.summary
     and old.module_id is not distinct from new.module_id
     and old.sort_order is not distinct from new.sort_order then
    return new;
  end if;

  insert into public.course_lesson_versions
    (lesson_id, course_id, module_id, title, summary, estimated_minutes, blocks, status, sort_order, change)
  values
    (old.id, old.course_id, old.module_id, old.title, old.summary, old.estimated_minutes, old.blocks, old.status, old.sort_order, lower(tg_op));

  -- Keep the latest 50 copies of each lesson.
  delete from public.course_lesson_versions
  where lesson_id = old.id
    and id not in (
      select id from public.course_lesson_versions
      where lesson_id = old.id
      order by saved_at desc
      limit 50
    );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists course_lessons_keep_version on public.course_lessons;
create trigger course_lessons_keep_version
  before update or delete on public.course_lessons
  for each row execute function public.keep_course_lesson_version();
