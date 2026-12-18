import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { safeBackPath } from "@/lib/billing/safeBackPath";

/* Shown when checkout could not be started (Stripe refused the request).
   The details are in the server logs; the buyer gets a calm message. */

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutUnavailablePage({
  searchParams,
}: {
  searchParams: Promise<{ back?: string }>;
}) {
  const { back } = await searchParams;
  return (
    <main className="bg-cream">
      <PageHeader
        eyebrow="Checkout"
        title="We could not open checkout"
        lede="Something went wrong on our side and you have not been charged. Please try again in a few minutes, or contact us and we will sort it out for you."
      />
      <section className="py-24 px-6">
        <div className="max-w-3xl mx-auto flex flex-wrap justify-center gap-4">
          <Link
            href={safeBackPath(back)}
            className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-8 py-4 rounded-full hover:bg-charcoal transition-colors duration-200"
          >
            Go back <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm border border-sage-dark text-sage-dark px-8 py-4 rounded-full hover:bg-sage-pale transition-colors duration-200"
          >
            Contact us
          </Link>
        </div>
      </section>
    </main>
  );
}
