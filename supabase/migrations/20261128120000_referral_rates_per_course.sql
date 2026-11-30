-- Referral rates are set course by course (founders, 28 Nov 2026).
-- A partner now has one Stripe promotion code per course, each on that
-- course's own coupon, and every commission row records the course and the
-- rate it was earned at, so changing a course's rate never rewrites history.

create table if not exists public.referral_partner_codes (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.referral_partners (id) on delete cascade,
  course_id text not null,
  stripe_promotion_code_id text not null unique,
  created_at timestamptz not null default now(),
  unique (partner_id, course_id)
);

alter table public.referral_partner_codes enable row level security;
revoke all on public.referral_partner_codes from anon, authenticated;

-- Carry over any code made before this change (there were none in production).
insert into public.referral_partner_codes (partner_id, course_id, stripe_promotion_code_id)
select id, 'growing-together', stripe_promotion_code_id
from public.referral_partners
where stripe_promotion_code_id is not null
on conflict do nothing;

alter table public.referral_partners drop column if exists stripe_promotion_code_id;

alter table public.referral_conversions
  add column if not exists course_id text,
  add column if not exists commission_percent numeric(5, 2);
