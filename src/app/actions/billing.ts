"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { SIGNUPS_OPEN } from "@/lib/launch";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase";
import { requireUser } from "@/lib/auth/session";
import { canOpenModule, getEntitlement } from "@/lib/dal/entitlement";
import { isPlanKey, stripePriceIdFor } from "@/lib/billing/plans";
import { siteUrl } from "@/lib/siteUrl";
import { REFERRAL_COOKIE, partnerPromotionForCourse } from "@/lib/referrals";
import { getCourse } from "@/lib/content/courses";
import {
  REFERRALS_ON_PURCHASES,
  fullProgrammePrice,
  isSoldSeparately,
  modulePrice,
  PROGRAMME_PATH,
  connectedAccountId,
  totalFeePence,
} from "@/lib/billing/programme";

async function customerIdFor(
  userId: string,
  email: string,
  name: string,
  existing: string | null
): Promise<string> {
  if (existing) return existing;
  const customer = await stripe().customers.create({
    email,
    name,
    metadata: { user_id: userId },
  });
  await supabaseAdmin()
    .from("profiles")
    .update({ stripe_customer_id: customer.id })
    .eq("id", userId);
  return customer.id;
}

export async function startCheckout(formData: FormData): Promise<void> {
  const planKey = formData.get("planKey")?.toString() ?? "";
  const courseId = formData.get("courseId")?.toString() ?? "";
  const returnPath = `/courses/${encodeURIComponent(courseId)}`;

  // Checkout is closed until launch — nobody can pay before the founders open it.
  if (!SIGNUPS_OPEN) redirect(returnPath);

  const user = await requireUser(returnPath);

  if (!isPlanKey(planKey)) redirect(returnPath);

  const entitlement = await getEntitlement(
    user.id,
    user.profile.complimentaryAccess
  );
  if (entitlement.active) {
    // Already covered — including via a partner's couples plan.
    redirect("/learn?already-covered=1");
  }

  const customerId = await customerIdFor(
    user.id,
    user.email,
    user.profile.displayName,
    user.profile.stripeCustomerId
  );

  // Arrived through a referral partner's link? Apply their code for this
  // course, at this course's rate. (Stripe allows either a preset discount
  // or the promo-code box, not both.)
  const referralCode = (await cookies()).get(REFERRAL_COOKIE)?.value ?? "";
  const promotion = referralCode ? await partnerPromotionForCourse(referralCode, courseId) : null;
  const referral =
    promotion && promotion.partnerEmail.toLowerCase() !== user.email.toLowerCase() ? promotion : null;

  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: user.id,
    line_items: [{ price: stripePriceIdFor(planKey), quantity: 1 }],
    subscription_data: {
      metadata: {
        user_id: user.id,
        plan_key: planKey,
        course_id: courseId,
        ...(referral ? { referral_code: referralCode } : {}),
      },
    },
    ...(referral
      ? { discounts: [{ promotion_code: referral.promotionCodeId }] }
      : { allow_promotion_codes: true }),
    success_url: `${siteUrl()}/learn?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl()}${returnPath}#pricing`,
  });

  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  redirect(session.url);
}

/* One-off purchase of the whole programme or of one module. The price is
   all-in (Stripe's fee is absorbed), and nothing can be bought until its
   price is confirmed in src/lib/billing/programme.ts. The purchase is
   recorded by the webhook (checkout.session.completed, mode "payment"). */
export async function buyProgramme(formData: FormData): Promise<void> {
  const courseId = formData.get("courseId")?.toString() ?? "";
  const scope = formData.get("scope")?.toString() === "module" ? "module" : "programme";
  const moduleId = formData.get("moduleId")?.toString() ?? "";
  const from = formData.get("from")?.toString() === "learn" ? "learn" : "page";
  const returnPath = from === "learn" ? `/learn/${encodeURIComponent(courseId)}` : PROGRAMME_PATH;

  if (!SIGNUPS_OPEN) redirect(returnPath);
  // Digital content starts straight away, so the buyer agrees to that first.
  if (formData.get("startNow") !== "on") redirect(`${returnPath}?consent=needed#options`);

  const course = getCourse(courseId);
  if (!course) redirect(returnPath);
  const module = scope === "module" ? course.modules.find((m) => m.id === moduleId) : undefined;
  if (scope === "module" && (!module || !isSoldSeparately(course.id, module))) redirect(returnPath);
  const amountPence = module ? modulePrice(course.id, module.id) : fullProgrammePrice(course.id);
  if (amountPence === null) redirect(returnPath);
  // Money goes to the practice's connected account; never take a payment
  // into the platform account by mistake.
  const destination = connectedAccountId();
  if (!destination) throw new Error("STRIPE_CONNECTED_ACCOUNT_ID is not set");

  const nextPath = module ? `/learn/${course.id}#${module.id}` : `/learn/${course.id}`;
  const user = await requireUser(`${returnPath}#options`);
  const entitlement = await getEntitlement(user.id, user.profile.complimentaryAccess);
  if (entitlement.modules === "all" && entitlement.active) redirect(`/learn?already-covered=1`);
  if (module && canOpenModule(entitlement, module)) redirect(nextPath);

  const customerId = await customerIdFor(
    user.id,
    user.email,
    user.profile.displayName,
    user.profile.stripeCustomerId
  );

  // When referrals are switched on here, base the application fee below on
  // the discounted amount, not the list price.
  const referralCode = REFERRALS_ON_PURCHASES ? ((await cookies()).get(REFERRAL_COOKIE)?.value ?? "") : "";
  const promotion = referralCode ? await partnerPromotionForCourse(referralCode, course.id) : null;
  const referral =
    promotion && promotion.partnerEmail.toLowerCase() !== user.email.toLowerCase() ? promotion : null;

  const metadata = {
    user_id: user.id,
    course_id: course.id,
    purchase_scope: scope,
    ...(module ? { module_id: module.id } : {}),
    ...(referral ? { referral_code: referralCode } : {}),
  };
  const name = module
    ? `${course.title}: Module ${module.number}, ${module.title} (with the Introduction)`
    : `${course.title}: the full Couples Relationship Programme`;

  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer: customerId,
    client_reference_id: user.id,
    line_items: [
      {
        quantity: 1,
        price_data: { currency: "gbp", unit_amount: amountPence, product_data: { name } },
      },
    ],
    metadata,
    payment_intent_data: {
      metadata,
      // 3% + 40p in total, Stripe's fee included (see programme.ts).
      application_fee_amount: totalFeePence(amountPence),
      transfer_data: { destination },
      // The customer's statement and receipt name the practice.
      on_behalf_of: destination,
    },
    ...(referral ? { discounts: [{ promotion_code: referral.promotionCodeId }] } : {}),
    success_url: `${siteUrl()}/learn/${course.id}?purchased=1${module ? `#${module.id}` : ""}`,
    cancel_url: `${siteUrl()}${returnPath}#options`,
  });

  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  redirect(session.url);
}

export async function openBillingPortal(): Promise<void> {
  const user = await requireUser("/account");

  const customerId = user.profile.stripeCustomerId;
  if (!customerId) redirect("/account");

  const session = await stripe().billingPortal.sessions.create({
    customer: customerId,
    return_url: `${siteUrl()}/account`,
  });

  redirect(session.url);
}
