import "server-only";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase";
import { siteUrl } from "@/lib/siteUrl";
import { courses, getCourse, type Course, type CourseReferralTerms } from "@/lib/content/courses";

/* Referral partnerships: a discount for the client and a commission for
   the partner, with both rates set course by course (Course.referral in the
   course content). Growing Together is 10% and 10%.

   Each partner has one Stripe promotion code per course (e.g. SARAH10 for
   Growing Together), each on that course's own coupon. Clients either type
   the code at checkout or arrive via the partner's link (/r/SARAH10), which
   applies it automatically.

   Commission is recorded from the invoice.paid webhook: every paid invoice
   that carries a partner's promotion code earns them that course's
   commission rate on what the client actually paid. The rate is stored on
   each row, so changing a course's rate later never rewrites history. */

// Founders' decision (28 Nov 2026): discount and commission continue on
// every payment for as long as the referred client stays subscribed.
export const REFERRAL_DURATION: {
  duration: "forever" | "once" | "repeating";
  months?: number;
  summary: string;
} = {
  duration: "forever",
  summary: "for as long as they stay subscribed",
};

export const REFERRAL_COOKIE = "nf_ref";
export const CODE_PATTERN = /^[A-Z0-9-]{3,30}$/;

export function normaliseCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function referralLink(code: string): string {
  return `${siteUrl()}/r/${code}`;
}

/* Courses that run a referral scheme, with their rates. */
export function referralCourses(): { course: Course; terms: CourseReferralTerms }[] {
  return courses.flatMap((course) => (course.referral ? [{ course, terms: course.referral }] : []));
}

export function referralTermsFor(courseId: string): CourseReferralTerms | null {
  return getCourse(courseId)?.referral ?? null;
}

/* The code a client types for a given course. */
export function courseCode(code: string, terms: CourseReferralTerms): string {
  return terms.codeSuffix ? `${code}-${terms.codeSuffix}` : code;
}

/* One coupon per course and rate: a new rate makes a new coupon, so
   existing subscribers keep the terms they signed up on. */
async function ensureCoupon(courseId: string, terms: CourseReferralTerms): Promise<string> {
  const id = `nft-ref-${courseId}-${terms.discountPercent}pc-${REFERRAL_DURATION.duration}`;
  try {
    await stripe().coupons.retrieve(id);
  } catch {
    await stripe().coupons.create({
      id,
      name: `Referral partner ${terms.discountPercent}% off (${getCourse(courseId)?.title ?? courseId})`,
      percent_off: terms.discountPercent,
      duration: REFERRAL_DURATION.duration,
      ...(REFERRAL_DURATION.duration === "repeating" ? { duration_in_months: REFERRAL_DURATION.months ?? 12 } : {}),
      metadata: { course_id: courseId, commission_percent: String(terms.commissionPercent) },
    });
  }
  return id;
}

async function createCourseCode(
  partner: { id: string; name: string; email: string; code: string },
  courseId: string,
  terms: CourseReferralTerms
): Promise<string> {
  const coupon = await ensureCoupon(courseId, terms);
  const promo = await stripe().promotionCodes.create({
    promotion: { type: "coupon", coupon },
    code: courseCode(partner.code, terms),
    metadata: {
      referral_partner_email: partner.email,
      referral_partner_name: partner.name,
      course_id: courseId,
    },
  });
  const { error } = await supabaseAdmin()
    .from("referral_partner_codes")
    .insert({ partner_id: partner.id, course_id: courseId, stripe_promotion_code_id: promo.id });
  if (error) {
    await stripe().promotionCodes.update(promo.id, { active: false });
    throw new Error(error.message);
  }
  return promo.id;
}

