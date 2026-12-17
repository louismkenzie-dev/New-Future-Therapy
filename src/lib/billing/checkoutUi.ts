/* Which checkout the buyer sees.

   With NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY set (pk_live_... in production),
   buyers pay on our own /checkout page in NewFuture Therapy branding, with
   Stripe's secure payment fields inside it. Without it, or with
   STRIPE_HOSTED_CHECKOUT=true as a quick rollback, they go to Stripe's
   hosted checkout page as before. Payments, fees and the webhook are the
   same either way. */
export function stripePublishableKey(): string | null {
  const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim();
  return key && key.startsWith("pk_") ? key : null;
}

export function brandedCheckoutEnabled(): boolean {
  return stripePublishableKey() !== null && process.env.STRIPE_HOSTED_CHECKOUT !== "true";
}
