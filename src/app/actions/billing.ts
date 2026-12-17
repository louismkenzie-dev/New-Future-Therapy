"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { SIGNUPS_OPEN } from "@/lib/launch";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase";
import { getUser, requireUser } from "@/lib/auth/session";
import { isCheckoutTester } from "@/lib/billing/checkoutTest";
import { brandedCheckoutEnabled } from "@/lib/billing/checkoutUi";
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
import { START_PATH, bundlePrice } from "@/lib/billing/bundles";

/* Read with the server-only admin client: members (and their partners) cannot
   read stripe_customer_id through RLS. */
async function storedCustomerId(userId: string): Promise<string | null> {
  const { data } = await supabaseAdmin()
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", userId)
    .maybeSingle();
  return (data?.stripe_customer_id as string | null | undefined) ?? null;
}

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
    await storedCustomerId(user.id)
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

/* One-off purchase of the whole programme, of one module, or of a tailored
   path (several modules bought together at a saving, chosen in the
   "What brings you here today?" questions). The price is all-in (Stripe's
   fee is absorbed), and nothing can be bought until its price is confirmed
   in src/lib/billing/programme.ts. The purchase is recorded by the webhook
   (checkout.session.completed, mode "payment"). */
export async function buyProgramme(formData: FormData): Promise<void> {
  const courseId = formData.get("courseId")?.toString() ?? "";
  const rawScope = formData.get("scope")?.toString();
  const scope = rawScope === "module" || rawScope === "bundle" ? rawScope : "programme";
  const moduleId = formData.get("moduleId")?.toString() ?? "";
  const rawFrom = formData.get("from")?.toString();
  const from = rawFrom === "learn" || rawFrom === "start" ? rawFrom : "page";
  const returnPath =
    from === "learn" ? `/learn/${encodeURIComponent(courseId)}` : from === "start" ? START_PATH : PROGRAMME_PATH;
  const returnAnchor = from === "start" ? "" : "#options";

  // Closed to the public until launch; named testers can still buy (see checkoutTest.ts).
  const tester = isCheckoutTester((await getUser())?.email);
  if (!SIGNUPS_OPEN && !tester) redirect(returnPath);
  // Digital content starts straight away, so the buyer agrees to that first.
  if (formData.get("startNow") !== "on") redirect(`${returnPath}?consent=needed${returnAnchor}`);

  const course = getCourse(courseId);
  if (!course) redirect(returnPath);
  const module = scope === "module" ? course.modules.find((m) => m.id === moduleId) : undefined;
  if (scope === "module" && (!module || !isSoldSeparately(course.id, module))) redirect(returnPath);

  // A tailored path: the modules asked for, in programme order, each one
  // checked against the programme rather than trusted from the form.
  const wanted = new Set((formData.get("moduleIds")?.toString() ?? "").split(",").filter(Boolean));
  const bundle = scope === "bundle" ? course.modules.filter((m) => wanted.has(m.id)) : [];
  if (scope === "bundle" && (bundle.length !== wanted.size || bundle.some((m) => !isSoldSeparately(course.id, m)))) {
    redirect(returnPath);
  }

  // Named testers can make a £1 test payment instead of the real price
  // (see /checkout-test). Ignored for everyone else.
  const onePoundTest = tester && scope === "module" && formData.get("testOnePound") === "1";
  const amountPence = onePoundTest
    ? 100
    : scope === "bundle"
      ? bundlePrice(
          course.id,
          bundle.map((m) => m.id)
        )
      : module
        ? modulePrice(course.id, module.id)
        : fullProgrammePrice(course.id);
  if (amountPence === null) redirect(returnPath);
  // Money goes to the practice's connected account; never take a payment
  // into the platform account by mistake.
  const destination = connectedAccountId();
  if (!destination) throw new Error("STRIPE_CONNECTED_ACCOUNT_ID is not set");

  const firstModule = module ?? bundle[0];
  const nextPath = firstModule ? `/learn/${course.id}#${firstModule.id}` : `/learn/${course.id}`;
  const user = await requireUser(`${returnPath}${returnAnchor}`);
  const entitlement = await getEntitlement(user.id, user.profile.complimentaryAccess);
  // A tester's account may already have free access; let the test payment
  // through anyway so the whole flow can be checked.
  if (!tester) {
    if (entitlement.modules === "all" && entitlement.active) redirect(`/learn?already-covered=1`);
    if (module && canOpenModule(entitlement, module)) redirect(nextPath);
    // Someone who already has part of a path buys the rest one module at a
    // time from their programme, so nothing is paid for twice.
    if (bundle.some((m) => canOpenModule(entitlement, m))) redirect(`/learn/${course.id}?already-have=1`);
  }

  const customerId = await customerIdFor(
    user.id,
    user.email,
    user.profile.displayName,
    await storedCustomerId(user.id)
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
    ...(bundle.length ? { module_ids: bundle.map((m) => m.id).join(",") } : {}),
    ...(referral ? { referral_code: referralCode } : {}),
    ...(onePoundTest ? { test_payment: "true" } : {}),
  };
  const name = onePoundTest
    ? `TEST £1 payment: Module ${module?.number}, ${module?.title}`
    : bundle.length
    ? `${course.title}: your tailored path, Modules ${bundle.map((m) => m.number).join(", ")} (with the Introduction)`
    : module
      ? `${course.title}: Module ${module.number}, ${module.title} (with the Introduction)`
      : `${course.title}: the full Couples Relationship Programme`;

  const successPath = `/learn/${course.id}?purchased=1&session_id={CHECKOUT_SESSION_ID}${firstModule ? `#${firstModule.id}` : ""}`;
  const backPath = `${returnPath}${returnAnchor}`;
  // Branded checkout on our own page (Stripe's payment fields inside it)
  // once the publishable key is set; Stripe's hosted page otherwise.
  const onSite = brandedCheckoutEnabled();

  let session: Awaited<ReturnType<ReturnType<typeof stripe>["checkout"]["sessions"]["create"]>>;
  try {
    session = await stripe().checkout.sessions.create({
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
      ...(onSite
        ? { ui_mode: "elements" as const, return_url: `${siteUrl()}${successPath}` }
        : { success_url: `${siteUrl()}${successPath}`, cancel_url: `${siteUrl()}${backPath}` }),
    });
  } catch (error) {
    // Never show a raw server error: log it and show a calm message instead.
    console.error("Could not start checkout:", error);
    redirect(`/checkout?unavailable=1&back=${encodeURIComponent(backPath)}`);
  }

  if (onSite) redirect(`/checkout/${encodeURIComponent(session.id)}?back=${encodeURIComponent(backPath)}`);
  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  redirect(session.url);
}

export async function openBillingPortal(): Promise<void> {
  const user = await requireUser("/account");

  const customerId = await storedCustomerId(user.id);
  if (!customerId) redirect("/account");

  const session = await stripe().billingPortal.sessions.create({
    customer: customerId,
    return_url: `${siteUrl()}/account`,
  });

  redirect(session.url);
}