export async function createReferralPartner(input: {
  name: string;
  email: string;
  code: string;
  notes: string;
}): Promise<void> {
  const admin = supabaseAdmin();
  const { data: clash } = await admin.from("referral_partners").select("id").eq("code", input.code).maybeSingle();
  if (clash) throw new Error("That code is already in use. Please choose another.");

  const { data: partner, error } = await admin
    .from("referral_partners")
    .insert({ name: input.name, email: input.email, code: input.code, notes: input.notes || null })
    .select("id")
    .single();
  if (error || !partner) throw new Error(error?.message ?? "Could not save the partner.");

  try {
    for (const { course, terms } of referralCourses()) {
      await createCourseCode({ id: partner.id, ...input }, course.id, terms);
    }
  } catch (err) {
    // Leave nothing half made: remove the partner and switch off any codes.
    const { data: made } = await admin
      .from("referral_partner_codes")
      .select("stripe_promotion_code_id")
      .eq("partner_id", partner.id);
    for (const row of made ?? []) {
      await stripe().promotionCodes.update(row.stripe_promotion_code_id, { active: false });
    }
    await admin.from("referral_partners").delete().eq("id", partner.id);
    throw err;
  }
}

export async function setPartnerActive(partnerId: string, active: boolean): Promise<void> {
  const admin = supabaseAdmin();
  const { data: codes } = await admin
    .from("referral_partner_codes")
    .select("stripe_promotion_code_id")
    .eq("partner_id", partnerId);
  for (const row of codes ?? []) {
    await stripe().promotionCodes.update(row.stripe_promotion_code_id, { active });
  }
  await admin.from("referral_partners").update({ active }).eq("id", partnerId);
}

export async function markCommissionPaid(partnerId: string): Promise<void> {
  await supabaseAdmin()
    .from("referral_conversions")
    .update({ paid_out_at: new Date().toISOString() })
    .eq("partner_id", partnerId)
    .is("paid_out_at", null);
}

/* Active partner for a code (used by the /r/ link). */
export async function activePartnerByCode(code: string): Promise<{ id: string; email: string } | null> {
  if (!CODE_PATTERN.test(code)) return null;
  const { data } = await supabaseAdmin()
    .from("referral_partners")
    .select("id, email, active")
    .eq("code", code)
    .maybeSingle();
  if (!data?.active) return null;
  return { id: data.id, email: data.email };
}

/* The partner's promotion code for the course being bought, made on the
   spot if the course was added after the partner joined. Null when the
   course has no referral scheme or the partner is paused. */
export async function partnerPromotionForCourse(
  code: string,
  courseId: string
): Promise<{ partnerEmail: string; promotionCodeId: string } | null> {
  const terms = referralTermsFor(courseId);
  if (!terms || !CODE_PATTERN.test(code)) return null;
  const admin = supabaseAdmin();
  const { data: partner } = await admin
    .from("referral_partners")
    .select("id, name, email, code, active")
    .eq("code", code)
    .maybeSingle();
  if (!partner?.active) return null;

  const { data: existing } = await admin
    .from("referral_partner_codes")
    .select("stripe_promotion_code_id")
    .eq("partner_id", partner.id)
    .eq("course_id", courseId)
    .maybeSingle();
  const promotionCodeId = existing?.stripe_promotion_code_id ?? (await createCourseCode(partner, courseId, terms));
  return { partnerEmail: partner.email, promotionCodeId };
}

/* invoice.paid → commission row for any partner promotion code on it, at
   that course's commission rate. Idempotent on the invoice id. */
