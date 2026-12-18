import "server-only";
import type Stripe from "stripe";
import { supabaseAdmin } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";

/* The fees on a payment: the application fee we set (3% + 40p) and
   Stripe's actual fee, charged to the platform for destination charges.
   Either is null if it cannot be read yet. */
async function feesFor(
  paymentIntentId: string | null
): Promise<{ totalFee: number | null; stripeFee: number | null; transferId: string | null }> {
  if (!paymentIntentId) return { totalFee: null, stripeFee: null, transferId: null };
  try {
    const read = () =>
      stripe().paymentIntents.retrieve(paymentIntentId, { expand: ["latest_charge.balance_transaction"] });
    let pi = await read();
    const btOf = (p: Stripe.PaymentIntent) =>
      p.latest_charge && typeof p.latest_charge !== "string" ? p.latest_charge.balance_transaction : null;
    /* Straight after payment Stripe may not have settled the fee yet
       (seen 17 Dec 2026 when the buyer's return beat the webhook): wait once. */
    if (!btOf(pi)) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      pi = await read();
    }
    const charge = pi.latest_charge;
    const bt = btOf(pi);
    const transfer = charge && typeof charge !== "string" ? charge.transfer : null;
    return {
      totalFee: pi.application_fee_amount ?? null,
      stripeFee: bt && typeof bt !== "string" ? bt.fee : null,
      transferId: typeof transfer === "string" ? transfer : (transfer?.id ?? null),
    };
  } catch (error) {
    console.error("Could not read the fees on a payment:", error);
    return { totalFee: null, stripeFee: null, transferId: null };
  }
}

/* One-off programme purchases, written only by the Stripe webhook. */

/** Shares a whole number of pence across `parts` rows so the rows add up
   to exactly the total (the last row takes the remainder). */
function share(total: number | null, parts: number): (number | null)[] {
  if (total === null) return Array(parts).fill(null);
  const each = Math.floor(total / parts);
  return Array.from({ length: parts }, (_, i) => (i === parts - 1 ? total - each * (parts - 1) : each));
}

/** Records a completed Checkout Session for the whole programme, one
   module, or a tailored path of several modules. Safe to call twice for
   the same session.

   A tailored path is stored as one row per module, each with scope
   "module", so access works exactly as it does for modules bought one at a
   time. The rows share the payment between them, so totals stay right.
   The first row keeps the session id; the others carry it with the module
   id after a colon, because the column is unique. */
