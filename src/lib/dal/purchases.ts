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
    const pi = await stripe().paymentIntents.retrieve(paymentIntentId, {
      expand: ["latest_charge.balance_transaction"],
    });
    const charge = pi.latest_charge;
    const bt = charge && typeof charge !== "string" ? charge.balance_transaction : null;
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

/** Records a completed Checkout Session for the whole programme or one
   module. Safe to call twice for the same session. */
export async function recordPurchaseFromCheckout(session: Stripe.Checkout.Session): Promise<void> {
  const meta = session.metadata ?? {};
  const scope = meta.purchase_scope;
  if (session.mode !== "payment" || (scope !== "programme" && scope !== "module")) return;
  if (session.payment_status !== "paid") return;
  const userId = meta.user_id ?? session.client_reference_id;
  if (!userId) throw new Error(`Checkout session ${session.id} has no member attached`);

  const paymentIntentId =
    typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);
  const { totalFee, stripeFee, transferId } = await feesFor(paymentIntentId);

  const { data: inserted, error } = await supabaseAdmin()
    .from("programme_purchases")
    .upsert(
      {
        user_id: userId,
        course_id: meta.course_id,
        scope,
        module_id: scope === "module" ? meta.module_id : null,
        stripe_checkout_session_id: session.id,
        stripe_payment_intent_id: paymentIntentId,
        stripe_customer_id: typeof session.customer === "string" ? session.customer : (session.customer?.id ?? null),
        amount_pence: session.amount_total ?? 0,
        currency: session.currency ?? "gbp",
        referral_code: meta.referral_code ?? null,
        total_fee_pence: totalFee,
        stripe_fee_pence: stripeFee,
      },
      { onConflict: "stripe_checkout_session_id", ignoreDuplicates: true }
    )
    .select("id");
  if (error) throw new Error(error.message);
  if (!inserted?.length) return; // already recorded on an earlier delivery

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