export async function recordReferralFromInvoice(invoice: Stripe.Invoice): Promise<void> {
  if (!invoice.id || invoice.amount_paid <= 0) return;

  let discounts = invoice.discounts ?? [];
  if (discounts.some((d) => typeof d === "string")) {
    const full = await stripe().invoices.retrieve(invoice.id, { expand: ["discounts"] });
    discounts = full.discounts ?? [];
  }
  const promoIds = discounts
    .map((d) => (typeof d === "string" ? null : d.promotion_code))
    .map((p) => (p == null ? null : typeof p === "string" ? p : p.id))
    .filter((p): p is string => Boolean(p));
  if (promoIds.length === 0) return;

  const admin = supabaseAdmin();
  const { data: match } = await admin
    .from("referral_partner_codes")
    .select("partner_id, course_id")
    .in("stripe_promotion_code_id", promoIds)
    .limit(1)
    .maybeSingle();
  if (!match) return;
  const terms = referralTermsFor(match.course_id);
  if (!terms) {
    console.error(`Referral invoice ${invoice.id}: course ${match.course_id} has no referral rates`);
    return;
  }

  const customerId = typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id;
  let userId: string | null = null;
  if (customerId) {
    const { data } = await admin.from("profiles").select("id").eq("stripe_customer_id", customerId).maybeSingle();
    userId = data?.id ?? null;
  }
  const sub = invoice.parent?.subscription_details?.subscription;

  const { error } = await admin.from("referral_conversions").upsert(
    {
      partner_id: match.partner_id,
      course_id: match.course_id,
      commission_percent: terms.commissionPercent,
      user_id: userId,
      customer_email: invoice.customer_email ?? null,
      stripe_invoice_id: invoice.id,
      stripe_subscription_id: sub ? (typeof sub === "string" ? sub : sub.id) : null,
      amount_paid_pence: invoice.amount_paid,
      commission_pence: Math.round((invoice.amount_paid * terms.commissionPercent) / 100),
    },
    { onConflict: "stripe_invoice_id", ignoreDuplicates: true }
  );
  if (error) throw new Error(`Referral record failed: ${error.message}`);
}

export interface PartnerSummary {
  id: string;
  name: string;
  email: string;
  code: string;
  active: boolean;
  notes: string | null;
  createdAt: string;
  payments: number;
  clients: number;
  salesPence: number;
  owedPence: number;
  paidPence: number;
}

export interface ConversionRow {
  id: string;
  partnerName: string;
  code: string;
  courseTitle: string;
  customerEmail: string | null;
  amountPaidPence: number;
  commissionPence: number;
  paidOutAt: string | null;
  createdAt: string;
}

export async function referralOverview(): Promise<{ partners: PartnerSummary[]; recent: ConversionRow[] }> {
  const admin = supabaseAdmin();
  const [{ data: partners }, { data: conversions }] = await Promise.all([
    admin.from("referral_partners").select("id, name, email, code, active, notes, created_at").order("created_at"),
    admin
      .from("referral_conversions")
      .select("id, partner_id, course_id, customer_email, stripe_subscription_id, amount_paid_pence, commission_pence, paid_out_at, created_at")
      .order("created_at", { ascending: false })
      .limit(2000),
  ]);

  const byPartner = new Map((partners ?? []).map((p) => [p.id, p]));
  const summaries: PartnerSummary[] = (partners ?? []).map((p) => {
    const mine = (conversions ?? []).filter((c) => c.partner_id === p.id);
    return {
      id: p.id,
      name: p.name,
      email: p.email,
      code: p.code,
      active: p.active,
      notes: p.notes,
      createdAt: p.created_at,
      payments: mine.length,
      clients: new Set(mine.map((c) => c.stripe_subscription_id ?? c.customer_email ?? c.id)).size,
      salesPence: mine.reduce((n, c) => n + c.amount_paid_pence, 0),
      owedPence: mine.filter((c) => !c.paid_out_at).reduce((n, c) => n + c.commission_pence, 0),
      paidPence: mine.filter((c) => c.paid_out_at).reduce((n, c) => n + c.commission_pence, 0),
    };
  });

  const recent: ConversionRow[] = (conversions ?? []).slice(0, 50).map((c) => ({
    id: c.id,
    partnerName: byPartner.get(c.partner_id)?.name ?? "",
    code: byPartner.get(c.partner_id)?.code ?? "",
    courseTitle: (c.course_id && getCourse(c.course_id)?.title) || "",
    customerEmail: c.customer_email,
    amountPaidPence: c.amount_paid_pence,
    commissionPence: c.commission_pence,
    paidOutAt: c.paid_out_at,
    createdAt: c.created_at,
  }));

  return { partners: summaries, recent };
}
