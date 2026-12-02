import "server-only";
import type Stripe from "stripe";
import { supabaseAdmin } from "@/lib/supabase";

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

  const { error } = await supabaseAdmin()
    .from("programme_purchases")
    .upsert(
      {
        user_id: userId,
        course_id: meta.course_id,
        scope,
        module_id: scope === "module" ? meta.module_id : null,
        stripe_checkout_session_id: session.id,
        stripe_payment_intent_id:
          typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null),
        stripe_customer_id: typeof session.customer === "string" ? session.customer : (session.customer?.id ?? null),
        amount_pence: session.amount_total ?? 0,
        currency: session.currency ?? "gbp",
        referral_code: meta.referral_code ?? null,
      },
      { onConflict: "stripe_checkout_session_id", ignoreDuplicates: true }
    );
  if (error) throw new Error(error.message);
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
