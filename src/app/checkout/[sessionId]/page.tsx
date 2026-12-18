import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Check, Lock } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import BrandedCheckout from "@/components/checkout/BrandedCheckout";
import { requireUser } from "@/lib/auth/session";
import { stripe } from "@/lib/stripe";
import { stripePublishableKey } from "@/lib/billing/checkoutUi";
import { formatPence } from "@/lib/billing/plans";
import { safeBackPath } from "@/lib/billing/safeBackPath";

/* Our own checkout page: the order on the left, Stripe's secure payment
   fields on the right, all in NewFuture Therapy branding. The Checkout
   Session is created in buyProgramme (ui_mode "elements"); payment is
   recorded by the same webhook as before. */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ back?: string }>;
}) {
  const { sessionId } = await params;
  const back = safeBackPath((await searchParams).back);
  const user = await requireUser(`/checkout/${encodeURIComponent(sessionId)}`);
  const publishableKey = stripePublishableKey();
  if (!publishableKey || !sessionId.startsWith("cs_")) notFound();

  let session;
  try {
    session = await stripe().checkout.sessions.retrieve(sessionId);
  } catch {
    notFound();
  }
  // Only the member who started this checkout can see it.
  if (session.client_reference_id !== user.id) notFound();
  if (session.status === "complete") redirect(session.return_url ?? "/learn");
  if (session.status !== "open" || !session.client_secret) redirect(back);

  const items = await stripe().checkout.sessions.listLineItems(sessionId, { limit: 5 });
  const itemName = items.data[0]?.description ?? "Couples Relationship Programme";
  const total = session.amount_total ?? 0;

  return (
    <main className="bg-cream">
      <PageHeader
        eyebrow="Secure checkout"
        title="Complete your purchase"
        lede="You are one step away. Your access begins as soon as your payment goes through."
      />
      <section className="py-16 md:py-24 px-6">
        <div className="max-w-6xl mx-auto grid gap-6 lg:gap-8 lg:grid-cols-[1fr_1.15fr] items-start">
          <div className="bg-white border border-grey-light rounded-2xl shadow-sm p-6 md:p-8 order-1 lg:order-none lg:col-start-1 lg:row-start-1">
              <p className="font-body text-xs uppercase tracking-[0.2em] text-sage-dark mb-4">Your order</p>
              <div className="w-8 h-0.5 bg-sage mb-5" aria-hidden="true" />
              <h2 className="font-heading text-2xl font-medium text-charcoal leading-snug mb-6 [font-variant-numeric:lining-nums]">{itemName}</h2>
              <div className="flex items-baseline justify-between border-t border-grey-light pt-5">
                <span className="font-body text-base text-muted">Total today</span>
                <span className="font-body text-2xl text-charcoal">{formatPence(total)}</span>
              </div>
              <p className="font-body text-sm text-muted mt-2">A one-off payment. No subscription, nothing to cancel.</p>
          </div>
          <div className="space-y-6 order-3 lg:order-none lg:col-start-1 lg:row-start-2">
            <ul className="bg-sage-pale border border-sage-light/50 rounded-xl p-6 space-y-3">
              {[
                "Access straight away, at your own pace",
                "Includes the introduction to the programme",
                "Your answers stay private to you",
              ].map((line) => (
                <li key={line} className="flex items-start gap-3 font-body text-base text-muted">
                  <Check size={20} className="text-sage-dark mt-0.5 shrink-0" aria-hidden="true" />
                  {line}
                </li>
              ))}
            </ul>
            <Link
              href={back}
              className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200"
            >
              <ArrowLeft size={16} aria-hidden="true" /> Go back
            </Link>
          </div>

          <div className="bg-white border border-grey-light rounded-2xl shadow-sm p-6 md:p-8 order-2 lg:order-none lg:col-start-2 lg:row-start-1 lg:row-span-2">
            <BrandedCheckout
              publishableKey={publishableKey}
              clientSecret={session.client_secret}
              totalLabel={formatPence(total)}
            />
            <p className="flex items-center justify-center gap-2 font-body text-xs text-muted mt-6">
              <Lock size={14} aria-hidden="true" /> Payments are encrypted and processed securely by Stripe.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