export async function recordPurchaseFromCheckout(session: Stripe.Checkout.Session): Promise<void> {
  const meta = session.metadata ?? {};
  const scope = meta.purchase_scope;
  if (session.mode !== "payment" || (scope !== "programme" && scope !== "module" && scope !== "bundle")) return;
  if (session.payment_status !== "paid") return;
  const userId = meta.user_id ?? session.client_reference_id;
  if (!userId) throw new Error(`Checkout session ${session.id} has no member attached`);

  const moduleIds: (string | null)[] =
    scope === "bundle"
      ? (meta.module_ids ?? "").split(",").filter(Boolean)
      : [scope === "module" ? (meta.module_id ?? null) : null];
  if (scope === "bundle" && moduleIds.length < 2) {
    throw new Error(`Checkout session ${session.id} is a tailored path with no modules listed`);
  }

  const paymentIntentId =
    typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);
  const { totalFee, stripeFee, transferId } = await feesFor(paymentIntentId);
  const amounts = share(session.amount_total ?? 0, moduleIds.length);
  const totalFees = share(totalFee, moduleIds.length);
  const stripeFees = share(stripeFee, moduleIds.length);

  const { data: inserted, error } = await supabaseAdmin()
    .from("programme_purchases")
    .upsert(
      moduleIds.map((moduleId, i) => ({
        user_id: userId,
        course_id: meta.course_id,
        scope: scope === "programme" ? "programme" : "module",
        module_id: moduleId,
        stripe_checkout_session_id: i === 0 ? session.id : `${session.id}:${moduleId}`,
        stripe_payment_intent_id: paymentIntentId,
        stripe_customer_id: typeof session.customer === "string" ? session.customer : (session.customer?.id ?? null),
        amount_pence: amounts[i] ?? 0,
        currency: session.currency ?? "gbp",
        referral_code: meta.referral_code ?? null,
        total_fee_pence: totalFees[i],
        stripe_fee_pence: stripeFees[i],
      })),
      { onConflict: "stripe_checkout_session_id", ignoreDuplicates: true }
    )
    .select("id");
  if (error) throw new Error(error.message);

  if (!inserted?.length) {
    /* Already recorded, by the buyer's return or an earlier delivery. If
       that call could not read Stripe's fee yet, fill it in now, so the
       shortfall check below still runs. */
    if (stripeFee === null) return;
    const { data: missing, error: missingError } = await supabaseAdmin()
      .from("programme_purchases")
      .select("id")
      .like("stripe_checkout_session_id", `${session.id}%`)
      .is("stripe_fee_pence", null);
    if (missingError) throw new Error(missingError.message);
    if (!missing?.length) return; // fees already recorded: nothing to do
    for (let i = 0; i < moduleIds.length; i++) {
      await supabaseAdmin()
        .from("programme_purchases")
        .update({ total_fee_pence: totalFees[i], stripe_fee_pence: stripeFees[i] })
        .eq("stripe_checkout_session_id", i === 0 ? session.id : `${session.id}:${moduleIds[i]}`)
        .is("stripe_fee_pence", null);
    }
  }

  /* The practice covers any Stripe fee above 3% + 40p (Louis, 3 Dec 2026):
     take the difference back from the payment's transfer to the practice,
     so Nullshift's cut never goes below zero. */
  const shortfall = totalFee !== null && stripeFee !== null ? stripeFee - totalFee : 0;
  if (shortfall > 0 && transferId) {
    await stripe().transfers.createReversal(
      transferId,
      { amount: shortfall, metadata: { reason: "stripe_fee_above_3pc_40p", checkout_session: session.id } },
      { idempotencyKey: `fee-shortfall-${session.id}` }
    );
    await supabaseAdmin()
      .from("programme_purchases")
      .update({ fee_shortfall_pence: shortfall })
      .eq("stripe_checkout_session_id", session.id);
  } else if (shortfall > 0) {
    console.error(`Fee shortfall of ${shortfall}p on ${session.id} could not be recovered: no transfer found`);
  }
}

/** A fully refunded purchase stops giving access. */
export async function markPurchaseRefunded(charge: Stripe.Charge): Promise<void> {
  if (!charge.refunded) return;
  const paymentIntent = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
  if (!paymentIntent) return;
  const { error } = await supabaseAdmin()
    .from("programme_purchases")
    .update({ refunded_at: new Date().toISOString() })
    .eq("stripe_payment_intent_id", paymentIntent)
    .is("refunded_at", null);
  if (error) throw new Error(error.message);
}

/** Safety net for a missed or slow webhook: when the buyer lands back on
   the site after paying, check the Checkout Session with Stripe and record
   the purchase if it is paid. Safe to run alongside the webhook (both are
   idempotent). Only the member who started the session can trigger it.

   Returns the session when Stripe confirms it is paid and belongs to this
   member, so the page can celebrate a payment that really went through
   (never just because the address says purchased=1); null otherwise. */
export async function confirmPurchaseOnReturn(
  sessionId: string,
  userId: string
): Promise<Stripe.Checkout.Session | null> {
  if (!sessionId.startsWith("cs_")) return null;
  try {
    const session = await stripe().checkout.sessions.retrieve(sessionId);
    if (session.client_reference_id !== userId) return null;
    if (session.mode !== "payment" || session.payment_status !== "paid") return null;
    await recordPurchaseFromCheckout(session);
    return session;
  } catch (error) {
    console.error(`Could not confirm checkout session ${sessionId} on return:`, error);
    return null;
  }
}
